import test from "node:test";
import assert from "node:assert/strict";
import {landingDisk} from "../landing-prediction.js";
import {createVolleyQueue,planVolley} from "../arrow-volley.js";
import {arrowDefaults} from "../arrow-projectile.js";
import {campaignMatch} from "../campaign-match.js";

test("fixed boundary contains all sampled landings for single and multiple aims",()=>{
  for(const spread of [0,.5,3])for(const aims of [[{x:1,z:1,y:0}],[{x:0,z:0,y:0},{x:2,z:0,y:0},{x:1,z:2,y:0}]]){
    const disk=landingDisk(aims,spread);
    const origins=Array.from({length:40},()=>({x:22,y:.7,z:12}));
    let seed=77;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
    for(const {shot} of planVolley(origins,aims,{...arrowDefaults,arrowSpread:spread},rand)){
      assert.ok(Math.hypot(shot.to.x-disk.x,shot.to.z-disk.z)<=disk.radius+1e-9);
    }
  }
});
test("both sides drop pending rings on cancellation or failed launches",()=>{
  for(const enemy of [true,false]){
    const q=createVolleyQueue(),disk=landingDisk([{x:1,z:3}],.5);
    const cfg={...arrowDefaults,arrowWaves:3,enArrowWaves:3};
    const count=()=>{const set=new Set();q.collectPending(set);return set.size};
    q.fire(cfg,enemy,()=>true,disk);assert.equal(count(),1);
    q.clear();assert.equal(count(),0);
    let n=0;q.fire(cfg,enemy,()=>++n===1,disk);q.advance(10);assert.equal(count(),0);
  }
});
test("one unchanged disk survives a full gap and disappears after the final impact",()=>{
  const g=campaignMatch([1,2],123,{chSoldierCount:2,arrowSpread:.5,arrowSpeed:30,arrowWaves:2,arrowWaveDelay:3});
  const moves=[[1,0,0,0,2]];
  let first,gap=false,second=false;
  for(let i=1;i<=60;i++){
    g.advance(i,moves);
    const disks=new Set(g.arrows.map(a=>a.prediction));
    g.collectPendingPredictions(disks);
    if(i===1)first=g.arrows[0].prediction;
    if(!g.arrows.length&&i<30)gap=true;
    if(g.arrows.length&&i>30)second=true;
    if(i<=30||g.arrows.length){
      assert.equal(disks.size,1);assert.ok(disks.has(first));assert.equal(first.radius,.5);
    }else assert.equal(disks.size,0);
  }
  assert.ok(gap&&second);assert.equal(g.arrows.length,0);
});
