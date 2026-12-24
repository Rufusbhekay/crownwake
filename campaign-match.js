import {bombDefaults} from "./bomb-blueprint.js?v=a7a7daaaa06f";
import {coinDefaults} from "./coin-blueprint.js?v=b0bf43dcd8ca";
import {behaviourDefaults} from "./soldier-logic.js?v=3a6ea7789df1";
import {setupField} from "./match-field.js?v=beadc900dfde";
import {heroDefaults,heroValues} from "./horde-roster.js?v=edb10dfbb523";

// The server sequences commands. Each browser advances the same fixed-step field.
export function campaignMatch(players,seed,settings={}){
  const roster={...behaviourDefaults,...heroDefaults,...coinDefaults,...bombDefaults,
    healAmount:76,shieldAmount:100,pickupRadius:1.5,energyRadius:1.5,invincibleRadius:1.5,
    energyDuration:25,invincibleDuration:20,energyBoost:1.7,invincibleSpeed:1.5,lootChargeSpeed:20,
    chHealth:64,chDamage:11,chSoldierCount:9,chSeekSpeed:1.7,chAttackRate:1,...settings};
  const units=players.map((id,i)=>{
    const stats=heroValues(roster,id);
    const x=i?120:-120,z=0,count=Math.max(1,stats.chSoldierCount);
    return {id,i,stats,x,z,home:{x,z},bot:false,max:stats.chHealth*count,count,
      speed:2.65*stats.chSeekSpeed,damage:stats.chDamage,rate:Math.round(10/stats.chAttackRate),
      color:stats.chHorde1Color,respawn:0,kills:0};
  });
  const game={units,campaign:roster,tick:0,radius:Infinity,drops:[],limit:(settings.roundSeconds||300)*10};
  const step=setupField(game,false,seed);
  let cursor=0;
  game.advance=(until,commands)=>{
    while(game.tick<Math.min(game.limit,until)){
      const first=cursor;
      game.tick++;
      while(commands[cursor]?.[0]<=game.tick)cursor++;
      step(commands.slice(first,cursor));
      for(const u of units)if(!u.hp&&!u.left&&!u.respawn)u.respawn=game.tick+30;
    }
  };
  return game;
}
