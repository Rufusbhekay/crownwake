import test from "node:test";
import assert from "node:assert/strict";
import {collectHealth,nearestInjured,migrateBoxCounts,spawnCategory,HEALTH_KEY,scheduleSpawns,TALL_KEY,SQUARE_KEY,pickupEffectOwner,applySpeedPickup} from "../pickup-blueprints.js";

const unit=(x,hp,faction="player",companyId=0)=>({position:{x,z:0},userData:{alive:hp>0,hp,maxHp:32,faction,companyId}});
const pickup=()=>({position:{x:0,z:0},userData:{alive:true}});
const settings={healAmount:15,pickupRadius:1.5};

test("a canister selects the nearest eligible horde and never overheals",()=>{
  const ch=unit(1,10),en=unit(.5,26,"enemy"),can=pickup();
  const group=[unit(2,32,"player",1),unit(.1,0),ch,en];
  assert.equal(collectHealth(can,group,settings),en);
  assert.equal(en.userData.hp,32);
  assert.equal(collectHealth(can,group,settings),null);
  assert.equal(ch.userData.hp,10);
  assert.equal(nearestInjured(group,can.position),ch);
});
test("full, dead and out-of-range units leave the pickup untouched",()=>{
  const can=pickup(),ch=unit(1.51,8);
  assert.equal(collectHealth(can,[ch,unit(0,0),unit(0,32,"enemy",1)],settings),null);
  assert.ok(can.userData.alive);
  ch.position.x=1.5;
  assert.equal(collectHealth(can,[ch],settings),ch);
  assert.equal(ch.userData.hp,23);
});
test("split the saved total once and preserve independent minimums including zero",()=>{
  for(const [total,chance,square,tall] of [[2,50,1,1],[5,60,2,3],[4,0,4,0],[8,100,0,8]]){
    const settings={};
    migrateBoxCounts(settings,{lootBoxCount:total,tallChance:chance});
    assert.deepEqual(settings,{squareCount:square,tallCount:tall});
  }
  const saved={squareCount:0,tallCount:4,lootBoxCount:10};
  migrateBoxCounts(saved,saved);
  assert.equal(saved.squareCount,0);
  assert.equal(saved.tallCount,4);
});
test("box types replenish separately and health drops never replace ambient pickups",()=>{
  const box={alive:true,interactable:true};
  assert.equal(spawnCategory({...box,placedModelKey:SQUARE_KEY}),SQUARE_KEY);
  assert.equal(spawnCategory({...box,placedModelKey:"builtin:box"}),SQUARE_KEY);
  assert.equal(spawnCategory({...box,placedModelKey:TALL_KEY}),TALL_KEY);
  assert.equal(spawnCategory({...box,alive:false}),null);
  const health={alive:true,healthPickup:true,automaticLoot:true};
  assert.equal(spawnCategory(health),HEALTH_KEY);
  assert.equal(spawnCategory({...health,fromTallBox:true}),null);
});
test("independent spawn queues respect delays, replacement and count changes",()=>{
  const health={queue:[]},boxes={queue:[]};
  assert.equal(scheduleSpawns(health,2,0,5,9,()=>.5),false);
  assert.equal(scheduleSpawns(boxes,1,0,0,1,()=>0),true);
  assert.equal(scheduleSpawns(health,2,7,5,9,()=>0),true);
  health.queue.shift();
  scheduleSpawns(health,2,8,5,9,()=>0);
  assert.deepEqual(health.queue,[7,13]);
  assert.equal(scheduleSpawns(health,1,9,2,3,()=>0),false);
  assert.deepEqual(health.queue,[11]);
  assert.equal(scheduleSpawns(health,0,13,2,3,()=>0),false);
});

test("a full-health CH collector heals every company",()=>{
  const group=[unit(0,32),unit(20,10),unit(12,28),unit(3,0),unit(1,10)];
  group[4].userData.companyId=1;
  assert.equal(collectHealth(pickup(),group,settings),group[0]);
  assert.deepEqual(group.map(u=>u.userData.hp),[32,25,32,0,25]);
});
test("EN healing uses the horde ID rather than the shared faction",()=>{
  const group=[unit(0,10,"enemy"),unit(6,27,"enemy"),unit(.2,12,"enemy")];
  group[0].userData.horde=group[1].userData.horde={};
  group[2].userData.horde={};
  collectHealth(pickup(),group,settings);
  assert.deepEqual(group.map(u=>u.userData.hp),[25,32,12]);
});


test("speed pickups reach all CH companies and stay within the collecting EN team",()=>{
  const playerEffects={energyUntil:0},ch1=unit(0,20,"player",1),ch2=unit(9,20,"player",2);
  const en1=unit(0,20,"enemy"),en2=unit(2,20,"enemy"),rival=unit(3,20,"enemy");
  en1.userData.horde=en2.userData.horde={};rival.userData.horde={};
  assert.equal(applySpeedPickup(ch1,playerEffects,10,5),true);
  assert.equal(pickupEffectOwner(ch2,playerEffects).energyUntil,15);
  assert.equal(pickupEffectOwner(en1,playerEffects).energyUntil,undefined);
  assert.equal(applySpeedPickup(en1,playerEffects,20,5),true);
  assert.equal(pickupEffectOwner(en2,playerEffects).energyUntil,25);
  assert.equal(pickupEffectOwner(rival,playerEffects).energyUntil,undefined);
  assert.equal(playerEffects.energyUntil,15);
});

test("shields are shared with CH and absorb damage before health",async()=>{
  const {collectShield,absorbShieldDamage}=await import("../pickup-blueprints.js");
  const first=unit(0,32,"player",0),second=unit(20,32,"player",1),enemy=unit(1,32,"enemy");
  assert.equal(collectShield(pickup(),[first,second,enemy],{shieldAmount:15,pickupRadius:1.5}),first);
  assert.equal(first.userData.shield,15);assert.equal(second.userData.shield,15);assert.equal(enemy.userData.shield,undefined);
  assert.deepEqual(absorbShieldDamage(15,8),{shield:7,healthDamage:0});
  assert.deepEqual(absorbShieldDamage(7,10),{shield:0,healthDamage:3});
});

test("invincibility protects the collecting team only until its timer ends",async()=>{
 const {isInvincible}=await import("../pickup-blueprints.js");
 const player={invincibleUntil:20},ch=unit(0,32),other=unit(0,32,"enemy");other.userData.horde={invincibleUntil:12};
 assert.equal(isInvincible(ch,player,19),true);assert.equal(isInvincible(ch,player,20),false);
 assert.equal(isInvincible(other,player,11),true);assert.equal(isInvincible(other,player,12),false);
});

test("shield pickup feedback fires only for soldiers whose shield increased",async()=>{
 const {collectShield}=await import("../pickup-blueprints.js");
 const full=unit(0,32),injured=unit(3,32);full.userData.shield=32;injured.userData.shield=4;
 const affected=[];collectShield(pickup(),[full,injured],{shieldAmount:15,pickupRadius:1.5},s=>affected.push(s));
 assert.deepEqual(affected,[injured]);
});
