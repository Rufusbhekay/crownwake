import test from "node:test";
import assert from "node:assert/strict";
import {observeMovement,leadVolley} from "../arrow-volley.js";

for(const height of [0,.45])test("Enemy leads CH at target height "+height,()=>{
  const aim={group:1,x:10,z:0},origin={x:0,z:0};
  const foes=[1,2,3].map(()=>({unit:{},group:1}));
  const fire=(arrowSpeed=18)=>leadVolley(aim,foes,origin,{arrowSpeed},1.8,15,{minX:-20,maxX:20,minZ:-20,maxZ:20},height);
  const step=(now,x,z)=>foes.forEach(p=>observeMovement(p.unit,{x,z},now));
  step(0,10,0);
  assert.equal(fire(),aim);
  step(.1,10,.2);
  assert.ok(fire().z>2);
  assert.ok(fire(10).z>fire(30).z);
  step(.2,10,0);
  assert.ok(fire().z<0);
  step(.3,10,0);
  observeMovement(foes[0].unit,{x:11,z:0},.4);
  assert.equal(fire(),aim);
  step(.5,8,0);
  assert.equal(fire(),null);
  step(.6,10,0);
  assert.ok(Math.abs(fire().x-15)<1e-9);
});

