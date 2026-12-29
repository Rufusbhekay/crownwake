import test from "node:test";
import assert from "node:assert/strict";
import {DECAL,snapDecal,validDecal} from "../floor-decals.js";
import {readAdjustment,transformType} from "../blueprint-transforms.js";
import {grateLayout} from "../settings-management.js";
test("floor decals retain leading zeros, styles and independent transforms",()=>{
  const decal={kind:"number",text:"007",size:4,color:"#fff5da"};
  const adjustment={decal,scale:[1,1,1],rotation:[0,0,0,1]};
  assert.deepEqual(readAdjustment(adjustment),adjustment);
  assert.equal(transformType({placedModelKey:DECAL}),null);
  assert.deepEqual(snapDecal({x:-.1,z:2.2},2),{x:-1,z:3});
  for(const text of ["","1a","7".repeat(33)])assert.equal(validDecal({...decal,text}),false);
  const item={key:DECAL,x:1,z:3,adjustment},other={key:"builtin:box",x:3,z:4};
  const base={models:[other,item],scene:{}};
  assert.equal(grateLayout(base,[item]),undefined);
  for(const kind of ["skull","danger"]){
    const changed=structuredClone(item);
    changed.adjustment.decal.kind=kind;
    assert.deepEqual(grateLayout(base,[changed]).models,[other,changed]);
  }
  assert.deepEqual(grateLayout(base,[]).models,[other]);
});
