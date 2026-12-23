import { chargeImpact } from "./charge.js?v=a6ba87a4e04d";
export const BOX_MAX_HEALTH=50;
// Distance and a reachable point outside an axis-aligned footprint.
export function boxApproach(position,box,standOff=.6){
  let x=Math.max(box.minX,Math.min(box.maxX,position.x));
  let z=Math.max(box.minZ,Math.min(box.maxZ,position.z));
  let dx=position.x-x,dz=position.z-z,distance=Math.hypot(dx,dz);
  if(distance<1e-9){
    const sides=[{d:Math.abs(position.x-box.minX),x:-1,z:0},{d:Math.abs(box.maxX-position.x),x:1,z:0},{d:Math.abs(position.z-box.minZ),x:0,z:-1},{d:Math.abs(box.maxZ-position.z),x:0,z:1}];
    const side=sides.reduce((a,b)=>a.d<=b.d?a:b);dx=side.x;dz=side.z;distance=0;
    x=side.x<0?box.minX:side.x>0?box.maxX:position.x;
    z=side.z<0?box.minZ:side.z>0?box.maxZ:position.z;
  }else{dx/=distance;dz/=distance}
  return {distance,point:{x:x+dx*standOff,z:z+dz*standOff}};
}
// Advance a continuous back-and-forth charge. Damage is signalled only on contact.
export function advanceLootSlam(state,position,box,half,dt,otherBoxes=[],chargeSpeed=7){
  const near=boxApproach(position,box,0).point;
  const dx=near.x-position.x,dz=near.z-position.z,distance=Math.hypot(dx,dz);
  if(distance<1e-8)return {x:position.x,z:position.z,hit:false};
  const nx=dx/distance,nz=dz/distance,radius=Math.max(half.x,half.z);
  if(state.phase==="retreat"){
    if(!state.retreat){
      const side=((state.seed??0)+(state.cycle??0))%2===0?1:-1;
      state.retreat={x:position.x,z:position.z,nx,nz,side,progress:0};
    }
    const r=state.retreat;
    r.progress=Math.min(1,r.progress+1.6*dt/.7);
    const away=.7*r.progress,sideways=.32*Math.sin(Math.PI*r.progress*.5)*r.side;
    const end={x:r.x-r.nx*away-r.nz*sideways,z:r.z-r.nz*away+r.nx*sideways};
    const blocked=chargeImpact(position,end,[],otherBoxes,radius);
    const fraction=blocked.blocked?Math.max(0,blocked.fraction-.001):1;
    const result={x:position.x+(end.x-position.x)*fraction,z:position.z+(end.z-position.z)*fraction,hit:false};
    if(r.progress>=1||blocked.blocked){state.phase="charge";state.retreat=null}
    return result;
  }
  const end={x:position.x+nx*chargeSpeed*dt,z:position.z+nz*chargeSpeed*dt};
  const target=chargeImpact(position,end,[],[box],radius),blocked=chargeImpact(position,end,[],otherBoxes,radius);
  const hit=target.blocked&&(!blocked.blocked||target.fraction<=blocked.fraction);
  const fraction=Math.max(0,Math.min(target.fraction,blocked.fraction)-(target.blocked||blocked.blocked?.001:0));
  if(hit||blocked.blocked){state.phase="retreat";state.retreat=null;state.cycle=(state.cycle??0)+1}
  return {x:position.x+(end.x-position.x)*fraction,z:position.z+(end.z-position.z)*fraction,hit};
}
export function applyBoxDamage(health,damage){return Math.max(0,health-Math.max(0,damage))}

// Forty rolls: the existing 30 soldier outcomes, plus 5 health, 2 bombs and 3 speed drinks.
// EN opposition is split evenly between CH and a new rival EN horde.
export function rollLootOutcome(random,enemyOpener=false){
  const roll=Math.min(39,Math.max(0,Math.floor(random*40)));
  if(roll>=30)return {pickup:roll<35?"health":roll<37?"bomb":"speed"};
  if(roll<24)return {faction:enemyOpener?"horde":"player",count:roll<5?2:roll<15?3:roll<20?4:5};
  return {faction:enemyOpener&&roll%2===0?"player":"enemy",count:roll<28?2:1};
}

// Maintain one due time per missing box; existing delayed replacements retain their timers.
export function reconcileLootSpawns(queue,existing,target,now){
  const missing=Math.max(0,target-existing);
  queue.sort((a,b)=>a-b);
  if(queue.length>missing)queue.length=missing;
  while(queue.length<missing)queue.unshift(now);
  return queue;
}

// Pulse immediately and repeat at the chosen interval.
export function lootIndicatorOpacity(elapsed,duration,interval){
  const phase=Math.max(0,elapsed)%interval,pulseDuration=Math.min(duration,interval);
  return phase>=pulseDuration?0:Math.sin(Math.PI*phase/pulseDuration);
}

// Schedule a fresh random interval after each pulse begins.
export function advanceIndicatorPulse(state,now,duration,min,max,random){
  if(state.pulseStart===undefined){state.pulseStart=now;state.pulseNext=now+min+random()*(max-min)}
  while(now>=state.pulseNext){state.pulseStart=state.pulseNext;state.pulseNext=state.pulseStart+min+random()*(max-min)}
  const elapsed=now-state.pulseStart,length=Math.min(duration,state.pulseNext-state.pulseStart);
  return elapsed>=length?0:Math.sin(Math.PI*Math.max(0,elapsed)/length);
}

// Divide available ground among the target number of loot boxes.
export function lootSpawnSpacing(mapWidth,count){return Math.max(10,Math.min(50,mapWidth/(Math.sqrt(Math.max(1,count))*1.7)))}

// Evenly spaced positions around the box's outer perimeter.
export function lootAttackSlots(box,count,standOff=.6){
  if(count<=0)return [];
  const minX=box.minX-standOff,maxX=box.maxX+standOff,minZ=box.minZ-standOff,maxZ=box.maxZ+standOff;
  const width=maxX-minX,depth=maxZ-minZ,perimeter=2*(width+depth);
  return Array.from({length:count},(_,i)=>{
    let d=(i+.5)*perimeter/count;
    if(d<width)return {x:minX+d,z:minZ};d-=width;
    if(d<depth)return {x:maxX,z:minZ+d};d-=depth;
    if(d<width)return {x:maxX-d,z:maxZ};d-=width;
    return {x:minX,z:maxZ-d};
  });
}
export function assignLootSlots(soldiers,slots){
  const pairs=[];for(let i=0;i<soldiers.length;i++)for(let j=0;j<slots.length;j++){
    const a=soldiers[i],b=slots[j];pairs.push({i,j,cost:(a.x-b.x)**2+(a.z-b.z)**2});
  }
  pairs.sort((a,b)=>a.cost-b.cost||a.i-b.i||a.j-b.j);
  const used=new Set(),result=Array(soldiers.length).fill(-1);
  for(const pair of pairs)if(result[pair.i]===-1&&!used.has(pair.j)){result[pair.i]=pair.j;used.add(pair.j)}
  return result;
}

export function isAssignedLootAttacker(anchor,soldier){
  return !!anchor?.lootTarget?.userData.alive&&!!anchor.lootTeam?.includes(soldier);
}
export function clearLootAssignment(anchor,soldiers){
  anchor.lootTarget=null;anchor.lootTeamTarget=null;anchor.lootTeam=[];anchor.lootSlots=null;anchor.lootSlotTarget=null;anchor.lootRoamCenter=null;
  for(const soldier of soldiers){const data=soldier.userData;data.lootSlam=null;data.lootStrikeTarget=null;data.lootAttackCooldown=0;data.obstacleRoute=null}
}
