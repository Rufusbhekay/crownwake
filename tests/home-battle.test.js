import test from "node:test";
import assert from "node:assert/strict";
import {openingPositions,homeWaypoint,homeHordeColour} from "../home-battle.js";

test("Home rotates entrances and mixes two and three horde openings",()=>{
  const focus={x:2,z:-3},right={x:.8,z:-.6};
  let seed=12;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sizes=new Set(),sectors=new Set();
  for(let i=0;i<200;i++){
    const wave=openingPositions(focus,right,14,3,random);
    sizes.add(wave.length);
    sectors.add(Math.floor(Math.atan2(wave[0].z-focus.z,wave[0].x-focus.x)*4/Math.PI));
    for(const a of wave)for(const b of wave)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>12);
    assert.equal(openingPositions(focus,right,14,2,random).length,2);
  }
  assert.equal(sectors.size,8);
  assert.deepEqual([...sizes].sort(),[2,3]);
});

test("Menu waypoints lead idle hordes back near the fixed camera",()=>{
  const focus={x:-4,z:2};
  for(let i=0;i<100;i++){
    const destination=homeWaypoint(focus,()=>i/100);
    assert.ok(Math.hypot(destination.x-focus.x,destination.z-focus.z)<=3.000001);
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
