import test from "node:test";
import assert from "node:assert/strict";
import {BOMB_KEY,bombDefaults,triggerBomb,bombShakeOffset} from "../bomb-blueprint.js";
import {transformType,transformDefaults} from "../blueprint-transforms.js";
import {spawnCategory,scheduleSpawns,HEALTH_KEY} from "../pickup-blueprints.js";

const bomb=()=>({position:{x:10,z:5},userData:{placedModelKey:BOMB_KEY,alive:true}});
const soldier=(x,z,faction="player",hp=32)=>({position:{x,z},userData:{faction,alive:hp>0,hp}});
const damage=(_,unit,amount)=>{unit.userData.hp-=amount};

test("bomb ignores fallen and distant soldiers until a live soldier enters the circle",()=>{
  for(const side of ["player","amber"]){
    const mine=bomb(),inside=soldier(10,8,side),outside=soldier(12.5,7.5),dead=soldier(10,5,side,0);
    assert.equal(triggerBomb(mine,[dead,outside],bombDefaults,damage),false);
    assert.equal(mine.userData.alive,true);
    assert.equal(triggerBomb(mine,[dead,outside,inside],bombDefaults,damage),true);
    assert.deepEqual([dead,outside,inside].map(s=>s.userData.hp),[0,32,2]);
  }
});
test("a single explosion hits all nearby factions only once using the selected damage",()=>{
  const mine=bomb(),units=[soldier(10,5),soldier(14,8,"amber"),soldier(15.1,5,"coral")];
  const settings={bombRadius:5,bombDamage:12};
  assert.equal(triggerBomb(mine,units,settings,damage),true);
  assert.equal(triggerBomb(mine,units,settings,damage),false);
  assert.deepEqual(units.map(s=>s.userData.hp),[20,20,32]);
});
test("bombs have independent transforms and a dedicated spawn count",()=>{
  const data=bomb().userData;
  assert.equal(transformType(data),"bomb");
  assert.equal(spawnCategory(data),BOMB_KEY);
  for(const axis of ["X","Y","Z"]){
    assert.equal(transformDefaults["bombSize"+axis],6);
    assert.equal(transformDefaults["bombRotation"+axis],0);
  }
});

test("blast reaches beyond detection only after a soldier triggers the bomb",()=>{
  const mine=bomb(),outer=soldier(14,8,"amber"),far=soldier(15.1,5),inner=soldier(10,7);
  const settings={...bombDefaults,bombRadius:2,bombBlastRadius:5,bombEffectSize:.25,bombDamage:9};
  assert.equal(triggerBomb(mine,[outer,far],settings,damage),false);
  assert.equal(triggerBomb(mine,[outer,far,inner],settings,damage),true);
  assert.deepEqual([outer,far,inner].map(s=>s.userData.hp),[23,32,23]);
});

test("an oversized visual effect does not change bomb damage range",()=>{
  const mine=bomb(),a=soldier(10,8),b=soldier(10,8.01);
  triggerBomb(mine,[a,b],{...bombDefaults,bombEffectSize:3},damage);
  assert.deepEqual([a.userData.hp,b.userData.hp],[2,32]);
});

test("bomb pushback is independent of damage for both hordes",()=>{
  for(const strength of [0,2.25,7.5,10]){
    const units=[soldier(9,5),soldier(11,5,"amber"),soldier(14,5,"coral")];
    const hits=[];
    triggerBomb(bomb(),units,{...bombDefaults,bombPushback:strength,bombDamage:7},(source,unit,hp,pushback)=>{
      damage(source,unit,hp);
      hits.push([unit,pushback]);
    });
    assert.deepEqual(hits,[[units[0],strength],[units[1],strength]]);
    assert.deepEqual(units.map(s=>s.userData.hp),[25,25,32]);
  }
});

test("bomb shake hits immediately, scales with strength and stops after 300 ms",()=>{
  assert.equal(bombShakeOffset(0,0,900),null);
  assert.equal(bombShakeOffset(.3,10,900),null);
  assert.equal(bombShakeOffset(.6,10,900),null);
  for(const side of [390,900,2160]){
    const peak=bombShakeOffset(0,10,side);
    assert.ok(peak.x>0&&peak.x<=16);
    assert.equal(bombShakeOffset(0,5,side).x,peak.x/2);
    assert.ok(bombShakeOffset(1/30,10,side).x<0);
    const tail=bombShakeOffset(.25,10,side);
    assert.ok(Math.hypot(tail.x,tail.y)<peak.x*.05);
  }
});

test("manual bombs count toward the minimum and triggered bombs schedule a replacement",()=>{
  const manual=bomb(),auto=bomb(),state={queue:[]};
  auto.userData.automaticLoot=true;
  const level=[manual,auto,{userData:{healthPickup:true,alive:true}}];
  const missing=()=>2-level.filter(m=>spawnCategory(m.userData)===BOMB_KEY).length;
  const ready=now=>scheduleSpawns(state,missing(),now,5,10,()=>.5);
  assert.equal(missing(),0);
  assert.equal(ready(0),false);
  triggerBomb(auto,[soldier(10,5)],bombDefaults,damage);
  assert.equal(missing(),1);
  assert.equal(ready(1),false);
  assert.equal(ready(8.49),false);
  assert.equal(ready(8.5),true);
  assert.equal(spawnCategory(level[2].userData),HEALTH_KEY);
});

test("dynamite is safe to collect, then burns once and uses its own damage and radius",async()=>{
 const {armDynamite,DYNAMITE_KEY,dynamiteDefaults}=await import("../dynamite-pickup.js");
 const item=bomb(),d=item.userData,units=[soldier(10,5),soldier(13,5,"enemy"),soldier(14,5)];
 Object.assign(d,{placedModelKey:DYNAMITE_KEY,dynamitePickup:true});
 assert.equal(spawnCategory(d),DYNAMITE_KEY);
 assert.equal(triggerBomb(item,units,bombDefaults,damage,1),false);
 assert.equal(d.fuseLeft,undefined);
 assert.ok(armDynamite(d,{...dynamiteDefaults,dynamiteDamage:12,dynamiteFuse:2}));
 assert.equal(spawnCategory(d),null);
 assert.equal(armDynamite(d,dynamiteDefaults),false);
 assert.equal(triggerBomb(item,units,d.armedDynamite,damage,1),false);
 assert.equal(triggerBomb(item,units,d.armedDynamite,damage,1),true);
 assert.equal(triggerBomb(item,units,d.armedDynamite,damage,1),false);
 assert.deepEqual(units.map(s=>s.userData.hp),[20,20,32]);
});
