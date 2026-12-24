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
