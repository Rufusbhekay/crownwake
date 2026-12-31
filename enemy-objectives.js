// An EN horde can follow an orange signal, but only identifies it inside its ring.
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
// Track actual progress, not the moving formation anchor. A blocked soldier
// can otherwise hold the whole group at the end of a route indefinitely.
export function stalledGoal(owner,goal,distance,now){
  const last=owner.goalProgress;
  if(!goal){owner.goalProgress=null;return false}
  if(last?.goal!==goal||distance<last.best-.08||goal.hp<last.hp){
    owner.goalProgress={goal,best:distance,since:now,hp:goal.hp};
    return false;
  }
  if(now-last.since<4)return false;
  owner.goalProgress=null;
  return true;
}

export function recoverStalledHorde(horde,living,center,now){
  const fighting=living.some(s=>s.userData.charge||s.userData.lockedTarget?.userData.alive);
  const intent=horde.objective??living.find(s=>s.userData.pickupPriority)?.userData.pickupPriority;
  // Loot attacks have a separate retry timer that accounts for damage.
  const source=intent?.source,goal=source??horde.roamDestination;
  if(!goal||fighting||intent?.kind==="loot"||(!source&&(horde.fleeing||horde.targetHorde||horde.targetCompany!=null))){
    horde.goalProgress=null;
    return false;
  }
  const point=intent?.position??goal;
  let remaining=source?Infinity:0;
  for(const s of living){
    const d=distance2(s.position,point);
    remaining=source?Math.min(remaining,d):Math.max(remaining,d);
  }
  if(!stalledGoal(horde,goal,Math.sqrt(remaining),now))return false;
  if(source)(horde.lootRetryAt??=new WeakMap()).set(source,now+10);
  resetEnemyLoot(horde);
  horde.position.copy(center);
  horde.objective=null;horde.recovering=false;
  horde.roamDestination=null;horde.roamTimer=0;
  for(const {userData:d} of living){
    d.pickupPriority=null;d.travelOffset=null;d.roamTarget=null;d.roamWait=0;
  }
  return true;
}

// Pursuit targets can remain in detection range even when their route is
// completely blocked. Unlike idle waits, an active pursuit needs progress.
export function recoverStalledPursuit(horde,living,center,target,now){
  if(target==null||horde.fleeing||horde.recovering||living.some(s=>s.userData.charge||s.userData.lockedTarget?.userData.alive||s.userData.pickupPriority)){
    horde.pursuitProgress=null;
    return false;
  }
  const previous=horde.pursuitProgress;
  if(previous?.target!==target||distance2(previous,center)>.6**2){
    horde.pursuitProgress={target,x:center.x,z:center.z,since:now};
    return false;
  }
  if(now-previous.since<4)return false;
  horde.pursuitProgress=null;
  horde.pursuitRetryTarget=target;
  horde.pursuitRetryUntil=now+5;
  horde.position.copy(center);
  horde.roamDestination=null;horde.roamTimer=0;
  for(const {userData:d} of living){
    d.obstacleRoute=null;d.travelOffset=null;d.roamTarget=null;d.roamWait=0;
  }
  return true;
}

export function pursuitCoolingDown(horde,target,now){
  return horde.pursuitRetryTarget===target&&now<horde.pursuitRetryUntil;
}

export function needsHealth(soldiers){
  return soldiers.some(({userData:d})=>d.alive&&d.hp>0&&d.hp<=d.maxHp*.5);
}

export function orangeBattle(soldiers){
  let fighting=false;
  for(const {userData:data} of soldiers){
    const foe=data.lockedTarget?.userData;
    if(!data.alive||!foe?.alive)continue;
    if(foe.faction==="player")return false;
    fighting=true;
  }
  return fighting;
}

export function chooseObjective(horde,signals,radius,busy,now=0){
  if(busy)return null;
  const injured=needsHealth(horde.soldiers);
  const previous=horde.objective?.source;
  const checked=horde.checkedSignals??=new WeakSet();
  let health=null,unknown=null,box=null,coin=null,boost=null;
  for(const {source,position} of signals){
    if(horde.lootRetryAt?.get(source)>now||source===horde||source.userData?.alive===false)continue;
    const d=distance2(horde.position,position);
    if(d<=radius*radius){
      if(source.userData?.healthPickup){
        if(injured&&(!health||d<health.distance))health={kind:"health",source,position,distance:d};
      }else{
        checked.add(source);
        if(source.userData?.coinPickup&&(!coin||d<coin.distance))coin={kind:"coin",source,position,distance:d};
        if((source.userData?.energyPickup||source.userData?.invinciblePickup)&&(!boost||d<boost.distance))boost={kind:"boost",source,position,distance:d};
        if(source.userData?.interactable&&
          (!box||source===previous||(box.source!==previous&&d<box.distance))){
          box={kind:"loot",source,position,distance:d};
        }
      }
    }else if(injured&&!checked.has(source)&&
      (!unknown||source===previous||(unknown.source!==previous&&d<unknown.distance))){
      unknown={kind:"investigate",source,position,distance:d};
    }
  }
  return health??(injured?unknown:null)??boost??coin??box;
}

// Pickups may outrank combat by distance; loot boxes are deliberately excluded.
export function selectPickupPriority(soldier,signals,opponents,radius,committedHealth=null,now=0){
  if(committedHealth?.source?.userData?.alive&&needsHealth(soldier.userData.horde?.soldiers??[]))return committedHealth;
  const horde=soldier.userData.horde;
  const injured=(horde?.soldiers??[]).some(({userData:d})=>d.alive&&d.hp>0&&d.hp<d.maxHp);
  let enemyDistance=Infinity;
  for(const enemy of opponents)if(enemy.userData.alive)enemyDistance=Math.min(enemyDistance,distance2(soldier.position,enemy.position));
  let best=null,closest=radius*radius;
  for(const {source,position} of signals){
    const d=source.userData;if(!d?.alive||horde?.lootRetryAt?.get(source)>now)continue;
    const kind=d.healthPickup&&injured?"health":(d.energyPickup||d.invinciblePickup)?"boost":d.coinPickup?"coin":null;
    if(!kind)continue;
    const dist=distance2(soldier.position,position);
    if(dist<=radius*radius&&dist<enemyDistance&&(!best||dist<closest)){
      best={kind,source,position,distance:dist};closest=dist;
    }
  }
  return best;
}

export function shouldFleeHorde(soldiers,peakSize,opponents){
  const living=soldiers.filter(s=>s.userData.alive&&s.userData.hp>0);
  if(!living.length||opponents<=living.length)return false;
  const critical=living.filter(s=>s.userData.hp/s.userData.maxHp<.3).length;
  return critical>living.length/2||living.length<peakSize*.3;
}

 // Fleeing groups look for recovery resources in the active map.
export function chooseRecoveryObjective(horde,signals,now=0){
  const injured=horde.soldiers.some(({userData:d})=>d.alive&&d.hp<d.maxHp);
  const valid=signals.map(({source,position})=>{
    if(horde.lootRetryAt?.get(source)>now)return null;
    const d=source.userData;
    const kind=d?.healthPickup&&injured?"health":d?.shieldPickup?"shield":
      (d?.invinciblePickup||d?.energyPickup)?"boost":d?.interactable?"loot":null;
    return d?.alive&&kind?{kind,source,position,distance:distance2(horde.position,position)}:null;
  }).filter(Boolean);
  const previous=valid.find(item=>item.source===horde.objective?.source);
  if(previous)return previous;
  const priority={health:0,shield:1,boost:2,loot:3};
  valid.sort((a,b)=>priority[a.kind]-priority[b.kind]||a.distance-b.distance);
  return valid[0]??null;
}
// Measure progress across the whole attacking group. A retreat is part of a
// strike, so only a new closest approach or actual damage restarts the timer.
export function trackLootProgress(horde,target,distance,dt,now){
  let p=horde.lootProgress;
  if(p?.target!==target||distance<p.best-.05||target.userData.hp<p.hp){
    p=horde.lootProgress={target,best:distance,hp:target.userData.hp,elapsed:0};
  }
  p.elapsed+=dt;
  if(p.elapsed>=6){
    (horde.lootRetryAt??=new WeakMap()).set(target,now+10);
    return "skip";
  }
  if(p.elapsed>=2&&!p.retry){
    p.retry=true;
    return "retry";
  }
  return p.retry?"direct":"slots";
}

export function resetEnemyLoot(horde){
  horde.lootProgress=null;
  horde.lootSlots=null;
  horde.lootSlotTarget=null;
  for(const {userData:d} of horde.soldiers){
    d.lootSlam=null;
    d.lootStrikeTarget=null;
    d.obstacleRoute=null;
  }
}
