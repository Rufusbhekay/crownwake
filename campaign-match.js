import {createGemControl,GEM_MODE} from "./gem-control.js?v=aa3603ddbaf6";
import {matchBounds} from "./map-window.js?v=5e53faee3176";
import {seedDagger,weaponSelectionDefaults} from "./weapon-profile.js?v=b90f027ab484";
import {arrowDefaults} from "./arrow-projectile.js?v=506bbadb0b68";
import {bombDefaults} from "./bomb-blueprint.js?v=0575f05c0a87";
import {coinDefaults} from "./coin-blueprint.js?v=5ec18207f318";
import {behaviourDefaults} from "./soldier-logic.js?v=b5ff0e745a2c";
import {setupField} from "./match-field.js?v=d76f33570fca";
import {heroDefaults,heroValues} from "./horde-roster.js?v=fd6753a0843f";

// The server sequences commands. Each browser advances the same fixed-step field.
export function campaignMatch(players,seed,settings={},ai=0,grates=[],placements=[],mode="campaign"){
  settings={...settings,...seedDagger(settings)};
  const roster={...weaponSelectionDefaults,...arrowDefaults,...behaviourDefaults,...heroDefaults,...coinDefaults,...bombDefaults,
    healAmount:76,shieldAmount:100,pickupRadius:1.5,energyRadius:1.5,invincibleRadius:1.5,
    energyDuration:25,invincibleDuration:20,energyBoost:1.7,invincibleSpeed:1.5,lootChargeSpeed:20,
    chHealth:64,chDamage:11,chSoldierCount:9,chSeekSpeed:1.7,chAttackRate:1,...settings};
  roster.enArrowDamage=settings.enArrowDamage??roster.arrowDamage;
  const bots=Array.from({length:ai},(_,i)=>1+((Math.imul(seed+i,2654435761)>>>0)%6));
  const seats=players.concat(bots);
  const bounds=matchBounds(settings.mapSize,settings.mapDepth);
  const radiusX=Math.round(340*bounds.maxX/45),radiusZ=Math.round(340*bounds.maxZ/45);
  const units=seats.map((id,i)=>{
    const stats=heroValues(roster,id);
    const angle=i*2*Math.PI/seats.length;
    const x=seats.length>2?Math.round(radiusX*Math.cos(angle)):i?120:-120,z=seats.length>2?Math.round(radiusZ*Math.sin(angle)):0,count=Math.max(1,stats.chSoldierCount);
    return {id,i,daggers:i>=players.length?roster.daggerEnStartingArrows:roster.daggerStartingArrows,volleys:i>=players.length?roster.enStartingArrows:roster.startingArrows,stats,x,z,home:{x,z},bot:i>=players.length,max:stats.chHealth*count,count,
      speed:2.65*stats.chSeekSpeed,damage:stats.chDamage,rate:Math.round(10/stats.chAttackRate),
      color:stats.chHorde1Color,respawn:0,kills:0};
  });
  const game={units,bounds,campaign:roster,tick:0,radius:Infinity,drops:[],limit:(settings.roundSeconds||300)*10};
  const step=setupField(game,false,seed,grates,placements);
  const gemStep=mode===GEM_MODE?createGemControl(game,seed,grates):null;
  let cursor=0;
  game.advance=(until,commands)=>{
    while(game.tick<Math.min(game.limit,until)&&(!game.gemControl||game.gemControl.winner===null)){
      const first=cursor;
      game.tick++;
      while(commands[cursor]?.[0]<=game.tick)cursor++;
      step(commands.slice(first,cursor));
      gemStep?.();

    }
  };
  return game;
}
