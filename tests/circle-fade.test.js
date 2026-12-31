import test from "node:test";
import assert from "node:assert/strict";
import {organicCircleRadius,circleFadeCoverage} from "../circle-fade.js";
test("organic fade varies by direction at the same radius but stays stable",()=>{
  const radius=.67,values=Array.from({length:12},(_,i)=>organicCircleRadius(radius*Math.cos(i*Math.PI/6),radius*Math.sin(i*Math.PI/6)));
  assert.ok(Math.max(...values)-Math.min(...values)>.2);
  assert.equal(organicCircleRadius(.6,.2),organicCircleRadius(.6,.2));
  assert.equal(organicCircleRadius(0,0),0);
  assert.equal(organicCircleRadius(1,0),1);
});
test("extra fade beyond 100 extends the transparent region without losing the outer edge",()=>{
  for(const radius of [.25,.5,.75,.95]){
    const levels=[0,65,100,200,300].map(f=>circleFadeCoverage(radius,f));
    assert.ok(levels.every((v,i)=>i===0||v<=levels[i-1]));
    assert.ok(levels[4]<levels[2]);
  }
  assert.equal(circleFadeCoverage(0,300),0);
  for(const f of [0,65,100,200,300])assert.equal(circleFadeCoverage(1,f),1);
});
