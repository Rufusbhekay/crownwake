import test from "node:test";
import assert from "node:assert/strict";
import {createLandingPredictions} from "../landing-prediction.js";
const shot=x=>({to:{x,z:4},delay:.25,duration:1});
test("landing ring starts on launch, clears on impact and resets on cancellation",()=>{
  const p=createLandingPredictions(1.8);
  for(const [t,n] of [[0,0],[.25,1],[1,1],[1.25,0],[.4,1]]){
    p.begin();p.track(shot(2),t,false);assert.equal(p.end().length,n);
  }
  p.begin();assert.equal(p.end().length,0);
});
test("one tight disk includes staggered arrows across the full spread",()=>{
  const p=createLandingPredictions(1.8);
  p.begin();p.track(shot(2),.5,false);p.track(shot(8),.1,false);p.track(shot(3),.7,false);
  assert.deepEqual(p.end(),[{x:5,z:4,enemy:false,radius:3}]);
  p.begin();p.track(shot(2),.7,false);p.track(shot(3),.9,false);
  assert.equal(p.end()[0].radius,.5);
});
test("non-collinear impacts and simultaneous enemy fire have independent bounds",()=>{
  const p=createLandingPredictions(1.8);
  p.begin();
  for(const [x,z] of [[0,0],[2,0],[1,2]])p.track({...shot(x),to:{x,z},predictionId:1},.5,false);
  p.track({...shot(1),predictionId:2},.5,true);
  const disks=p.end();
  assert.equal(disks.length,2);
  assert.deepEqual(disks[0],{x:1,z:.75,radius:1.25,enemy:false});
  assert.ok(disks[1].enemy&&disks[1].radius<.2);
});
