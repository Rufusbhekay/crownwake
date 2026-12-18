import test from "node:test";
import assert from "node:assert/strict";
import {chooseObjective,orangeBattle} from "../enemy-objectives.js";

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
test("a healthy EN only loots in the detection ring during travel, and combat wins",()=>{
  const en=actor(),box=item(11),health=item(1,true);
  en.soldiers[0].userData.hp=10;
  assert.equal(chooseObjective(en,[box,health],10,false),null);
  en.position.x=1;
  assert.equal(chooseObjective(en,[box,health],10,false).kind,"loot");
  assert.equal(chooseObjective(en,[box,health],10,true),null);
  en.roamDestination=null;
  assert.equal(chooseObjective(en,[box,health],10,false),null);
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
