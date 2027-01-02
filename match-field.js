import {gemShaftNavigation,gemShaftBlocks} from "./navigation.js?v=d0c646026086";
import {nearestLandedGem} from "./gem-control.js?v=a84e25b95b6a";
import {stalledGoal} from "./enemy-objectives.js?v=cc747e1adf5f";
import {queueGratePickup,gratePoint,reachableGrates,onGrate} from "./grate-pickups.js?v=7f12c8c6b4d9";
import {landingDisk} from "./landing-prediction.js?v=1f603649b076";
import {multiplayerBounds} from "./map-window.js?v=5e53faee3176";
import {weaponSettings,weaponTargetAllowed,equippedWeapon,weaponStock} from "./weapon-profile.js?v=b90f027ab484";
import {observeMovement,leadVolley,spendArrows,planVolley,createVolleyQueue,createPerfectVolley} from "./arrow-volley.js?v=9d5b948e3e1b";
import {recordEnemyVolley,planEnemyVolley,embeddedSeconds} from "./arrow-projectile.js?v=506bbadb0b68";
import {coinLaunch,advanceCoin} from "./coin-motion.js?v=2a74919aabf2";
import {matchSoldiers} from "./match-soldiers.js?v=72aeeaf3822d";
import {advanceLootSlam,applyBoxDamage,boxApproach,rollLootOutcome} from "./loot-interaction.js?v=3c3c3815cb86";
import {COIN_CRATE_KEY,coinCrateHealth,collectHealth,collectShield,absorbShieldDamage,applySpeedPickup} from "./pickup-blueprints.js?v=757c5a9049fe";
import {triggerBomb,BOMB_KEY} from "./bomb-blueprint.js?v=67a30a02ab58";
import {coinDropValues,rollCoinDropCount,coinScatterScale} from "./coin-blueprint.js?v=5ec18207f318";

const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const nearest=(p,list)=>list.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);
const round=n=>Math.round(n*1000)/1000;
const world=p=>({x:p.x/10,z:p.z/10});
function move(p,q,speed,gems,limitX,limitZ){
  const f=Math.min(1,speed/Math.max(.001,Math.sqrt(dist(p,q))));
  p.x=round(p.x+(q.x-p.x)*f);
  p.z=round(p.z+(q.z-p.z)*f);
  const r=Math.sqrt(p.x*p.x+p.z*p.z);
  if(!gems){p.x=Math.max(-limitX,Math.min(limitX,p.x));p.z=Math.max(-limitZ,Math.min(limitZ,p.z));return}
  if(r>150){p.x=round(p.x*150/r);p.z=round(p.z*150/r)}
}
const slots=Array.from({length:40},(_,j)=>({
  x:round(Math.sin(j*2.4)*Math.sqrt(j)*5),z:round(Math.cos(j*2.4)*Math.sqrt(j)*5)
}));
const footprint=b=>({minX:b.x/10-.8,maxX:b.x/10+.8,minZ:b.z/10-.8,maxZ:b.z/10+.8});
const blast={bombRadius:14,bombBlastRadius:38,bombDamage:29,bombPushback:45};
const grant={pickupRadius:13,healAmount:76,shieldAmount:100};

// Every peer runs the same fixed-step field. Keep render clocks and local editor values out.
export function setupField(game,gems,matchSeed,grates=[],placements=[]){
  const {units}=game;
  const shaftObstacles=grates.map(g=>gemShaftNavigation({x:g.x,z:g.z},g.gemShaftHalf,g.c,g.s)).filter(Boolean);
  const shaftBlocked=(x,z)=>gemShaftBlocks({x:x/10,z:z/10},shaftObstacles);
  const cfg=game.campaign,weaponChoice=equippedWeapon(cfg),stockKey=weaponStock(weaponChoice),weaponCfg=cfg&&weaponSettings(cfg,weaponChoice);
  // Match the collision footprint and reserve extra room for enlarged box models.
  function grateMargin(kind){
    const type=kind==="tall"?"tall":kind==="bomb"?"bomb":"square";
    return .8*Math.max(1,...["X","Y","Z"].map(axis=>(cfg[type+"Size"+axis]??6)/6));
  }
  const boxHp=kind=>kind==='coinCrate'?coinCrateHealth(cfg.lootBoxHealth??200,cfg):(kind==="tall"?cfg?.tallHealth:null)??cfg?.lootBoxHealth??200;
  const bounds=game.bounds??multiplayerBounds;
  const limitX=bounds.maxX*10,limitZ=bounds.maxZ*10;
  const gratePickup=b=>["health","shield","speed","invincible"].includes(b.kind);
  const panels=reachableGrates(grates,{minX:bounds.minX+4,maxX:bounds.maxX-4,minZ:bounds.minZ+4,maxZ:bounds.maxZ-4});
  const spawnAxis=limit=>Math.round((random()*2-1)*(limit-60));
  const walk=(p,q,speed)=>move(p,q,speed,gems,limitX,limitZ);
  let seed=units.reduce((n,u)=>(Math.imul(n,31)+u.id)>>>0,matchSeed^(gems?71:97)),serial=0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  game.items=[];game.coins=[];game.bursts=[];game.arrows=[];game.embeddedArrows=[];
  function delayTicks(b){
    const key=b.box?"loot":b.kind==="refill"?"refill":b.kind==="speed"?"energy":b.kind==="bomb"?"bomb":"health";
    const min=cfg[key+"DelayMin"]??5,max=cfg[key+"DelayMax"]??10;
    return Math.round((min+random()*(max-min))*10);
  }
  function spawn(kind,x,z,renew=false){
    const box=["coinCrate","box","crate","tall"].includes(kind);
    game.items.push({kind,x,z,box,renew,collectAt:cfg&&!renew?game.tick/10+.4:0,id:++serial,alive:true,hp:box?boxHp(kind):0,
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
    const cfg=game.campaign,weaponChoice=equippedWeapon(cfg),stockKey=weaponStock(weaponChoice),weaponCfg=cfg&&weaponSettings(cfg,weaponChoice);
    for(const record of placements)if(record.key===COIN_CRATE_KEY&&record.hp!==0){
      spawn('coinCrate',record.x*10,record.z*10);
      const b=game.items.at(-1);
      if(record.maxHp>0&&record.hp>0)b.hp*=Math.min(1,record.hp/record.maxHp);
    }
    for(const [kind,prefix] of Object.entries({box:"square",crate:"crate",tall:"tall",speed:"energy",health:"health",bomb:"bomb",shield:"shield",invincible:"invincible",refill:"refill"})){
      for(let i=0;i<(cfg[prefix+"Count"]??0);i++){
        let x,z;
        for(let attempt=0;attempt<40;attempt++){
          x=spawnAxis(limitX);z=spawnAxis(limitZ);
          if(grates.length&&["box","crate","tall","bomb","refill"].includes(kind)&&onGrate(grates,world({x,z}),grateMargin(kind)))continue;
          if(units.every(u=>dist(u,{x,z})>120**2)&&game.items.every(b=>dist(b,{x,z})>55**2))break;
        }
        spawn(kind,x,z,true);
        const item=game.items.at(-1);
        item.alive=false;item.due=delayTicks(item);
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
    Object.assign(u,u.home,{generation:(u.generation??0)+1,members:[],target:null,peak:0,energyUntil:0,invincibleUntil:0,respawn:0});
    add(u,u.count,u);
    u.hp=u.max=u.life*u.count;
  }
  for(const u of units){u.life=u.max/u.count;u.earned=0;reset(u)}
  const burst=(p,kind)=>game.bursts.push({x:p.x,z:p.z,kind,t:game.tick});
  function remove(item){
    item.alive=false;
    item.due=game.tick+(cfg?delayTicks(item):80+Math.floor(random()*50));
  }
  function breakBox(u,b){
    remove(b);burst(b,"box");
    if(b.kind==="coinCrate")return;
    const enemyOpener=!!cfg&&u.bot;
    const result=rollLootOutcome(random(),enemyOpener);
    if(result.pickup)spawn(result.pickup,b.x,b.z);
    else if(enemyOpener&&result.faction==="enemy"){
      // Give ambushers their own simulation seat, never a human player's roster.
      const rival={i:units.length,id:u.id,bot:true,lootRival:u.i,nextDecision:game.tick+1,
        home:{x:b.x,z:b.z},count:result.count,stats:u.stats,life:u.life,speed:u.speed,
        damage:u.damage,rate:u.rate,color:u.color,kills:0,earned:0,volleys:0,daggers:cfg?.daggerEnStartingArrows??0};
      reset(rival);
      units.push(rival);
    }else{
      const owner=result.faction!=="enemy"?u:nearest(b,units.filter(v=>v!==u&&v.hp));
      if(owner)add(owner,result.count,b);
    }
    if(b.kind==="tall"&&(cfg||result.pickup!=="health"))spawn("health",b.x,b.z);
  }
  function choose(u,point){
    const item=nearest(point,game.items.filter(b=>b.alive));
    const opponents=units.filter(v=>v!==u&&v.hp);
    if(cfg){
      const candidates=opponents.map(v=>({unit:v,soldier:nearest(point,v.members)})).filter(v=>v.soldier);
      const closest=nearest(point,candidates.map(v=>v.soldier));
      if(closest&&dist(point,closest)<=12**2&&(!item||dist(point,closest)<dist(point,item)))
        return candidates.find(v=>v.soldier===closest).unit;
    }
    const rival=nearest(point,opponents);
    if(item&&dist(item,point)<=15**2&&(!rival||dist(point,item)<=dist(point,rival)))return item;
    if(rival&&dist(rival,point)<=18**2)return rival;
    return point;
  }
  const detectedGem=u=>game.gemControl&&game.gemControl.leader!==u.i?
    nearestLandedGem(game.drops,game.tick,cfg??{},u,(cfg?.detection??12)*10,g=>!(u.retryItems?.get(g)>game.tick)):null;
  function botGoal(u,enemy,gem=detectedGem(u)){
    if(units[u.lootRival]?.hp)return units[u.lootRival];
    const safe=p=>gems||Math.max(Math.abs(p.x),Math.abs(p.z))<game.radius-5;
    const available=b=>!(u.retryItems?.get(b)>game.tick)&&(!cfg||
      (b.kind!=="shield"||u.members.some(s=>s.shield<s.maxHp))&&
      (b.kind!=="health"||u.members.some(s=>s.hp<s.maxHp)));
    const things=game.items.filter(b=>available(b)&&b.alive&&safe(b)&&b.kind!=="refill"&&b.kind!=="bomb");
    const weak=u.members.length<u.peak*.3||u.members.filter(s=>s.hp<s.maxHp*.3).length>u.members.length/2;
    u.flee=false;
    if(!safe(u))return {x:0,z:0};
    if(weak){
      const recovery=nearest(u,things.filter(b=>b.kind==="health"&&u.hp<u.max))||
        nearest(u,things.filter(b=>b.box||b.kind==="shield"));
      if(recovery){u.flee=true;return recovery}
    }
    if(game.gemControl){
      const leader=units[game.gemControl.leader];
      if(leader===u)return u.home;
      if(gem)return gem;
      if(leader?.hp)return leader;
      const jewel=nearestLandedGem(game.drops,game.tick,cfg??{},u,Infinity,available);
      if(jewel)return jewel;
    }
    const drops=game.gemControl?[]:game.drops;
    if(gems&&u.gems>=10)return u.home;
    const pickup=nearest(u,things.filter(b=>!b.box&&(b.kind!=="health"||u.hp<u.max)));
    if(pickup&&dist(u,pickup)<45**2&&(!enemy||dist(u,pickup)<dist(u,enemy)))return pickup;
    if(enemy&&dist(u,enemy)<43**2)return enemy;
    if(gems){
      const leader=units.find(v=>v.gems>=10&&v.hp);
      if(leader)return leader;
    }
    if(u.target?.box&&u.target.alive&&available(u.target)&&safe(u.target))return u.target;
    if(cfg&&weaponCfg.enStartingArrows>0&&u[stockKey]===0){
      const range2=((cfg.detection??12)*10)**2;
      const nearby=b=>dist(u,b)<=range2;
      if(pickup&&nearby(pickup))return pickup;
      if(enemy&&nearby(enemy))return enemy;
      const priority=nearest(u,[...things.filter(b=>b.box),...drops,...game.coins].filter(b=>available(b)&&nearby(b)));
      if(priority)return priority;
      const refill=nearest(u,game.items.filter(b=>b.kind==="refill"&&b.alive&&available(b)&&safe(b)&&nearby(b)));
      if(refill)return refill;
    }
    return nearest(u,[...things.filter(b=>b.box),...drops])||enemy;
  }
  function spill(s,u,crate=false){
    const values=coinDropValues(crate?(cfg.coinCrateDrops??1):rollCoinDropCount(cfg?.coinDropMin??0,cfg?.coinDropMax??3,random),cfg?.coinValue??1,s.carried);
    for(const value of values){
      if(cfg){
        const angle=random()*Math.PI*2,scatter=coinScatterScale(cfg.coinDropSpacing,values.length)*(crate?(cfg.coinCrateSpread??100)/100:1);
        const distance=Math.sqrt(random())*7*scatter;
        game.coins.push({id:++serial,value,x:s.x+Math.cos(angle)*distance,z:s.z+Math.sin(angle)*distance,y:crate?1.4*(cfg.squareSizeY??6)/6*(cfg.cartonHeight??100)/100:0,
          team:u.i,t:game.tick,flight:coinLaunch(cfg,angle,scatter,random)});
        continue;
      }
      const a=random()*6.283185,r=coinScatterScale((cfg?.coinDropSpacing??1.2)*10,values.length)*(.5+random());
      const coin={id:++serial,value,x:s.x,z:s.z,fromX:s.x,fromZ:s.z,team:u.i,t:game.tick};
      walk(coin,{x:s.x+Math.cos(a)*r,z:s.z+Math.sin(a)*r},100);
      game.coins.push(coin);
    }
  }
  const campaignStep=cfg?matchSoldiers(game,random,breakBox,remove,burst,(b,u)=>spill(b,u,true),shaftObstacles):null;
  const volleyQueue=createVolleyQueue(),perfectArrowWaves=new WeakMap();
  game.collectPendingPredictions=volleyQueue.collectPending;
  function step(moves){
    const t=game.tick;
    game.bursts=game.bursts.filter(b=>t-b.t<7);
    game.items=game.items.filter(b=>b.alive||b.renew);
    const waiting=[],ready=[];
    for(const b of game.items)if(!b.alive&&(b.waitSince!=null||t>=b.due)){
      if(panels.length&&gratePickup(b))queueGratePickup(waiting,b,b.waitSince??b.due);
      else ready.push(b);
    }
    for(const {slot} of waiting)if(t>=slot.due)ready.push(slot);
    for(const b of ready){
      const pickup=panels.length>0&&gratePickup(b);
      const margin=pickup||!cfg||!grates.length?0:grateMargin(b.kind);
      // Recheck at activation too. Never accept a blocked last attempt.
      if(cfg&&grates.length&&b.renew&&(pickup||onGrate(grates,world(b),margin))){
        // The simulation uses tenths of a world unit. Reroll on each renewal.
        const clear=p=>Math.abs(p.x)<=limitX-40&&Math.abs(p.z)<=limitZ-40&&
          !units.some(u=>u.members.some(s=>s.alive&&dist(s,p)<40**2))&&
          !game.items.some(o=>o!==b&&o.alive&&dist(o,p)<(o.kind==="bomb"?Math.max(55,(cfg.bombRadius+1)*10):o.box?55:20)**2);
        const sim=p=>({x:round(p.x*10),z:round(p.z*10)});
        const target=pickup&&gratePoint(panels,random,p=>clear(sim(p)),
          game.items.filter(o=>o.alive&&gratePickup(o)).map(world));
        let point=target?sim(target):null;
        for(let n=0;!pickup&&!point&&n<40;n++){
          const p={x:spawnAxis(limitX),z:spawnAxis(limitZ)};
          if(!onGrate(grates,world(p),margin)&&clear(p))point=p;
        }
        if(!point){if(pickup)b.waitSince??=b.due;b.due=t+10;continue}
        delete b.waitSince;
        Object.assign(b,point);
      }else if(units.some(u=>u.hp&&dist(u,b)<38**2))continue;
      b.alive=true;b.id=++serial;if(b.box){b.hp=boxHp(b.kind);b.clicked=b.hit=b.attacker=undefined}
    }
    if(gems&&!cfg)for(const u of units)if(u.respawn===t)reset(u);
    volleyQueue.advance(.1);
    const botShots=new Map();
    if(campaignStep)for(const u of units)if(!u.bot&&u.hp)for(const s of u.members)observeMovement(s,world(s),t/10);
    if(campaignStep&&t%2===0)for(const u of units){
      if(!u.bot||!u.hp||!u[stockKey])continue;
      const busy=u.members.some(s=>s.locked!=null&&units.some(v=>v!==u&&v.members.some(q=>q.id===s.locked&&dist(s,q)<400)));
      const origin={x:u.x/10,z:u.z/10};
      const foes=busy?[]:units.filter(v=>v!==u&&v.hp&&t>=v.invincibleUntil)
        .flatMap(v=>v.members.map(s=>({unit:s,enemyHorde:v.bot,group:v.i,x:s.x/10,z:s.z/10})));
      const d=weaponCfg,close=weaponChoice==="dagger"&&u.daggers&&t/10>=(u.nextDagger??0)?foes.filter(f=>weaponTargetAllowed(origin,f,d,1.8)).sort((a,b)=>dist(a,origin)-dist(b,origin))[0]:null;
      if(close){const shot=[t,u.i,Math.round(close.x*10),Math.round(close.z*10),2,1];botShots.set(shot,close);moves.push(shot);continue}
      if(weaponChoice==="dagger")continue;
      const currentAim=planEnemyVolley(u,t/10,origin,foes,cfg.detection??12,1.8,cfg.arrowNoFireSize,cfg.enArrowRangeBonus);
      const aim=leadVolley(currentAim,foes,origin,cfg,1.8,cfg.detection??12,bounds,.45);
      if(aim){
        const shot=[t,u.i,Math.round(aim.x*10),Math.round(aim.z*10),2];
        botShots.set(shot,aim);moves.push(shot);
      }
    }
    const cancelled=new Set();
    for(const command of moves){
      const [,i,x,z,kind,targetId]=command;
      const u=units[i];
      if(!u)continue;
      // 1 legacy targeted volley, 2 ground volley, 3 melee, 4 explicit move.
      if(game.campaign&&kind===3){
        const enemy=units[targetId];
        if(!u.bot&&u.hp&&enemy?.hp&&enemy!==u)u.target=enemy;
        continue;
      }
      if(game.campaign&&kind===4){
        if(shaftBlocked(x,z)){cancelled.add(command);continue}
        if(!u.bot&&u.hp)u.target={x,z};
        continue;
      }
      if((kind===1||kind===2)&&game.campaign){
        const weapon=kind===2&&targetId===1?"dagger":"arrow";
        if(weapon!==weaponChoice)continue;
        const b=weaponCfg,stock=stockKey;
        const target=kind===2?null:units[targetId];
        if((!u.bot||botShots.has(command))&&u.hp&&u[stock]>0&&u.members.length&&(kind===2||target&&target!==u&&target.hp)){
          const original=u.members.slice();
          const aims=(kind===2?[{x,z}]:target.members).map(s=>({...world(s),y:.45}));
          const prediction=Object.assign(landingDisk(aims,b.arrowSpread),{weapon});
          const fired=volleyQueue.fire(b,u.bot,damage=>{
            if(!u.hp||u.left)return false;
            const shooters=original.filter(s=>s.hp>0&&u.members.includes(s));
            const origins=shooters.map(s=>({...world(s),y:.7}));
            const volley=planVolley(origins,aims,b,random,1.8,!!u.bot);
            u[stock]=spendArrows(volley,u[stock]);
            const reward=!u.bot&&volley.length?{
              owner:u,generation:u.generation,weapon,
              tracker:createPerfectVolley(volley.length,units.filter(v=>v!==u&&v.hp).map(v=>v.members.filter(s=>s.hp>0)))
            }:null;
            for(const {shot,index} of volley){
              if(reward)perfectArrowWaves.set(shot,reward);
              game.arrows.push(Object.assign(shot,{damage,prediction,id:++serial,born:game.tick,shooterId:shooters[index].id,attacker:i,target:kind===2?null:targetId}));
            }
            return volley.length>0;
          },prediction);
          if(!fired){cancelled.add(command);continue}
          if(u.bot){if(weapon==="dagger")u.nextDagger=t/10+3.5;else recordEnemyVolley(u,botShots.get(command),t/10)}
          if(!u.bot)u.target=null;

        }
        continue;
      }
      if(x==null&&game.campaign){
        Object.assign(u,{left:true,hp:0,target:null,members:[],respawn:0});
      }else if(x==null)u.bot=true;
      else if(!u.bot&&u.hp){if(shaftBlocked(x,z)){cancelled.add(command);continue}u.target=choose(u,{x,z});if(u.target?.box)u.target.clicked=t}
    }
    const living=units.filter(u=>u.hp);
    const boxes=game.items.filter(b=>b.box&&b.alive);
    const impacts=[];
    const landed=a=>(t-a.born)/10-a.delay>=a.duration;
    if(campaignStep){
      for(const u of living)if(u.bot){
        const gem=detectedGem(u);
        const redirect=gem&&gem!==u.target&&!u.flee&&!units[u.lootRival]?.hp;
        if(t!==1&&t<u.nextDecision&&!redirect&&!(u.target?.kind==="gem"&&!u.target.alive))continue;
        u.nextDecision=t+12+u.i;
        let goal=botGoal(u,nearest(u,living.filter(v=>v!==u)),gem);
        const item=goal&&!goal.members&&!u.members.some(s=>s.locked)?goal:null;
        const distance=item?Math.sqrt(Math.min(...u.members.map(s=>dist(s,item))))/10:0;
        if(stalledGoal(u,item,distance,t/10)){
          (u.retryItems??=new WeakMap()).set(item,t+100);
          goal=botGoal(u,nearest(u,living.filter(v=>v!==u)));
        }
        if(goal&&(goal!==u.target||goal.members)){
          u.target=goal;
          moves.push([t,u.i,goal.x,goal.z]);
        }
      }
      const landing=game.arrows.length?game.arrows.filter(landed):null;
      campaignStep.advance(living,boxes,moves.filter(m=>m[4]!==1&&!cancelled.has(m)&&!botShots.has(m)),landing);
    }
    else for(const u of living){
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
              if(dist(s,enemy)>8**2)walk(s,enemy,Math.min(speed*1.2,Math.sqrt(dist(s,enemy))-6));
              if(dist(s,enemy)<=13**2&&t>=s.next){
                impacts.push([enemy,u.damage]);enemy.hitBy=u.i;enemy.hitAt=t;
                s.next=t+Math.max(2,Math.round(u.rate/boost));
                s.strike=t;s.dx=enemy.x-s.x;s.dz=enemy.z-s.z;
              }
          }else{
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
    if(!campaignStep){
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
          },.1)){remove(b);burst(b,"bomb")}
          continue;
        }
        if(b.kind==="health"||b.kind==="shield"){
          const collect=b.kind==="health"?collectHealth:collectShield;
          if(collect(model,actors,grant,a=>{a.position.flash=t;a.position.effect=b.kind}))remove(b);
        }else{
          const s=nearest(b,actors.filter(a=>a.userData.alive).map(a=>a.position));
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
    }
    while(game.embeddedArrows[0]?.expires<=t)game.embeddedArrows.shift();
    game.arrows=game.arrows.filter(a=>{
      if(a.hitBomb||a.hitBox)return false;
      if(!landed(a))return true;
      const candidates=a.target===null?living.filter(u=>u.i!==a.attacker).flatMap(u=>u.members):units[a.target]?.members??[];
      const victim=nearest({x:a.to.x*10,z:a.to.z*10},candidates.filter(s=>s.hp>0));
      if(victim&&dist(victim,{x:a.to.x*10,z:a.to.z*10})<225){impacts.push([victim,a.damage,perfectArrowWaves.get(a)]);victim.hitBy=a.attacker;victim.hitAt=t}
      else {
        game.embeddedArrows.push({...a,expires:t+embeddedSeconds*10});
      }
      return false;
    });
    const damage=new Map(),contributors=new Map();
    for(const [s,amount,reward] of impacts){
      damage.set(s,(damage.get(s)||0)+amount);
      if(!contributors.has(s))contributors.set(s,reward??null);
      else if(contributors.get(s)!==reward)contributors.set(s,null);
    }
    for(const u of living){
      const killed=[];
      u.members=u.members.filter(s=>{
        const aliveBefore=s.hp>0;
        if(damage.has(s)&&(t>=u.invincibleUntil||game.radius===0)){
          const hit=absorbShieldDamage(s.shield,damage.get(s));
          s.shield=hit.shield;s.hp-=hit.healthDamage;s.hurt=t;
        }
        if(s.hp>0)return true;
        if(aliveBefore&&contributors.get(s))killed.push([s,contributors.get(s)]);
        if(game.campaign&&s.hitAt===t)units[s.hitBy].kills++;
        spill(s,u);burst(s,"death");return false;
      });
      u.hp=u.members.reduce((sum,s)=>sum+s.hp,0);
      for(const [member,reward] of killed){
        const amount=reward.tracker.recordKill(member,!u.members.length);
        const owner=reward.owner;
        if(amount&&owner.generation===reward.generation&&!owner.left&&owner.hp){
          const stock=reward.weapon==="dagger"?"daggers":"volleys",refund=reward.weapon==="dagger"?"daggerRefundTotal":"perfectRefundTotal";
          const before=owner[stock];
          owner[stock]=Math.max(before,Math.min(weaponSettings(cfg,reward.weapon).startingArrows,before+amount));
          owner[refund]=(owner[refund]??0)+owner[stock]-before;
        }
      }
      u.max=Math.max(1,u.peak*u.life);
      if(!u.hp||u.target?.alive===false)u.target=null;
    }
    for(const u of living)if(u.target?.members&&!u.target.hp)u.target=null;
    game.coins=game.coins.filter(c=>{
      const age=t-c.t;
      if(!cfg&&age<6)return true;
      if(age>=(cfg?.coinLifetime??180)*10)return false;
      if(c.flight){
        const p={x:c.x/10,y:c.y,z:c.z/10};
        const path=c.path??=new Float64Array(21);
        for(let i=0;i<=6;i++){
          if(i&&c.flight)c.flight=advanceCoin(p,c.flight,0,cfg.coinBounceCount,1/60);
          path[3*i]=p.x;path[3*i+1]=p.y;path[3*i+2]=p.z;
        }
        c.x=p.x*10;c.z=p.z*10;c.y=p.y;
        return true;
      }
      c.path=null;
      const range=Math.max(cfg?.coinMagnetRange??3,cfg?.coinPickupRange??.5)*10;
      let best=null,owner,min=Infinity;
      for(const u of living){
        if(!cfg&&u.i===c.team)continue;
        for(const s of u.members){
          const d=dist(s,c);
          if(d<=range**2&&d<min){min=d;best=s;owner=u}
        }
      }
      if(!best){if(cfg)c.y=0;return true}
      if(cfg){
        const pickup=cfg.coinPickupRange*10;
        for(let i=0;i<6;i++){
          const distance=Math.sqrt(dist(c,best));
          if(distance<=pickup)break;
          const fraction=Math.min(1,(cfg.coinMagnetSpeed/6)/Math.max(distance,.00001));
          c.x+=(best.x-c.x)*fraction;c.z+=(best.z-c.z)*fraction;
          c.y=.08+Math.min(.24,distance*.0025);
        }
      }else walk(c,best,10);
      if(dist(c,best)>((cfg?.coinPickupRange??.5)*10)**2)return true;
      if(owner.bot||cfg)best.carried+=c.value;
      if(!owner.bot)owner.earned+=c.value;
      return false;
    });
  }
  return step;
}
