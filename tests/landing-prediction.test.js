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
test("nearby shots share a stationary four-tile circle, separate targets and sides stay distinct",()=>{
  const p=createLandingPredictions(1.8);
  p.begin();p.track(shot(2),.5,false);p.track(shot(2.5),.6,false);
  p.track(shot(2),.7,true);p.track(shot(12),.5,false);
  assert.equal(p.end().length,3);
  p.begin();p.track(shot(2.5),.9,false);
  assert.deepEqual(p.end(),[{x:2,z:4,enemy:false,radius:3.6,active:true}]);
});
