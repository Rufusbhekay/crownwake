import test from "node:test";
import assert from "node:assert/strict";
import {recoverStalledHorde,chooseObjective,orangeBattle,selectPickupPriority,shouldFleeHorde} from "../enemy-objectives.js";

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

test("EN abandons blocked loot in both modes, then retries after cooldown",async()=>{
  const {soldierLogic}=await import("../soldier-logic.js");
  const {chooseRecoveryObjective}=await import("../enemy-objectives.js");
  const h=actor(),box=item(1),other=item(4);
  const target=box.source;
  target.position=box.position;
  Object.assign(target.userData,{hp:50,obstacle:{halfX:1,halfZ:1}});
  h.objective=chooseObjective(h,[box],10,false);
  const unit=h.soldiers[0];
  Object.assign(unit,{id:1,position:{x:0,z:0,set(){}},rotation:{y:0}});
  Object.assign(unit.userData,{faction:"enemy",velocity:{set(){}},collisionHalf:{x:.1,z:.1},attack:5});
  const ctx={placedModels:[target],blueprints:{lootChargeSpeed:7},GROUND_Y:0};
  const {attackLootBox}=soldierLogic(ctx);
  for(let i=1;i<=360&&h.objective;i++){
    ctx.totalTime=i/50;
    attackLootBox(target,h,h.soldiers,h.soldiers,.02);
    if(i===110)assert.equal(h.lootProgress.retry,true);
  }
  assert.equal(target.userData.hp,50);
  assert.equal(h.objective,null);
  assert.equal(unit.userData.lootSlam,null);
  assert.equal(chooseObjective(h,[box,other],10,false,7).source,other.source);
  assert.equal(chooseRecoveryObjective(h,[box,other],7).source,other.source);
  assert.equal(chooseObjective(h,[box],10,false,17).source,target);
});

test("EN keeps looting while closing distance or damaging a box",async()=>{
  const {trackLootProgress}=await import("../enemy-objectives.js");
  const h=actor(),target=item(1).source;
  target.userData.hp=50;
  for(let i=0;i<20;i++){
    if(i>10)target.userData.hp--;
    assert.equal(trackLootProgress(h,target,Math.max(.2,10-i),1,i),"slots");
  }
});

function stalledFormation(){
  const horde=actor();
  horde.position={x:40,z:0,copy(p){Object.assign(this,p)}};
  horde.soldiers=[40,40,40,28].map(x=>({position:{x,z:0},userData:{alive:true,horde,travelOffset:{},obstacleRoute:{}}}));
  return horde;
}
test("one blocked straggler releases a completed waypoint without teleporting soldiers",()=>{
  const h=stalledFormation(),step=t=>recoverStalledHorde(h,h.soldiers,{x:37,z:0},t);
  assert.equal(step(0),false);
  assert.equal(step(3.9),false);
  assert.equal(step(4),true);
  assert.equal(h.position.x,37);
  assert.equal(h.roamDestination,null);
  assert.equal(h.roamTimer,0);
  assert.deepEqual(h.soldiers.map(s=>s.position.x),[40,40,40,28]);
  assert.ok(h.soldiers.every(s=>!s.userData.travelOffset&&!s.userData.obstacleRoute));
});
test("ongoing progress, idle pauses and combat do not trigger recovery",()=>{
  const h=stalledFormation(),step=t=>recoverStalledHorde(h,h.soldiers,{x:37,z:0},t);
  for(let t=0;t<15;t++){
    h.soldiers[3].position.x+=.2;
    assert.equal(step(t),false);
  }
  h.soldiers[0].userData.lockedTarget={userData:{alive:true}};
  assert.equal(step(30),false);
  h.soldiers[0].userData.lockedTarget=null;
  h.roamDestination=null;h.roamTimer=12;
  assert.equal(step(50),false);
  assert.equal(h.roamTimer,12);
});
test("an unreachable pickup is temporarily skipped by the group and individual soldiers",()=>{
  const h=stalledFormation(),s=h.soldiers[0];
  const signal={source:{userData:{alive:true,energyPickup:true}},position:{x:42,z:0}};
  s.userData.pickupPriority=selectPickupPriority(s,[signal],[],10);
  const step=t=>recoverStalledHorde(h,h.soldiers,{x:37,z:0},t);
  step(1);
  assert.ok(step(5));
  assert.equal(selectPickupPriority(s,[signal],[],10,null,6),null);
  assert.equal(chooseObjective(h,[signal],10,false,6),null);
  assert.equal(selectPickupPriority(s,[signal],[],10,null,16).source,signal.source);
});

test("a stationary combat pursuit releases its unreachable target and regroups without moving units",async()=>{
  const {recoverStalledPursuit,pursuitCoolingDown}=await import("../enemy-objectives.js");
  const h=stalledFormation(),center={x:37,z:0},target={soldiers:[]};
  const tick=t=>recoverStalledPursuit(h,h.soldiers,center,target,t);
  assert.equal(tick(0),false);
  assert.equal(tick(3.9),false);
  assert.equal(tick(4),true);
  assert.equal(h.position.x,37);
  assert.equal(h.roamTimer,0);
  assert.equal(h.roamDestination,null);
  assert.deepEqual(h.soldiers.map(s=>s.position.x),[40,40,40,28]);
  assert.equal(pursuitCoolingDown(h,target,8),true);
  assert.equal(pursuitCoolingDown(h,target,9),false);
});
test("pursuit recovery respects active movement, duels and company zero",async()=>{
  const {recoverStalledPursuit,pursuitCoolingDown}=await import("../enemy-objectives.js");
  const h=stalledFormation(),center={x:37,z:0},tick=t=>recoverStalledPursuit(h,h.soldiers,center,0,t);
  for(let t=0;t<10;t++){center.x+=1;assert.equal(tick(t),false)}
  h.soldiers[0].userData.lockedTarget={userData:{alive:true}};
  assert.equal(tick(30),false);
  h.soldiers[0].userData.lockedTarget=null;
  assert.equal(tick(31),false);
  assert.equal(tick(35),true);
  assert.equal(pursuitCoolingDown(h,0,36),true);
  assert.equal(pursuitCoolingDown(h,1,36),false);
});
