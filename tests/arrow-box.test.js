import test from "node:test";
import assert from "node:assert/strict";
import {soldierLogic} from "../soldier-logic.js";
import {campaignMatch} from "../campaign-match.js";

for(const faction of ["player","enemy"])test(faction+" arrows use box bounds, refresh feedback and credit one opener",()=>{
  const data={interactable:true,alive:true,hp:20,obstacle:{halfX:.5,halfZ:1}};
  const box={userData:data,position:{x:2,z:5}};
  const shooter={userData:{faction}};
  const hits=[],drops=[];
  const ctx={totalTime:1,placedModels:[box],showActorHealth:(target,previous)=>hits.push([previous,target.userData.hp]),
    spawnBoxHitDebris(){},savePlacedModels(){},destroyLootBox(target,actor){target.userData.alive=false;drops.push(actor)}};
  const {hitLootWithArrow}=soldierLogic(ctx);
  const shoot=x=>hitLootWithArrow({to:{x,z:6},damage:8},shooter);
  assert.equal(shoot(2.51),false);
  assert.equal(shoot(2.5),true);
  assert.equal(data.boxDamageAt,1);
  ctx.totalTime=1.2;
  shoot(2);
  assert.equal(data.boxDamageAt,1.2);
  shoot(2);
  assert.equal(shoot(2),false);
  assert.deepEqual(hits,[[20,12],[12,4],[4,0]]);
  assert.deepEqual(drops,[shooter]);
});

for(const kind of ["box","tall","crate"])test(kind+" receives damage only on impact and breaks once",()=>{
  const game=campaignMatch([1,1],123,{chSoldierCount:2,arrowDamage:12,arrowSpread:0,arrowStagger:0,arrowSpeed:30});
  const b={id:8765,kind,box:true,x:30,z:100,hp:30,alive:true};
  game.items=[b];
  const commands=[[1,0,30,100,2,0],[35,0,30,100,2,0]];
  game.advance(1,commands);
  assert.equal(b.hp,30);
  game.advance(32,commands);
  assert.equal(b.hp,6);
  assert.ok(b.hit>1);
  assert.equal(game.embeddedArrows.length,0);
  for(let t=33;t<=70&&b.alive;t++)game.advance(t,commands);
  assert.equal(b.alive,false);
  assert.equal(b.hp,0);
  assert.equal(game.bursts.filter(e=>e.kind==="box").length,1);
});
