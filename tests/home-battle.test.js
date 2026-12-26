import test from "node:test";
import assert from "node:assert/strict";
import {homeMatch,advanceHome} from "../home-battle.js";

test("Home stages two small bot hordes, two boxes and a rotating pickup without modifying level settings",()=>{
  const settings=Object.freeze({squareCount:15,bombCount:12,chSoldierCount:30});
  for(const [roll,kind] of [[.1,"health"],[.4,"speed"],[.9,"invincible"]]){
    const g=homeMatch(settings,()=>roll);
    assert.equal(g.units.length,2);
    assert.ok(g.units.every(u=>u.bot&&u.members.length<=9&&u.volleys===1));
    assert.deepEqual(g.items.map(b=>b.kind),["box","box",kind]);
    assert.ok(g.items.every(b=>b.alive));
  }
});

test("Home bots fire, loot and admit one reinforcement without reviving eliminated hordes",()=>{
  const g=homeMatch({},()=>.4);
  let shot=false,looted=false;
  const boxes=g.items.filter(b=>b.box);
  for(let t=1;t<=270;t++){
    advanceHome(g,t);
    shot||=g.arrows.length>0;
    looted||=boxes.some(b=>!b.alive);
  }
  assert.ok(shot&&looted);
  assert.equal(g.reserve?.generation,1);
  assert.ok(g.units.every(u=>u.bot&&u.generation===1));
  assert.ok(g.units.slice(0,2).some(u=>!u.hp));
});
