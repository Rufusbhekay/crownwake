import test from "node:test";
import assert from "node:assert/strict";
import {createQueue} from "../tools/lobby.mjs";
import {campaignMatch} from "../campaign-match.js";

for(const left of [0,1])test("Campaign continues when player "+(left+1)+" leaves",()=>{
  let now=10000;
  const queue=createQueue(()=>now);
  const ask=(i,action,move)=>queue({mode:"campaign",token:String(i).repeat(32),action,hero:i+1,move});
  ask(0,"queue");
  const room=ask(1,"queue");
  assert.equal(room.ready,true);
  const a=campaignMatch(room.players,room.seed),b=campaignMatch(room.players,room.seed);
  ask(0,"sync",[-150,100]);
  ask(1,"sync",[150,-100]);
  now+=2000;
  const both=ask(1,"sync");
  a.advance(both.tick,both.moves);
  assert.equal(a.units.length,2);
  assert.ok(a.units.every(u=>!u.bot&&u.members.length));
  ask(left,"leave");
  const remaining=1-left;
  now+=500;
  ask(remaining,"sync",[0,150]);
  now+=6000;
  const end=ask(remaining,"sync");
  a.advance(end.tick,end.moves);
  b.advance(end.tick,end.moves);
  assert.deepEqual(a.units,b.units);
  assert.equal(a.units[left].members.length,0);
  assert.equal(a.units[remaining].z,150);
  assert.equal(a.units.filter(u=>u.bot).length,0);
});
test("a solo Campaign queue has no extra hordes",()=>{
  const g=campaignMatch([1],5,{squareCount:2});
  g.advance(400,[]);
  assert.equal(g.units.length,1);
  assert.equal(g.items.length,2);
});
