import test from "node:test";
import assert from "node:assert/strict";
import {chooseObjective,orangeBattle,selectPickupPriority,shouldFleeHorde} from "../enemy-objectives.js";

const actor=()=>({position:{x:0,z:0},soldiers:[{userData:{alive:true,hp:5,maxHp:10}}],roamDestination:{x:40,z:0}});
const item=(x,health=false)=>({source:{userData:{alive:true,healthPickup:health,interactable:!health}},position:{x,z:0}});

test("investigate blind, ignore identified false leads, then collect health",()=>{
  const en=actor(),box=item(14),health=item(32,true);
  const battle={source:actor(),position:{x:20,z:0}};
  const signals=[box,battle,health];
  const step=()=>en.objective=chooseObjective(en,signals,10,false);
  assert.equal(step().kind,"investigate");
  assert.equal(en.objective.source,box.source);
  en.position.x=4;
  assert.equal(step().source,battle.source);
  en.position.x=10;
  assert.equal(step().source,health.source);
  en.position.x=0;
  assert.equal(step().source,health.source);
  en.position.x=22;
  assert.equal(step().kind,"health");
  assert.equal(chooseObjective(en,signals,10,true),null);
  health.source.userData.alive=false;
  assert.equal(step().kind,"loot");
  assert.deepEqual(en.roamDestination,{x:40,z:0});
});
test("a healthy EN loots in the detection ring and combat wins",()=>{
  const en=actor(),box=item(11),health=item(1,true);
  en.soldiers[0].userData.hp=10;
  assert.equal(chooseObjective(en,[box,health],10,false),null);
  en.position.x=1;
  assert.equal(chooseObjective(en,[box,health],10,false).kind,"loot");
  assert.equal(chooseObjective(en,[box,health],10,true),null);
  en.roamDestination=null;
  assert.equal(chooseObjective(en,[box,health],10,false).kind,"loot");
});
test("an identified canister outranks an unknown signal and a box",()=>{
  const en=actor();
  assert.equal(chooseObjective(en,[item(15),item(4),item(10,true)],10,false).kind,"health");
  assert.equal(chooseObjective(en,[item(1,true)],10,true),null);
});
test("orange battles involve living EN on both sides and no CH",()=>{
  const soldiers=actor().soldiers;
  assert.equal(orangeBattle(soldiers),false);
  soldiers[0].userData.lockedTarget={userData:{alive:true,faction:"amber"}};
  assert.equal(orangeBattle(soldiers),true);
  soldiers[0].userData.lockedTarget.userData.faction="player";
  assert.equal(orangeBattle(soldiers),false);
});

test("EN prioritizes low-health recovery and detects coins and speed drinks",()=>{
  const en=actor(),coin={source:{userData:{alive:true,coinPickup:true}},position:{x:3,z:0}},boost={source:{userData:{alive:true,energyPickup:true}},position:{x:4,z:0}},health=item(5,true);
  assert.equal(chooseObjective(en,[coin,boost,health],10,false).kind,"health");
  en.soldiers[0].userData.hp=10;
  assert.equal(chooseObjective(en,[coin,boost,health],10,false).kind,"boost");
  assert.equal(chooseObjective(en,[coin],10,false).kind,"coin");
  assert.equal(chooseObjective(en,[coin,boost],10,true),null);
});

test("EN pickup priority compares distance and preserves urgent health journeys",()=>{
  const h=actor(),s=h.soldiers[0];s.position={x:0,z:0};s.userData.horde=h;s.userData.hp=8;
  const enemy={position:{x:5,z:0},userData:{alive:true}};
  const coin={source:{userData:{alive:true,coinPickup:true}},position:{x:2,z:0}};
  const boost={source:{userData:{alive:true,energyPickup:true}},position:{x:4,z:0}};
  const box=item(1),health=item(8,true);
  assert.equal(selectPickupPriority(s,[coin,boost,box],[enemy],10).kind,"coin");
  enemy.position.x=1;assert.equal(selectPickupPriority(s,[coin,boost,box],[enemy],10),null);
  s.userData.hp=4;const committed={kind:"health",...health};
  assert.equal(selectPickupPriority(s,[coin,health],[enemy],10,committed),committed);
  health.source.userData.alive=false;
  assert.equal(selectPickupPriority(s,[coin,health],[enemy],10,committed),null);
});

test("outnumbered EN flees only below the specified health or horde thresholds",()=>{
 const unit=hp=>({userData:{alive:true,hp,maxHp:100}});
 assert.equal(shouldFleeHorde([unit(29),unit(29),unit(80)],3,4),true);
 assert.equal(shouldFleeHorde([unit(30),unit(29),unit(80)],3,4),false);
 assert.equal(shouldFleeHorde([unit(29),unit(29),unit(80)],3,3),false);
 assert.equal(shouldFleeHorde([unit(100),unit(100)],10,3),true);
 assert.equal(shouldFleeHorde([unit(100),unit(100),unit(100)],10,4),false);
});

test("fleeing hordes prioritize health, keep a target and fall back to loot",async()=>{
 const {chooseRecoveryObjective}=await import("../enemy-objectives.js");
 const enemy={position:{x:0,z:0},soldiers:[{userData:{alive:true,hp:5,maxHp:20}}]};
 const health={userData:{alive:true,healthPickup:true}},box={userData:{alive:true,interactable:true}};
 const signals=[{source:box,position:{x:2,z:0}},{source:health,position:{x:10,z:0}}];
 assert.equal(chooseRecoveryObjective(enemy,signals).source,health);
 enemy.objective={source:box};
 assert.equal(chooseRecoveryObjective(enemy,signals).source,box);
 box.userData.alive=false;
 assert.equal(chooseRecoveryObjective(enemy,signals).source,health);
 health.userData.alive=false;
 assert.equal(chooseRecoveryObjective(enemy,signals),null);
});
