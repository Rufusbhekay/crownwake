import test from "node:test";
import assert from "node:assert/strict";
import {campaignMatch} from "../campaign-match.js";
import {COIN_CRATE_KEY,spawnCategory} from "../pickup-blueprints.js";

for(const extra of [{},{coinCrateMultiplier:8,coinCrateDrops:3,coinCrateSize:150,coinCrateSpread:75}])test("coin crate pays until broken "+JSON.stringify(extra),()=>{
  const game=campaignMatch([1],5,{refillCount:0,lootBoxHealth:25,coinValue:3,...extra},0,[],[{key:COIN_CRATE_KEY,x:-6,z:0}]);
  const crate=game.items[0],moves=[[2,0,crate.x,crate.z]];
  const hp=25*(extra.coinCrateMultiplier??12);
  assert.equal(crate.hp,hp);
  assert.equal(spawnCategory({placedModelKey:COIN_CRATE_KEY,alive:true,interactable:true}),null);
  const drops=new Set();
  let hits=0;
  for(let t=1;t<=300&&crate.alive;t++){
    const before=crate.hp;
    game.advance(t,moves);
    for(const c of game.coins){assert.equal(c.value,3);drops.add(c.id)}
    if(crate.hp<before)hits++;
  }
  assert.ok(hits>1);
  assert.equal(crate.alive,false);
  assert.equal(drops.size,Math.ceil(hp/game.units[0].damage)*(extra.coinCrateDrops??1));
  game.advance(350,moves);
  assert.equal(game.items.length,0);
});
