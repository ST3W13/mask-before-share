import {checkSize,identify,regionInBounds,regionBetween,MAX_BYTES,MAX_REGIONS} from './model.mjs';
const $=id=>document.getElementById(id);
const preview=$('preview'), source=$('source'), form=$('coordinates'), status=$('status'), save=$('export');
const fields=$('region-fields'), ctx=preview.getContext('2d',{alpha:false});
let bitmap=null, regions=[], drag=null, revision=0, busy=false, frame=0;
const PREVIEW_EDGE=1024;
const say=(message,error=false)=>{status.textContent=message;status.dataset.error=String(error)};
const dimensions=()=>bitmap?bitmap.width+' × '+bitmap.height+' px':'';
function controls(){
  preview.hidden=!bitmap;$('placeholder').hidden=!!bitmap;
  fields.disabled=$('add').disabled=!bitmap;
  $('undo').disabled=!regions.length;save.disabled=!regions.length||busy;
  $('clear').disabled=!bitmap&&!busy;
}
function draw(target, draft=null){
  target.fillStyle='#fff';target.fillRect(0,0,bitmap.width,bitmap.height);target.drawImage(bitmap,0,0);
  target.fillStyle='#000';for(const {x,y,w,h} of regions)target.fillRect(x,y,w,h);
  if(draft){
    target.fillStyle='#000';target.fillRect(draft.x,draft.y,draft.w,draft.h);
    target.strokeStyle='#ffcb73';target.lineWidth=Math.max(2,bitmap.width/450);
    target.strokeRect(draft.x,draft.y,draft.w,draft.h);
  }
}
function paint(draft){if(!bitmap)return;ctx.setTransform(preview.width/bitmap.width,0,0,preview.height/bitmap.height,0,0);draw(ctx,draft)}
function repaint(){cancelAnimationFrame(frame);frame=0;paint();controls()}
function setImage(next){
  bitmap?.close?.();
  bitmap=next;regions=[];drag=null;busy=false;
  const scale=bitmap?Math.min(1,PREVIEW_EDGE/Math.max(bitmap.width,bitmap.height)):1;
  preview.width=Math.max(1,Math.round((bitmap?.width??1)*scale));
  preview.height=Math.max(1,Math.round((bitmap?.height??1)*scale));
  if(bitmap){
    form.elements.x.value=0;form.elements.y.value=0;
    form.elements.x.max=bitmap.width-1;form.elements.y.max=bitmap.height-1;
    form.elements.w.value=Math.min(100,bitmap.width);form.elements.h.value=Math.min(50,bitmap.height);
    form.elements.w.max=bitmap.width;form.elements.h.max=bitmap.height;
  }
  repaint();
}
function update(){repaint();say(dimensions()+' · '+regions.length+' '+(regions.length===1?'block':'blocks'))}
function add(r){
  if(regions.length>=MAX_REGIONS){say('Limit reached: '+MAX_REGIONS+' blocks.',true);repaint();return}
  regions.push(r);update();
}
source.addEventListener('change',async()=>{
  const file=source.files[0];source.value='';
  if(!file)return;
  const ticket=++revision;setImage(null);
  busy=true;controls();say('Opening image…');
  let next;
  try{
    if(file.size>MAX_BYTES)throw new RangeError('Choose an image up to 20 MiB.');
    const bytes=new Uint8Array(await file.arrayBuffer());if(ticket!==revision)return;
    const {mime}=identify(bytes);
    next=await createImageBitmap(new Blob([bytes],{type:mime}),{imageOrientation:'from-image'});
    if(ticket!==revision){next.close();return}
    checkSize(next.width,next.height);
    setImage(next);update();
  }catch(error){
    next?.close();
    if(ticket===revision){setImage(null);say('Could not open this image. '+error.message,true)}
  }
});
$('sample').addEventListener('click',()=>{
  ++revision;
  const image=document.createElement('canvas');image.width=720;image.height=420;
  const s=image.getContext('2d');
  s.fillStyle='#d5e6db';s.fillRect(0,0,720,420);
  s.fillStyle='#fff8e9';s.fillRect(45,48,630,324);
  s.fillStyle='#163c34';s.font='bold 34px system-ui';s.fillText('EVENT PASS · SAMPLE',75,110);
  s.font='24px system-ui';s.fillText('Name: Taylor Example',243,188);s.fillText('Badge: DEMO–141',243,235);s.fillText('Valid for demonstration only',243,287);
  s.fillStyle='#e3b15b';s.fillRect(75,150,136,148);
  s.fillStyle='#163c34';s.beginPath();s.arc(143,202,25,0,2*Math.PI);s.fill();
  s.beginPath();s.ellipse(143,275,45,36,0,0,2*Math.PI);s.fill();
  setImage(image);update();
});
$('clear').addEventListener('click',()=>{++revision;setImage(null);say('Image closed. Open another to continue.')});
$('undo').addEventListener('click',()=>{regions.pop();update()});
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!bitmap)return;
  const get=key=>form.elements[key].valueAsNumber;
  try{add(regionInBounds({x:get('x'),y:get('y'),w:get('w'),h:get('h')},bitmap.width,bitmap.height))}
  catch(error){say(error.message,true)}
});
function point(event){
  const bounds=preview.getBoundingClientRect();
  return {x:Math.max(0,Math.min(bitmap.width,(event.clientX-bounds.left)*bitmap.width/bounds.width)),
          y:Math.max(0,Math.min(bitmap.height,(event.clientY-bounds.top)*bitmap.height/bounds.height))};
}
preview.addEventListener('pointerdown',event=>{
  if(!bitmap||drag||event.button!==0)return;
  preview.setPointerCapture(event.pointerId);
  drag={start:point(event),id:event.pointerId};
});
preview.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  let draft;try{draft=regionBetween(drag.start,point(event),bitmap.width,bitmap.height)}catch{}
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>paint(draft));
});
preview.addEventListener('pointerup',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const start=drag.start,end=point(event);drag=null;
  if(Math.abs(end.x-start.x)<2||Math.abs(end.y-start.y)<2){repaint();return}
  try{add(regionBetween(start,end,bitmap.width,bitmap.height))}catch{repaint()}
});
for(const event of ['pointercancel','lostpointercapture'])preview.addEventListener(event,()=>{drag=null;repaint()});
save.addEventListener('click',async()=>{
  if(!bitmap||!regions.length||busy)return;
  const ticket=revision;
  busy=true;controls();say('Creating a fresh PNG…');
  try{
    const out=document.createElement('canvas');out.width=bitmap.width;out.height=bitmap.height;
    draw(out.getContext('2d',{alpha:false}));
    const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
    out.width=out.height=1;
    if(ticket!==revision)return;
    if(!blob)throw new Error('Try again or use a smaller source image.');
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.download='redacted-image.png';link.href=url;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    say('PNG exported. Open the downloaded image and verify every sensitive area.');
  }catch(error){if(ticket===revision)say('Export failed. '+error.message,true)}
  finally{if(ticket===revision){busy=false;controls()}}
});
