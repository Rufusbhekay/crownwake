import {heroDefaults,heroValues} from "./horde-roster.js?v=8c6aa88db922";

// Replay the same ordered commands on every device at ten fixed steps/second.
// Positions are in tenths of a tile. No wall clock or random calls in the sim.
const starts=[[0,125],[0,-125],[119,39],[-119,-39],[74,-101],[-74,101],[-119,39],[119,-39],[-74,-101],[74,101]];
const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const nearest=(a,list)=>list.reduce((best,b)=>!best||distance(a,b)<distance(a,best)?b:best,null);
export function createArena(mode,players){
  const gems=mode==="gem",cap=gems?6:10;
  const units=Array.from({length:cap},(_,i)=>{
    const id=players[i]??players[i%players.length];
    const stats=id===1?{chSeekSpeed:1.7,chHealth:64,chDamage:11,chAttackRate:1,chSoldierCount:9}:heroValues(heroDefaults,id);
    const [x,z]=starts[i];
    const max=Math.round(stats.chHealth*stats.chSoldierCount);
    return {id,i,x,z,home:{x,z},bot:i>=players.length,hp:max,max,count:stats.chSoldierCount,
      speed:2+stats.chSeekSpeed,damage:stats.chDamage,rate:Math.round(10/stats.chAttackRate),
      gems:0,hold:0,next:0,respawn:0};
  });
  const game={units,tick:0,limit:gems?1800:3000,radius:150,drops:[],winner:null};
  const drop=(x,z)=>game.drops.push({x,z});
  const sites=[[0,0],[-53,33],[50,-38],[47,43],[-42,-56],[0,63],[-64,-8],[63,2],[0,-66]];
  if(gems)for(const [x,z] of sites.slice(0,5))drop(x,z);
  function step(moves){
    if(game.winner!==null)return;
    const t=++game.tick;
    for(const [,i,x,z] of moves){
      const u=units[i];
      if(x==null)u.bot=true;
      else if(!u.bot&&u.hp)u.goal={x,z};
    }
    if(gems&&t%16===0&&game.drops.length<24)drop(...sites[(4+t/16)%sites.length]);
    if(!gems)game.radius=Math.max(5,150-Math.floor(t/19));
    const damage=units.map(()=>0);
    for(const u of units){
      if(!u.hp){
        if(u.respawn===t)Object.assign(u,u.home,{hp:u.max,goal:null});
        continue;
      }
      const enemy=nearest(u,units.filter(v=>v!==u&&v.hp));
      if(u.bot){
        const prize=nearest(u,game.drops);
        if(gems)u.goal=u.gems>=10?u.home:units.find(v=>v.gems>=10&&v.hp)??prize??{x:Math.round(u.home.x*.44),z:Math.round(u.home.z*.44)};
        else u.goal=Math.hypot(u.x,u.z)>game.radius-10?{x:0,z:0}:enemy;
      }
      if(u.goal){
        const {x,z}=u.goal,dx=x-u.x,dz=z-u.z;
        const f=Math.min(1,u.speed/Math.max(1,Math.sqrt(dx*dx+dz*dz)));
        u.x=Math.round(u.x+dx*f);u.z=Math.round(u.z+dz*f);
      }
      // Keep competing hordes distinct while still allowing melee contact.
      for(const other of units){
        if(!other.hp||other.i===u.i)continue;
        const d=Math.sqrt(distance(u,other));
        if(d>=28)continue;
        const push=(28-d)*.5;
        u.x+=Math.round(push*(d?(u.x-other.x)/d:u.i<other.i?-1:1));
        u.z+=Math.round(push*(d?(u.z-other.z)/d:0));
      }
      const radius=Math.sqrt(u.x*u.x+u.z*u.z);
      if(radius>150){
        u.x=Math.round(u.x*150/radius);u.z=Math.round(u.z*150/radius);
      }
      if(!gems&&u.x*u.x+u.z*u.z>game.radius**2)damage[u.i]+=Math.ceil(u.max/55);
      if(enemy&&distance(u,enemy)<34**2&&t>=u.next){
        damage[enemy.i]+=u.damage*Math.max(3,Math.ceil(u.count*u.hp/u.max));
        u.next=t+u.rate;
      }
    }
    for(const u of units){
      if(!u.hp)continue;
      u.hp=Math.max(0,u.hp-damage[u.i]);
      if(!u.hp&&gems){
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
    if(t>=game.limit&&game.winner===null){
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
