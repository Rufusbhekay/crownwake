import {setupField} from "./match-field.js?v=bbfd6f9e5dca";
import {heroDefaults,heroValues} from "./horde-roster.js?v=8c6aa88db922";

// Replay the same ordered commands on every device at ten fixed steps/second.
// Positions are in tenths of a tile. No wall clock or random calls in the sim.
const starts=[[0,125],[0,-125],[119,39],[-119,-39],[74,-101],[-74,101],[-119,39],[119,-39],[-74,-101],[74,101]];
const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const nearest=(a,list)=>list.reduce((best,b)=>!best||distance(a,b)<distance(a,best)?b:best,null);
export function createArena(mode,players,seed=0){
  const gems=mode==="gem",cap=gems?6:10;
  const units=Array.from({length:cap},(_,i)=>{
    const id=players[i]??players[i%players.length];
    const stats=id===1?{chSeekSpeed:1.7,chHealth:64,chDamage:11,chAttackRate:1,chSoldierCount:9}:heroValues(heroDefaults,id);
    const [x,z]=starts[i].map(n=>gems?n:n*3);
    const max=Math.round(stats.chHealth*stats.chSoldierCount);
    return {id,i,x,z,home:{x,z},bot:i>=players.length,hp:max,max,count:stats.chSoldierCount,
      speed:2+stats.chSeekSpeed,damage:stats.chDamage,rate:Math.round(10/stats.chAttackRate),
      gems:0,hold:0,next:0,respawn:0};
  });
  const game={units,tick:0,limit:gems?1800:3000,radius:gems?150:450,drops:[],winner:null};
  const drop=(x,z)=>game.drops.push({x,z});
  const sites=[[0,0],[-53,33],[50,-38],[47,43],[-42,-56],[0,63],[-64,-8],[63,2],[0,-66]];
  if(gems)for(const [x,z] of sites.slice(0,5))drop(x,z);
  const fieldStep=setupField(game,gems,seed);
  function step(moves){
    if(game.winner!==null)return;
    const t=++game.tick;
    if(gems&&t%16===0&&game.drops.length<24)drop(...sites[(4+t/16)%sites.length]);
    if(!gems)game.radius=Math.max(0,450-Math.max(0,t-200)*.18);
    fieldStep(moves);
    for(const u of units){
      if(!u.hp&&gems&&!u.respawn){
        for(let i=0;i<u.gems;i++)drop(u.x+i%5-2,u.z+Math.floor(i/5));
        u.gems=u.hold=0;u.respawn=t+30;
      }
    }
    const alive=units.filter(u=>u.hp);
    if(gems){
      game.drops=game.drops.filter(g=>{
        const collector=nearest(g,alive);
        if(!collector||distance(collector,g)>19**2)return true;
        collector.gems++;return false;
      });
      for(const u of alive)if(u.gems>=10&&++u.hold>=150)game.winner=u.i;
    }else if(alive.length<=1)game.winner=alive[0]?.i??-1;
    if(gems&&t>=game.limit&&game.winner===null){
      const score=u=>gems?u.gems:u.hp/u.max;
      const best=Math.max(...units.map(score));
      const top=units.filter(u=>score(u)===best);
      game.winner=top.length===1?top[0].i:-1;
    }
  }
  let cursor=0;
  game.advance=(until,commands)=>{
    while(game.tick<until&&game.winner===null){
      const first=cursor;
      while(commands[cursor]?.[0]<=game.tick+1)cursor++;
      step(commands.slice(first,cursor));
    }
  };
  return game;
}
