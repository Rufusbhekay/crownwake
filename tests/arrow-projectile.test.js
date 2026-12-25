import test from "node:test";
import assert from "node:assert/strict";
import {arrowPoint} from "../arrow-projectile.js";

for(const arc of [0,5,15])test("arrow accelerates along the path with arc height "+arc,()=>{
  const shot={from:{x:0,y:.7,z:0},to:{x:6,y:.45,z:8},arc,delay:.25,duration:2};
  assert.equal(arrowPoint(shot,0).visible,false);
  let last=arrowPoint(shot,.25),previous=0;
  for(let interval=0;interval<10;interval++){
    let distance=0;
    for(let i=1;i<=20;i++){
      const p=arrowPoint(shot,.25+(interval*20+i)/100);
      distance+=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);
      last=p;
    }
    assert.ok(distance>previous);
    previous=distance;
  }
  assert.equal(last.done,true);
  assert.deepEqual([last.x,last.y,last.z],[6,.45,8]);
  assert.deepEqual(arrowPoint(shot,Infinity),last);
});

test("flight curves vary speed without moving the impact point or time",()=>{
  const shot={from:{x:0,y:1,z:0},to:{x:10,y:1,z:0},delay:0,duration:1,arc:0};
  for(const [arrowCurve,quarter] of [2.5,.625,4.375,1.5625].entries()){
    const a={...shot,arrowCurve,arrowStrength:100};
    assert.equal(arrowPoint(a,.25).x,quarter);
    assert.equal(arrowPoint({...a,arrowStrength:0},.25).x,2.5);
    assert.equal(arrowPoint(a,.99).done,false);
    assert.equal(arrowPoint(a,1).done,true);
    assert.equal(arrowPoint(a,1).x,10);
  }
});
