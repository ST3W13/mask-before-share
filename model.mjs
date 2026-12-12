export const MAX_BYTES=20*1024*1024;
export const MAX_PIXELS=16_000_000;
export const MAX_EDGE=8192;
export const MAX_REGIONS=100;
const pngMagic=[137,80,78,71,13,10,26,10];
export function checkSize(width,height){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>MAX_EDGE||height>MAX_EDGE||width*height>MAX_PIXELS){
    throw new RangeError('Image exceeds 16 million pixels or 8,192 pixels on one side.');
  }
}
function pngSize(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let dimensions=null, seenEnd=false;
  for(let i=8;i+12<=bytes.length;){
    const len=view.getUint32(i);
    if(len>bytes.length-i-12)throw new TypeError('Invalid PNG chunk.');
    const type=String.fromCharCode(...bytes.subarray(i+4,i+8));
    if(i===8){
      if(type!=='IHDR'||len!==13)throw new TypeError('Missing PNG header.');
      dimensions=[view.getUint32(i+8),view.getUint32(i+12)];
      checkSize(...dimensions);
    }else if(type==='acTL'||type==='fcTL'||type==='fdAT')throw new TypeError('Animated PNGs are not supported.');
    if(type==='IEND'){seenEnd=true;break}
    i+=12+len;
  }
  if(!dimensions||!seenEnd)throw new TypeError('Incomplete PNG.');
  return dimensions;
}
const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
function jpegSize(bytes){
  for(let i=2;i+4<bytes.length;){
    if(bytes[i++]!==0xff)break;
    while(bytes[i]===0xff)i++;
    const marker=bytes[i++];
    if(marker===0xda||marker===0xd9)break;
    if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
    const len=bytes[i]*256+bytes[i+1];
    if(!Number.isInteger(len)||len<2||i+len>bytes.length)break;
    if(sof.has(marker)&&len>=8)return [bytes[i+5]*256+bytes[i+6],bytes[i+3]*256+bytes[i+4]];
    i+=len;
  }
  throw new TypeError('Missing JPEG dimensions.');
}
export function identify(bytes){
  if(!bytes.length||bytes.length>MAX_BYTES)throw new RangeError('Choose an image up to 20 MiB.');
  let mime, dimensions;
  if(bytes.length>=8&&pngMagic.every((v,i)=>bytes[i]===v)){mime='image/png';dimensions=pngSize(bytes)}
  else if(bytes[0]===255&&bytes[1]===216){mime='image/jpeg';dimensions=jpegSize(bytes)}
  else throw new TypeError('Choose a JPEG or PNG image.');
  checkSize(...dimensions);
  return {mime,width:dimensions[0],height:dimensions[1]};
}
export function regionInBounds({x,y,w,h},width,height){
  if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height)
    throw new RangeError('The rectangle must be inside the image and at least one pixel wide and tall.');
  return {x,y,w,h};
}
export function regionBetween(a,b,width,height){
  const x=Math.max(0,Math.floor(Math.min(a.x,b.x)));
  const y=Math.max(0,Math.floor(Math.min(a.y,b.y)));
  const endX=Math.min(width,Math.ceil(Math.max(a.x,b.x)));
  const endY=Math.min(height,Math.ceil(Math.max(a.y,b.y)));
  return regionInBounds({x,y,w:endX-x,h:endY-y},width,height);
}
