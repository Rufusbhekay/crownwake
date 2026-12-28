import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX_MAX_HEALTH, isAssignedLootAttacker, clearLootAssignment, boxApproach, advanceLootSlam, lootAttackSlots, assignLootSlots, applyBoxDamage, rollLootOutcome, reconcileLootSpawns, lootSpawnSpacing, lootIndicatorOpacity, advanceIndicatorPulse } from '../loot-interaction.js';
const box={minX:-1,maxX:1,minZ:-1,maxZ:1};
test('soldiers approach the closest face without entering the box',()=>{
  assert.deepEqual(boxApproach({x:3,z:.5},box),{distance:2,point:{x:1.6,z:.5}});
  assert.deepEqual(boxApproach({x:0,z:0},box).point,{x:-1.6,z:0});
  const corner=boxApproach({x:2,z:2},box);assert.ok(corner.point.x>1&&corner.point.z>1);
});
test('damage accumulates and health stops at zero',()=>{
  assert.equal(applyBoxDamage(BOX_MAX_HEALTH,10),40);
  assert.equal(applyBoxDamage(10,25),0);
  assert.equal(applyBoxDamage(10,-2),10);
});

test("loot rewards have the requested chances across forty rolls",()=>{
  const counts={}, enemyCounts={};
  for(let roll=0;roll<40;roll++){
    for(const [enemyOpener,result] of [[false,counts],[true,enemyCounts]]){
      const {faction,count,pickup}=rollLootOutcome((roll+.5)/40,enemyOpener), key=pickup??(faction+":"+count);
      result[key]=(result[key]??0)+1;
    }
  }
  assert.deepEqual(counts,{"player:2":5,"player:3":10,"player:4":5,"player:5":4,"enemy:2":4,"enemy:1":2,health:5,bomb:2,speed:3});
  assert.deepEqual(enemyCounts,{"horde:2":5,"horde:3":10,"horde:4":5,"horde:5":4,"enemy:2":4,"enemy:1":2,health:5,bomb:2,speed:3});
});

test('box replacement timers honor the target and preserve delayed spawns',()=>{
  const queue=[15];
  assert.deepEqual(reconcileLootSpawns(queue,1,2,10),[15]);
  assert.deepEqual(reconcileLootSpawns(queue,1,3,10),[10,15]);
  assert.deepEqual(reconcileLootSpawns(queue,2,2,11),[]);
  assert.deepEqual(reconcileLootSpawns(queue,0,2,12),[12,12]);
});

test('loot indicators pulse again at the configured interval',()=>{
  assert.equal(lootIndicatorOpacity(0,2,5),0);
  assert.equal(lootIndicatorOpacity(1,2,5),1);
  assert.equal(lootIndicatorOpacity(3,2,5),0);
  assert.equal(lootIndicatorOpacity(5,2,5),0);
  assert.equal(lootIndicatorOpacity(6,2,5),1);
  assert.equal(lootIndicatorOpacity(1,6,2),1);
});

test('indicator intervals are sampled again within the chosen range',()=>{
 const state={},values=[0,1,.5],rng=()=>values.shift();
 assert.equal(advanceIndicatorPulse(state,0,1,3,4,rng),0);
 assert.equal(state.pulseNext,3);
 advanceIndicatorPulse(state,3,1,3,4,rng);assert.equal(state.pulseNext,7);
 advanceIndicatorPulse(state,7,1,3,4,rng);assert.equal(state.pulseNext,10.5);
});

test("loot spacing adapts to the map and number of boxes",()=>{
  assert.ok(lootSpawnSpacing(162,2)>lootSpawnSpacing(162,12));
  assert.ok(lootSpawnSpacing(90,4)<lootSpawnSpacing(162,4));
  assert.ok(lootSpawnSpacing(90,12)>=10);
});

test('loot attackers receive distinct positions around the box',()=>{
 const slots=lootAttackSlots(box,4),assigned=assignLootSlots([{x:0,z:4},{x:1,z:4},{x:2,z:4},{x:3,z:4}],slots);
 assert.equal(new Set(assigned).size,4);
 assert.ok(slots.some(p=>p.x<box.minX));assert.ok(slots.some(p=>p.x>box.maxX));
 assert.ok(slots.some(p=>p.z<box.minZ));assert.ok(slots.some(p=>p.z>box.maxZ));
});

test("CH repeatedly retreats and slams at the box boundary",()=>{
  const state={phase:"retreat"},half={x:.215,z:.195};let pos={x:1.6,z:0},hits=0,furthest=pos.x;
  for(let frame=0;frame<240&&hits<3;frame++){
    const step=advanceLootSlam(state,pos,box,half,1/60);
    assert.ok(step.x>=1+half.x-0.0001,"soldier must not enter the box");
    if(step.hit){assert.ok(furthest>1.7,"soldier retreats between hits");hits++;furthest=step.x}
    pos=step;furthest=Math.max(furthest,pos.x);
  }
  assert.equal(hits,3);
});

test("loot attackers curve away in different directions before charging",()=>{
  const half={x:.215,z:.195},start={x:1.3,z:0};
  const a={phase:"retreat",seed:0},b={phase:"retreat",seed:1};let pa=start,pb=start;
  for(let i=0;i<20;i++){pa=advanceLootSlam(a,pa,box,half,1/60);pb=advanceLootSlam(b,pb,box,half,1/60)}
  assert.ok(pa.x>start.x&&pb.x>start.x);
  assert.ok(pa.z*pb.z<0);
  assert.ok(pa.x>=1+half.x&&pb.x>=1+half.x);
});

test("new move orders clear loot assignments and stale routes",()=>{
 const box={userData:{alive:true}},worker={userData:{lootSlam:{},lootStrikeTarget:box,obstacleRoute:{}}},guard={userData:{}};
 const anchor={lootTarget:box,lootTeam:[worker],lootTeamTarget:box,lootSlots:new Map(),lootSlotTarget:box};
 assert.equal(isAssignedLootAttacker(anchor,worker),true);assert.equal(isAssignedLootAttacker(anchor,guard),false);
 clearLootAssignment(anchor,[worker,guard]);
 assert.equal(isAssignedLootAttacker(anchor,worker),false);assert.equal(worker.userData.lootSlam,null);
 assert.equal(worker.userData.lootStrikeTarget,null);assert.equal(worker.userData.obstacleRoute,null);
});

test("loot charge speed controls distance travelled before impact",async()=>{
  const {advanceLootSlam}=await import("../loot-interaction.js");
  const pos={x:0,z:0},box={minX:10,maxX:12,minZ:-1,maxZ:1},half={x:.2,z:.2};
  const slow=advanceLootSlam({phase:"charge"},pos,box,half,.1,[],7);
  const fast=advanceLootSlam({phase:"charge"},pos,box,half,.1,[],14);
  assert.ok(fast.x>slow.x);assert.equal(fast.hit,false);assert.equal(slow.hit,false);
});

import {campaignMatch} from "../campaign-match.js";
test("EN box ambush fights its opener without adding remote CH archers",()=>{
  // Seed 4 rolls an ambush with the current roster. Seed 2 drops health.
  const game=campaignMatch([1],4,{chSoldierCount:3},1);
  const [ch,en]=game.units;
  const count=ch.members.length;
  game.items=[{id:5678,kind:"box",box:true,x:en.x+18,z:en.z,hp:1,alive:true}];
  game.advance(8,[]);
  const rival=game.units[2];
  assert.ok(rival.bot);
  assert.equal(rival.lootRival,en.i);
  assert.ok(rival.members.some(s=>en.members.some(e=>e.id===s.locked)));
  assert.equal(ch.members.length,count);
  game.advance(9,[[9,0,0,0,2]]);
  assert.equal(game.arrows.length,count);
  assert.ok(game.arrows.every(a=>a.from.x<0));
});
