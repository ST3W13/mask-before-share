import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_BYTES,identify,checkSize,regionInBounds,regionBetween} from '../model.mjs';
function png(w,h,animated=false){
 const data=Buffer.alloc(45+(animated?20:0));
 Buffer.from([137,80,78,71,13,10,26,10]).copy(data);
 data.writeUInt32BE(13,8);data.write('IHDR',12);data.writeUInt32BE(w,16);data.writeUInt32BE(h,20);
 if(animated){data.writeUInt32BE(8,33);data.write('acTL',37);}
 data.write('IEND',data.length-8);return data;
}
test('checks PNG dimensions before decoding',()=>{
 assert.deepEqual(identify(png(100,50)),{mime:'image/png',width:100,height:50});
 assert.throws(()=>identify(png(8193,1)),RangeError);
 assert.throws(()=>identify(png(5000,5000)),RangeError);
});
test('rejects animation and truncated PNG',()=>{
 assert.throws(()=>identify(png(100,50,true)),/Animated/);
 assert.throws(()=>identify(png(100,50).subarray(0,40)),/Incomplete/);
});
test('reads JPEG after non-image segments',()=>{
 const data=Uint8Array.of(255,216,255,225,0,4,0,0,255,192,0,8,8,0,100,0,200,1,255,217);
 assert.deepEqual(identify(data),{mime:'image/jpeg',width:200,height:100});
});
test('rejects forged types and overlong files',()=>{
 assert.throws(()=>identify(new Uint8Array([0,5,7,9])),/JPEG or PNG/);
 assert.throws(()=>identify(new Uint8Array(MAX_BYTES+1)),RangeError);
 assert.throws(()=>checkSize(0,40),RangeError);
});
test('validates manually entered regions without clipping',()=>{
 assert.deepEqual(regionInBounds({x:1,y:2,w:3,h:4},100,100),{x:1,y:2,w:3,h:4});
 for(const r of [{x:-1,y:0,w:1,h:1},{x:100,y:0,w:1,h:1},{x:0,y:0,w:0,h:1},{x:0.1,y:0,w:1,h:1}])assert.throws(()=>regionInBounds(r,100,100),RangeError);
});
test('covers partial edge pixels and handles inverse pointer drags',()=>assert.deepEqual(regionBetween({x:100.1,y:70.3},{x:41.5,y:17.2},100,90),{x:41,y:17,w:59,h:54}));
