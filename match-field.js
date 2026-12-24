import {DUEL_PHASE,advanceDuelState} from "./sim-runtime-20260724g.js?v=464e77181478";
import {advanceLootSlam,applyBoxDamage,boxApproach,rollLootOutcome} from "./loot-interaction.js?v=d4632ff82932";
import {collectHealth,collectShield,absorbShieldDamage,applySpeedPickup} from "./pickup-blueprints.js?v=f405a2a2e313";
import {triggerBomb,BOMB_KEY} from "./bomb-blueprint.js?v=a7a7daaaa06f";
import {coinDropValues,rollCoinDropCount,coinScatterScale} from "./coin-blueprint.js?v=b0bf43dcd8ca";

const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const nearest=(p,list)=>list.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);
const round=n=>Math.round(n*1000)/1000;
const world=p=>({x:p.x/10,z:p.z/10});
function move(p,q,speed,gems){
  const f=Math.min(1,speed/Math.max(.001,Math.sqrt(dist(p,q))));
  p.x=round(p.x+(q.x-p.x)*f);
  p.z=round(p.z+(q.z-p.z)*f);
  const r=Math.sqrt(p.x*p.x+p.z*p.z);
  if(!gems){p.x=Math.max(-450,Math.min(450,p.x));p.z=Math.max(-450,Math.min(450,p.z));return}
  if(r>150){p.x=round(p.x*150/r);p.z=round(p.z*150/r)}
}
const slots=Array.from({length:40},(_,j)=>({
  x:round(Math.sin(j*2.4)*Math.sqrt(j)*5),z:round(Math.cos(j*2.4)*Math.sqrt(j)*5)
}));
const footprint=b=>({minX:b.x/10-.8,maxX:b.x/10+.8,minZ:b.z/10-.8,maxZ:b.z/10+.8});
const blast={bombRadius:14,bombBlastRadius:38,bombDamage:29,bombPushback:45};
const grant={pickupRadius:13,healAmount:76,shieldAmount:100};

// Every peer runs the same fixed-step field. Keep render clocks and local editor values out.
export function setupField(game,gems,matchSeed){
  const {units}=game;
  const walk=(p,q,speed)=>move(p,q,speed,gems);
  let seed=units.reduce((n,u)=>(Math.imul(n,31)+u.id)>>>0,matchSeed^(gems?71:97)),serial=0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  game.items=[];game.coins=[];game.bursts=[];
  function spawn(kind,x,z,renew=false){
    const box=["box","crate","tall"].includes(kind);
    game.items.push({kind,x,z,box,renew,id:++serial,alive:true,hp:box?200:0,
      placedModelKey:kind==="bomb"?BOMB_KEY:null});
  }
  const sites=[
    ["box",0,84],["box",0,-84],["crate",80,25],["crate",-80,-25],
    ["tall",50,-70],["tall",-50,70],["box",79,-26],["box",-79,26],
    ["crate",-50,-70],["crate",50,70],["shield",-98,0],["shield",98,0],
    ["health",28,108],["health",-28,-108],["speed",-28,108],["speed",28,-108],
    ["invincible",34,0],["invincible",-34,0],["bomb",0,36],["bomb",0,-36]
  ];
  if(game.campaign){
    const cfg=game.campaign;
    for(const [kind,prefix] of Object.entries({box:"square",crate:"crate",tall:"tall",speed:"energy",health:"health",bomb:"bomb",shield:"shield",invincible:"invincible"})){
      for(let i=0;i<(cfg[prefix+"Count"]??0);i++){
        let x,z;
        for(let attempt=0;attempt<40;attempt++){
          x=Math.round(random()*780-390);z=Math.round(random()*780-390);
          if(units.every(u=>dist(u,{x,z})>120**2)&&game.items.every(b=>dist(b,{x,z})>55**2))break;
        }
        spawn(kind,x,z,true);
        const item=game.items.at(-1),delay=item.box?"loot":prefix;
        const min=cfg[delay+"DelayMin"]??5,max=cfg[delay+"DelayMax"]??10;
        item.alive=false;item.due=Math.round((min+random()*(max-min))*10);
      }
    }
  }else for(const [kind,x,z] of sites)spawn(kind,gems?x:x*3,gems?z:z*3,true);
  if(!gems&&!game.campaign){
    for(const u of units)spawn("box",Math.round(u.x*.85),Math.round(u.z*.85),true);
    for(const [kind,x,z] of sites)spawn(kind,x,z,true);
  }
  function add(u,count,at){
    for(let j=0;j<count&&u.members.length<40;j++){
      const offset=slots[j];
      const spread=!gems&&at===u?Math.min(4,62/(5*Math.sqrt(count))):1;
      u.members.push({id:++serial,x:round(at.x+offset.x*spread),z:round(at.z+offset.z*spread),alive:true,
        hp:u.life,maxHp:u.life,shield:0,next:game.tick+j%5,carried:0});
    }
    u.peak=Math.max(u.peak,u.members.length);
  }
  function reset(u){
    Object.assign(u,u.home,{members:[],target:null,peak:0,energyUntil:0,invincibleUntil:0,respawn:0});
    add(u,u.count,u);
    u.hp=u.max=u.life*u.count;
  }
  for(const u of units){u.life=u.max/u.count;u.earned=0;reset(u)}
  const burst=(p,kind)=>game.bursts.push({x:p.x,z:p.z,kind,t:game.tick});
  function remove(item){
    item.alive=false;
    item.due=game.tick+80+Math.floor(random()*50);
  }
  function breakBox(u,b){
    remove(b);burst(b,"box");
    const result=rollLootOutcome(random());
    if(result.pickup)spawn(result.pickup,b.x,b.z);
    else{
      const owner=result.faction==="player"?u:nearest(b,units.filter(v=>v!==u&&v.hp));
      if(owner)add(owner,result.count,b);
    }
    if(b.kind==="tall"&&result.pickup!=="health")spawn("health",b.x,b.z);
  }
  function choose(u,point){
    const item=nearest(point,game.items.filter(b=>b.alive));
    const rival=nearest(point,units.filter(v=>v!==u&&v.hp));
    if(item&&dist(item,point)<=15**2&&(!rival||dist(point,item)<=dist(point,rival)))return item;
    if(rival&&dist(rival,point)<=18**2)return rival;
    return point;
  }
  function botGoal(u,enemy){
    const safe=p=>gems||Math.max(Math.abs(p.x),Math.abs(p.z))<game.radius-5;
    const things=game.items.filter(b=>b.alive&&safe(b)&&b.kind!=="bomb");
    const weak=u.members.length<u.peak*.3||u.members.filter(s=>s.hp<s.maxHp*.3).length>u.members.length/2;
    u.flee=false;
    if(!safe(u))return {x:0,z:0};
    if(weak){
      const recovery=nearest(u,things.filter(b=>b.kind==="health"&&u.hp<u.max))||
        nearest(u,things.filter(b=>b.box||b.kind==="shield"));
      if(recovery){u.flee=true;return recovery}
    }
    if(gems&&u.gems>=10)return u.home;
    const pickup=nearest(u,things.filter(b=>!b.box&&(b.kind!=="health"||u.hp<u.max)));
    if(pickup&&dist(u,pickup)<45**2&&(!enemy||dist(u,pickup)<dist(u,enemy)))return pickup;
    if(enemy&&dist(u,enemy)<43**2)return enemy;
    if(gems){
      const leader=units.find(v=>v.gems>=10&&v.hp);
      if(leader)return leader;
    }
    if(u.target?.box&&u.target.alive&&safe(u.target))return u.target;
    return nearest(u,[...things.filter(b=>b.box),...game.drops])||enemy;
  }
  function spill(s,u){
    const values=coinDropValues(rollCoinDropCount(0,3,random),1,s.carried);
    for(const value of values){
      const a=random()*6.283185,r=coinScatterScale(12,values.length)*(.5+random());
      const coin={id:++serial,value,x:s.x,z:s.z,fromX:s.x,fromZ:s.z,team:u.i,t:game.tick};
      walk(coin,{x:s.x+Math.cos(a)*r,z:s.z+Math.sin(a)*r},100);
      game.coins.push(coin);
    }
  }
  function step(moves){
    const t=game.tick;
    game.bursts=game.bursts.filter(b=>t-b.t<7);
    game.items=game.items.filter(b=>b.alive||b.renew);
    for(const b of game.items)if(!b.alive&&t>=b.due&&!units.some(u=>u.hp&&dist(u,b)<38**2)){
      b.alive=true;b.id=++serial;if(b.box)b.hp=200;
    }
    for(const u of units)if(u.respawn===t)reset(u);
    for(const [,i,x,z] of moves){
      const u=units[i];
      if(x==null&&game.campaign){
        Object.assign(u,{left:true,hp:0,target:null,members:[],respawn:0});
      }else if(x==null)u.bot=true;
      else if(!u.bot&&u.hp)u.target=choose(u,{x,z});
    }
    const living=units.filter(u=>u.hp);
    const boxes=game.items.filter(b=>b.box&&b.alive);
    const impacts=[];
    for(const u of living){
      const rivals=living.filter(v=>v!==u);
      if(u.bot)u.target=botGoal(u,nearest(u,rivals));
      if(u.target?.alive===false||u.target?.members&&!u.target.hp)u.target=null;
      const goal=u.target;
      const boost=t<u.energyUntil?1.7:1;
      const speed=u.speed*Math.max(boost,t<u.invincibleUntil?1.5:1);
      if(goal){
        if(!goal.members||dist(u,goal)>26**2)walk(u,goal,speed);
        if(!goal.kind&&!goal.members&&dist(u,goal)<1){walk(u,goal,1);u.target=null}
      }
      if(goal?.kind&&!goal.box&&dist(u,goal)<1)u.target=null;
      const looting=goal?.box&&dist(u,goal)<26**2;
      const freeMove=u.target&&!goal.members&&!goal.box&&dist(u,goal)>14**2;
      const targets=rivals.filter(v=>dist(u,v)<100**2).flatMap(v=>v.members);
      const crew=looting?[...u.members].sort((a,b)=>
        Number(b.job===goal.id)-Number(a.job===goal.id)||dist(a,goal)-dist(b,goal)).slice(0,3):[];
      u.members.forEach((s,j)=>{
        const offset=slots[j];
        const startX=s.x,startZ=s.z;
        if(crew.includes(s)&&goal.alive){
          if(s.job!==goal.id){s.job=goal.id;s.slam={seed:s.id}}
          const hit=advanceLootSlam(s.slam,world(s),footprint(goal),{x:.22,z:.22},
            .1*boost,[],20);
          s.x=round(hit.x*10);s.z=round(hit.z*10);
          if(hit.hit){
            goal.hp=applyBoxDamage(goal.hp,u.damage);goal.hit=t;
            if(!goal.hp)breakBox(u,goal);
          }
        }else{
          s.job=null;
          const enemy=freeMove||u.flee?null:nearest(s,goal?.members??targets);
          if(enemy&&dist(s,enemy)<30**2&&dist(u,enemy)<48**2){
            if(game.campaign){
              const d=Math.sqrt(dist(s,enemy))/10;
              const state=advanceDuelState({phase:s.phase??DUEL_PHASE.APPROACH,timer:s.duelTimer??0,
                distance:Math.abs(d-1.05),strikeDistance:d,dt:.1*10/u.rate*boost});
              s.phase=state.phase;s.duelTimer=state.timer;
              const gap=state.phase===DUEL_PHASE.LUNGE?7.2:state.phase===DUEL_PHASE.RECOVER?13.7:10.5;
              if(d*10>gap+.2)walk(s,enemy,Math.min((state.phase===DUEL_PHASE.LUNGE?4.7:2.1)*boost,Math.max(0,d*10-gap)));
              else if(d*10<gap-.2)walk(s,{x:s.x+(s.x-enemy.x)*100,z:s.z+(s.z-enemy.z)*100},Math.min(2.75*boost,gap-d*10));
              s.dx=enemy.x-s.x;s.dz=enemy.z-s.z;
              if(state.strike){impacts.push([enemy,u.damage]);enemy.hitBy=u.i;enemy.hitAt=t;s.strike=t}
            }else{
              if(dist(s,enemy)>8**2)walk(s,enemy,Math.min(speed*1.2,Math.sqrt(dist(s,enemy))-6));
              if(dist(s,enemy)<=13**2&&t>=s.next){
                impacts.push([enemy,u.damage]);enemy.hitBy=u.i;enemy.hitAt=t;
                s.next=t+Math.max(2,Math.round(u.rate/boost));
                s.strike=t;s.dx=enemy.x-s.x;s.dz=enemy.z-s.z;
              }
            }
          }else{
            s.phase=DUEL_PHASE.APPROACH;s.duelTimer=0;
            const a=j*2.4+t*.025,r=21+j*.4;
            const dest=looting?{x:goal.x+Math.sin(a)*r,z:goal.z+Math.cos(a)*r}:
              {x:u.x+offset.x,z:u.z+offset.z};
            if(!gems&&!goal){
              if(!s.roam||t>=s.roam.until){
                const angle=random()*6.283185,radius=64*Math.sqrt(random());
                s.roam={x:round(u.x+radius*Math.cos(angle)),z:round(u.z+radius*Math.sin(angle)),until:t+30+Math.floor(random()*45)};
              }
              walk(s,s.roam,2);
            }else{
              s.roam=null;
              walk(s,dest,speed*1.25);
            }
          }
        }
        if(!s.job)for(let k=0;k<j;k++){
          const a=u.members[k],d=Math.sqrt(dist(s,a));
          if(d>=4.6)continue;
          s.x=round(s.x+(d?(s.x-a.x)/d:1)*(4.6-d));
          s.z=round(s.z+(d?(s.z-a.z)/d:0)*(4.6-d));
        }
        for(const b of boxes)if(b.alive&&Math.abs(s.x-b.x)<10.2&&Math.abs(s.z-b.z)<10.2){
          const p=boxApproach(world(s),footprint(b),.22).point;
          s.x=round(10*p.x);s.z=round(10*p.z);
          // Slide along the face when a move order crosses a crate head-on.
          if(!s.job&&goal&&dist(u,b)>12**2){
            if(Math.abs(startX-b.x)>=10.2&&Math.abs(s.x-b.x)<10.21)
              s.z=round(startZ+Math.sign(startZ-b.z||1)*speed);
            else if(Math.abs(startZ-b.z)>=10.2&&Math.abs(s.z-b.z)<10.21)
              s.x=round(startX+Math.sign(startX-b.x||1)*speed);
          }
        }
      });
    }
    // Campaign pickup functions use the same position/userData shape as scene actors.
    const actors=living.flatMap(u=>u.members.map(s=>({position:s,userData:{...s,horde:u}})));
    for(const b of game.items){
      if(!b.alive||b.box)continue;
      const model={position:b,userData:b};
      if(b.kind==="bomb"){
        if(triggerBomb(model,actors,blast,(_,actor,amount,push)=>{
          const s=actor.position;
          if(t<actor.userData.horde.invincibleUntil)return;
          impacts.push([s,amount]);
          walk(s,{x:s.x+(s.x-b.x)*100,z:s.z+(s.z-b.z)*100},push);
        })){remove(b);burst(b,"bomb")}
        continue;
      }
      if(b.kind==="health"||b.kind==="shield"){
        const collect=b.kind==="health"?collectHealth:collectShield;
        if(collect(model,actors,grant,a=>{a.position.flash=t;a.position.effect=b.kind}))remove(b);
      }else{
        const s=nearest(b,actors.map(a=>a.position));
        if(!s||dist(b,s)>grant.pickupRadius**2)continue;
        const a=actors.find(a=>a.position===s);
        if(b.kind==="speed")applySpeedPickup(a,null,t,250);
        else a.userData.horde.invincibleUntil=t+200;
        remove(b);
      }
    }
    for(const {position:s,userData:d} of actors){
      s.hp=d.hp;s.shield=d.shield;
      if(!gems&&Math.max(Math.abs(s.x),Math.abs(s.z))>=game.radius)impacts.push([s,Math.ceil(s.maxHp/55)]);
    }
    const damage=new Map();
    for(const [s,amount] of impacts)damage.set(s,(damage.get(s)||0)+amount);
    for(const u of living){
      u.members=u.members.filter(s=>{
        if(damage.has(s)&&(t>=u.invincibleUntil||game.radius===0)){
          const hit=absorbShieldDamage(s.shield,damage.get(s));
          s.shield=hit.shield;s.hp-=hit.healthDamage;s.hurt=t;
        }
        if(s.hp>0)return true;
        if(game.campaign&&s.hitAt===t)units[s.hitBy].kills++;
        spill(s,u);burst(s,"death");return false;
      });
      u.hp=u.members.reduce((sum,s)=>sum+s.hp,0);
      u.max=Math.max(1,u.peak*u.life);
      if(!u.hp||u.target?.alive===false)u.target=null;
    }
    for(const u of living)if(u.target?.members&&!u.target.hp)u.target=null;
    game.coins=game.coins.filter(c=>{
      const age=t-c.t;
      if(age<6)return true;
      if(age>=1800)return false;
      let best=null,owner,min=30**2;
      for(const u of living){
        if(u.i===c.team)continue;
        for(const s of u.members){
          const d=dist(s,c);
          if(d<min){min=d;best=s;owner=u}
        }
      }
      if(!best)return true;
      walk(c,best,10);
      if(dist(c,best)>5**2)return true;
      if(owner.bot)best.carried+=c.value;
      else owner.earned+=c.value;
      return false;
    });
  }
  return step;
}
