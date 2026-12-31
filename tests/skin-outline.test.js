import test from "node:test";
import assert from "node:assert/strict";
import {skinMarkCoverage,skinOutlineDistance,applySkinOutline} from "../skin-outline.js";

function atlas(){
  const width=24,height=12,faceWidth=6,rgba=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,mark=x>=3&&x<=8&&y>=3&&y<=8;
    rgba.set(mark?[255,255,255,255]:[20,90+y,180,255],i);
  }
  return {rgba,width,height,faceWidth};
}
test("pattern outline crosses a continuous face seam but never outlines blank cap or rear gutters",()=>{
  const {rgba,width,height,faceWidth}=atlas();
  const d=skinOutlineDistance(rgba,width,height,0,faceWidth);
  assert.equal(d[5*width+3],.5);
  assert.ok(d[5*width+5]>1);
  assert.ok(d[5*width+6]>1);
  assert.equal(d[5*width+12],Infinity);
  assert.equal(d[5*width+18],Infinity);
});
test("zero is pixel-identical and increasing thickness only darkens the original shape edges",()=>{
  const {rgba,width,height,faceWidth}=atlas(),d=skinOutlineDistance(rgba,width,height,0,faceWidth);
  const zero=rgba.slice(),thin=rgba.slice(),thick=rgba.slice();
  applySkinOutline(zero,d,0);
  assert.deepEqual(zero,rgba);
  applySkinOutline(thin,d,2);applySkinOutline(thick,d,6);
  const edge=(5*width+3)*4,interior=(5*width+5)*4,cap=(5*width+14)*4;
  assert.equal(thin[edge],0);
  assert.equal(thin[interior],255);
  assert.ok(thick[interior]<thin[interior]);
  assert.equal(thick[cap],rgba[cap]);
  for(let i=0;i<rgba.length;i+=4){assert.ok(thick[i]<=thin[i]);assert.equal(thick[i+3],rgba[i+3])}
});
test("recognises source branding for coloured and white printed skins",()=>{
  assert.equal(skinMarkCoverage(255,255,255,0),1);
  assert.ok(skinMarkCoverage(60,119,199,0)<.5);
  assert.ok(skinMarkCoverage(245,75,16,6)>.5);
  assert.ok(skinMarkCoverage(161,255,218,7)>.5);
  assert.ok(skinMarkCoverage(164,120,255,7)<.5);
});
test("pattern fade preserves alpha and the 48 px stroke fades back to the original skin",()=>{
  const original=new Uint8ClampedArray([200,120,60,80,200,120,60,255]);
  const distances=[23.5,24.5];
  for(const fade of [0,50,100]){
    const pixels=original.slice();
    applySkinOutline(pixels,distances,48,fade);
    assert.deepEqual([...pixels],[2*fade,1.2*fade,.6*fade,80,200,120,60,255]);
  }
});
