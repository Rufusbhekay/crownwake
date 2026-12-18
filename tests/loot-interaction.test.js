import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX_MAX_HEALTH, boxApproach, lootAttackSlots, assignLootSlots, applyBoxDamage, rollLootOutcome, reconcileLootSpawns, lootSpawnSpacing, lootIndicatorOpacity, advanceIndicatorPulse } from '../loot-interaction.js';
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

test("loot rewards have the requested chances across twenty rolls",()=>{
  const counts={};
  for(let roll=0;roll<20;roll++){
    const {faction,count}=rollLootOutcome((roll+.5)/20),key=faction+":"+count;
    counts[key]=(counts[key]??0)+1;
  }
  assert.deepEqual(counts,{"player:1":7,"player:2":4,"player:3":3,"null:0":2,"enemy:1":2,"enemy:2":2});
  const enemyCounts={};
  for(let roll=0;roll<20;roll++){
    const {faction,count}=rollLootOutcome((roll+.5)/20,true),key=faction+":"+count;
    enemyCounts[key]=(enemyCounts[key]??0)+1;
  }
  assert.deepEqual(enemyCounts,{"horde:1":7,"horde:2":4,"horde:3":3,"null:0":2,"player:1":1,"player:2":1,"enemy:1":1,"enemy:2":1});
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
