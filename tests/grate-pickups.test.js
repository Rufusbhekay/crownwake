import test from "node:test";
import assert from "node:assert/strict";
import {pickupBatch,pickupGrates,onGrate} from "../grate-pickups.js";
import {campaignMatch} from "../campaign-match.js";

const grates=pickupGrates([{key:"builtin:drop-grate",x:0,z:0,adjustment:{
  cells:[48,24],rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2]}}],{grateSize:1});

test("stretched rotated panels keep the centre radius inside the short side",()=>{
  assert.ok(onGrate(grates,{x:0,z:6}));
  assert.ok(!onGrate(grates,{x:6,z:0}));
  assert.ok(grates[0].radius>2&&grates[0].radius<3);
});

test("blocked grates fall back and rejected loads do not consume the quota",()=>{
  const batch=pickupBatch(),random=()=>0;
  assert.equal(batch.choose([],random,()=>true),null);
  assert.equal(batch.choose(grates,random,()=>false),null);
  batch.commit(false);
  assert.ok(batch.choose(grates,random,()=>true));
  for(const want of [true,true,false]){
    assert.equal(!!batch.choose(grates,random,()=>true),want);
    batch.commit(want);
  }
});

test("two peers agree on every batch of four powerups including renewals",()=>{
  function simulate(){
    const g=campaignMatch([1,2],578,{refillCount:0,healthCount:4,healthDelayMin:.1,healthDelayMax:.1},0,grates);
    const history=[];
    for(let tick=1;tick<=12;tick++){
      g.advance(tick,[]);
      const points=g.items.filter(b=>b.alive).map(b=>({x:b.x/10,z:b.z/10}));
      assert.equal(points.length,4);
      const on=points.filter(p=>onGrate(grates,p));
      assert.equal(on.length,2);
      assert.ok(on.every(p=>Math.hypot(p.x,p.z)<=grates[0].radius+.001));
      history.push(points);
      for(const b of g.items){b.alive=false;b.due=tick+1}
    }
    assert.notDeepEqual(history[0],history[1]);
    return history;
  }
  assert.deepEqual(simulate(),simulate());
});

test("box edges cannot intrude onto rotated grates",()=>{
  assert.ok(!onGrate(grates,{x:4,z:0}));
  assert.ok(onGrate(grates,{x:4,z:0},.8));
  assert.ok(!onGrate(grates,{x:5,z:0},.8));
});

test("blocked box renewals relocate without spending pickup slots",()=>{
  const g=campaignMatch([1,2],578,{squareCount:1,tallCount:1,crateCount:1,refillCount:0,healthCount:4},0,grates);
  for(const b of g.items)Object.assign(b,{x:0,z:0,due:1});
  g.advance(1,[]);
  const boxes=g.items.filter(b=>b.box&&b.alive);
  assert.equal(boxes.length,3);
  assert.ok(boxes.every(b=>!onGrate(grates,{x:b.x/10,z:b.z/10},.8)));
  assert.equal(g.items.filter(b=>b.alive&&onGrate(grates,{x:b.x/10,z:b.z/10})).length,2);
});
