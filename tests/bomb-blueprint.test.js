import test from "node:test";
import assert from "node:assert/strict";
import {BOMB_KEY,bombDefaults,triggerBomb} from "../bomb-blueprint.js";
import {transformType,transformDefaults} from "../blueprint-transforms.js";
import {spawnCategory} from "../pickup-blueprints.js";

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
test("bombs have independent transforms and stay out of pickup spawn counts",()=>{
  const data=bomb().userData;
  assert.equal(transformType(data),"bomb");
  assert.equal(spawnCategory(data),null);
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
