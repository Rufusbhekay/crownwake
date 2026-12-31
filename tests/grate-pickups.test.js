import test from "node:test";
import assert from "node:assert/strict";
import {gratePoint,pickupGrates,onGrate} from "../grate-pickups.js";
import {campaignMatch} from "../campaign-match.js";

const grates=pickupGrates([{key:"builtin:drop-grate",x:0,z:0,adjustment:{
  cells:[48,24],rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2]}}],{grateSize:1});

test("stretched rotated panels keep the centre radius inside the short side",()=>{
  assert.ok(onGrate(grates,{x:0,z:6}));
  assert.ok(!onGrate(grates,{x:6,z:0}));
  assert.ok(grates[0].radius>2&&grates[0].radius<3);
});

test("a blocked grate defers the pickup until space clears",()=>{
  assert.equal(gratePoint(grates,()=>0,()=>false),null);
  const g=campaignMatch([1,2],578,{refillCount:0,healthCount:1},0,grates);
  const item=g.items[0];
  item.due=1;
  g.units[0].members[0].x=0;
  g.units[0].members[0].z=0;
  g.advance(1,[]);
  assert.equal(item.alive,false);
  assert.equal(item.due,11);
  g.units[0].members[0].x=-120;
  g.advance(11,[]);
  assert.equal(item.alive,true);
  assert.ok(onGrate(grates,{x:item.x/10,z:item.z/10}));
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
      assert.equal(on.length,4);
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

test("arrow refills, bombs and boxes stay off grates while all four powerups spawn on them",()=>{
  const g=campaignMatch([1,2],578,{squareCount:1,tallCount:1,crateCount:1,refillCount:1,bombCount:1,healthCount:1,shieldCount:1,energyCount:1,invincibleCount:1},0,grates);
  for(const b of g.items)Object.assign(b,{x:0,z:0,due:1});
  g.advance(1,[]);
  const boxes=g.items.filter(b=>(b.box||b.kind==="refill"||b.kind==="bomb")&&b.alive);
  assert.equal(boxes.length,5);
  assert.ok(boxes.every(b=>!onGrate(grates,{x:b.x/10,z:b.z/10},.8)));
  assert.equal(g.items.filter(b=>b.alive&&onGrate(grates,{x:b.x/10,z:b.z/10})).length,4);
});

const panels=pickupGrates([-16,0,16].map(x=>({key:"builtin:drop-grate",x,z:15})),{});
test("reservations fill empty grates first, then the least crowded usable grate",()=>{
  const occupied=[panels[0],panels[0],panels[1]];
  const pick=allowed=>gratePoint(panels,()=>.25,allowed,occupied);
  assert.ok(onGrate([panels[2]],pick(()=>true)));
  assert.ok(onGrate([panels[1]],pick(p=>!onGrate([panels[2]],p))));
  assert.equal(pick(()=>false),null);
  assert.ok(onGrate([panels[1]],gratePoint([grates[0],panels[1]],()=>0,()=>true,[{x:0,z:6}])));
});

test("simultaneous mixed pickups spread across independent grates and refill a vacancy",()=>{
  for(let seed=1;seed<=20;seed++){
    const g=campaignMatch([1,2],seed,{healthCount:1,shieldCount:1,energyCount:1,invincibleCount:1,refillCount:0},0,panels);
    for(const b of g.items)b.due=1;
    g.advance(1,[]);
    const contents=panel=>g.items.filter(b=>b.alive&&onGrate([panel],{x:b.x/10,z:b.z/10}));
    const counts=()=>panels.map(p=>contents(p).length).sort();
    assert.deepEqual(counts(),[1,1,2]);
    const empty=panels.find(p=>contents(p).length===1);
    const item=contents(empty)[0];
    item.alive=false;item.due=2;
    g.advance(2,[]);
    assert.equal(contents(empty)[0],item);
    assert.deepEqual(counts(),[1,1,2]);
  }
});
