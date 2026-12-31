import test from "node:test";
import assert from "node:assert/strict";
import {queueGratePickup,gratePoint,pickupGrates,onGrate} from "../grate-pickups.js";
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

test("two peers agree on four powerups sharing one grate including renewals",()=>{
  function simulate(){
    const g=campaignMatch([1,2],578,{refillCount:0,healthCount:4,healthDelayMin:.1,healthDelayMax:.1},0,grates);
    const history=[];
    for(let tick=1;tick<=12;tick++){
      g.advance(tick,[]);
      const points=g.items.filter(b=>b.alive).map(b=>({x:b.x/10,z:b.z/10}));
      assert.equal(points.length,1);
      const on=points.filter(p=>onGrate(grates,p));
      assert.equal(on.length,1);
      assert.ok(on.every(p=>Math.hypot(p.x,p.z)<=grates[0].radius+.001));
      history.push(points);
      for(const b of g.items)if(b.alive){b.alive=false;b.due=tick+1}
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

test("arrow refills, bombs and boxes stay off grates while one powerup occupies the grate",()=>{
  const g=campaignMatch([1,2],578,{squareCount:1,tallCount:1,crateCount:1,refillCount:1,bombCount:1,healthCount:1,shieldCount:1,energyCount:1,invincibleCount:1},0,grates);
  for(const b of g.items)Object.assign(b,{x:0,z:0,due:1});
  g.advance(1,[]);
  const boxes=g.items.filter(b=>(b.box||b.kind==="refill"||b.kind==="bomb")&&b.alive);
  assert.equal(boxes.length,5);
  assert.ok(boxes.every(b=>!onGrate(grates,{x:b.x/10,z:b.z/10},.8)));
  assert.equal(g.items.filter(b=>b.alive&&onGrate(grates,{x:b.x/10,z:b.z/10})).length,1);
});

const panels=pickupGrates([-16,0,16].map(x=>({key:"builtin:drop-grate",x,z:15})),{});
test("reservations exclude the whole grate even if the last empty grate is blocked",()=>{
  const occupied=[panels[0],panels[0],panels[1]];
  const pick=allowed=>gratePoint(panels,()=>.25,allowed,occupied);
  assert.ok(onGrate([panels[2]],pick(()=>true)));
  assert.equal(pick(p=>!onGrate([panels[2]],p)),null);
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
    assert.deepEqual(counts(),[1,1,1]);
    const waiting=g.items.find(b=>!b.alive);
    const empty=panels[0];
    const item=contents(empty)[0];
    item.alive=false;item.due=52;
    g.advance(11,[]);
    assert.equal(contents(empty)[0],waiting);
    assert.deepEqual(counts(),[1,1,1]);
  }
});

test("the shared waiting line keeps only the ten earliest requests",()=>{
  const waiting=[];
  for(let i=25;i>=1;i--)queueGratePickup(waiting,i,i);
  assert.deepEqual(waiting.map(w=>w.slot),[1,2,3,4,5,6,7,8,9,10]);
});

test("four independent grates never hold more than four of forty requests",()=>{
  const four=pickupGrates([-15,15].flatMap(x=>[-15,15].map(z=>({key:"builtin:drop-grate",x,z}))),{});
  const g=campaignMatch([1,2],577,{healthCount:10,shieldCount:10,energyCount:10,invincibleCount:10,refillCount:0},0,four);
  for(const b of g.items)b.due=1;
  for(let t=1;t<=51;t+=10){
    g.advance(t,[]);
    const active=g.items.filter(b=>b.alive);
    assert.equal(active.length,4);
    for(const panel of four)assert.equal(active.filter(b=>onGrate([panel],{x:b.x/10,z:b.z/10})).length,1);
  }
});

test("one drink remains until collected and only then starts its replacement delay",()=>{
  const g=campaignMatch([1,2],577,{energyCount:1,refillCount:0,energyDelayMin:2,energyDelayMax:2},0,grates);
  const b=g.items[0];
  g.advance(20,[]);
  assert.ok(b.alive);
  const id=b.id;
  g.advance(45,[]);
  assert.equal(b.id,id);
  const soldier=g.units[0].members[0],old={x:soldier.x,z:soldier.z};
  Object.assign(soldier,{x:b.x,z:b.z});
  g.advance(46,[]);
  assert.equal(b.alive,false);
  assert.equal(b.due,66);
  Object.assign(soldier,old);
  g.advance(65,[]);
  assert.equal(b.alive,false);
  g.advance(66,[]);
  assert.ok(b.alive);
  assert.notEqual(b.id,id);
  assert.equal(g.items.length,1);
});
