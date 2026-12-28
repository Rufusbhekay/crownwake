import test from "node:test";
import assert from "node:assert/strict";
import {openingPositions,homeWaypoint,homeHordeColour} from "../home-battle.js";

test("Home stages a first encounter while preserving the saved Campaign wave",()=>{
  const wave=Object.freeze([{x:30,z:30},{x:-30,z:30},{x:15,z:45}]);
  const focus={x:2,z:-3},right={x:.8,z:-.6};
  const [left,rightSide,other]=openingPositions(wave,focus,right,14);
  assert.equal(other,wave[2]);
  assert.equal(wave[0].x,30);
  const distance=Math.hypot(left.x-rightSide.x,left.z-rightSide.z);
  assert.ok(distance>14&&distance<=20.000001);
  assert.ok(Math.abs((left.x+rightSide.x)/2-focus.x)<1e-6);
});

test("Menu waypoints lead idle hordes back near the fixed camera",()=>{
  const focus={x:-4,z:2};
  for(let i=0;i<100;i++){
    const destination=homeWaypoint(focus,()=>i/100);
    assert.ok(Math.hypot(destination.x-focus.x,destination.z-focus.z)<=6);
  }
});

test("Home separates identical published EN slots, even with extra loot rivals",()=>{
  const blue=0x4c6fc4,hordes=[];
  for(let i=0;i<18;i++){
    const color=homeHordeColour(blue,hordes);
    assert.ok(!hordes.some(h=>h.color===color));
    hordes.push(Object.freeze({color}));
  }
  assert.equal(hordes[0].color,blue);
  assert.equal(hordes[1].color,0xf28528);
});

test("Home keeps distinct settings and can reuse a defeated team's colour",()=>{
  const active=[{color:0x4c6fc4}];
  assert.equal(homeHordeColour(0xf12d53,active),0xf12d53);
  assert.notEqual(homeHordeColour(0x4c6fc5,active),0x4c6fc5);
  assert.equal(homeHordeColour(0x4c6fc4,[]),0x4c6fc4);
});
