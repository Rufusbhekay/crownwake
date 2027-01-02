import { trackLootProgress, resetEnemyLoot } from "./enemy-objectives.js?v=cc747e1adf5f";
import { speedBoostActive } from "./lunge-trail.js?v=8c5a6eab960f";
import { absorbShieldDamage, nearestInjured, pickupEffectOwner } from "./pickup-blueprints.js?v=95216a0e1b21";
import * as THREE from "./vendor/three.module.js";
import { expandedObstacle, findObstaclePath, pointInsideObstacle, segmentHitsObstacle, projectDestination, stopAtGemShaft } from "./navigation.js?v=d0c646026086";
import { chargeImpact } from "./charge.js?v=a6ba87a4e04d";
import { isAssignedLootAttacker, boxApproach, advanceLootSlam, lootAttackSlots, assignLootSlots, applyBoxDamage } from "./loot-interaction.js?v=3c3c3815cb86";
import { hitKnockback, DUEL_PHASE, advanceDuelState, advancePathFailure, arrivalSpeed, canApplyAttackDamage, chooseLocalDetour, duelAttackHits, limitPointToRadius, nextDuelTurn, resolveBoxOverlap, separationVector, smoothAngle, soldierSpacingProfile } from "./sim-runtime-20260724g.js?v=464e77181478";

// Persist these with the existing level settings. Old exports keep Campaign defaults.
export const behaviourDefaults={
  orderSpeed:2.65,idleSpeed:.85,duelApproachSpeed:2.1,duelLungeSpeed:4.7,
  duelRecoverSpeed:2.75,chargeWindup:.22,chargeRecovery:.45
};
export const behaviourBounds={
  orderSpeed:[.1,20],idleSpeed:[.1,10],duelApproachSpeed:[.1,20],duelLungeSpeed:[.1,30],
  duelRecoverSpeed:[.1,20],chargeWindup:[0,5],chargeRecovery:[0,5]
};
export const SOLDIER_STEP=1/60;

export function applySoldierHit(attacker,victim,amount,pushback=2.25){
  const data=victim.userData;
  const hit=absorbShieldDamage(data.shield,amount);
  data.shield=hit.shield;
  data.hp-=hit.healthDamage;
  const push=hitKnockback(attacker.position,victim.position,pushback);
  data.velocity.x+=push.x;
  data.velocity.z+=push.z;
}

// A visible animation or a repeatedly reset approach is not combat progress.
export function combatProgressStalled(data,foe,distance,dt){
  const hp=foe.userData.hp+(foe.userData.shield??0);
  const old=data.duelProgress;
  if(old?.foe!==foe||distance<old.best-.1||hp<old.hp){
    data.duelProgress={foe,best:distance,hp,elapsed:0};
    return false;
  }
  old.elapsed+=dt;
  return old.elapsed>=4;
}

export function roamProgressStalled(data,distance,dt){
  const old=data.roamProgress;
  if(old?.target!==data.roamTarget||distance<old.best-.08){
    data.roamProgress={target:data.roamTarget,best:distance,elapsed:0};
    return false;
  }
  old.elapsed+=dt;
  return old.elapsed>=2.5;
}

// Both the live scene and replayable matches supply actors in world units.
export function soldierLogic(ctx){
  function pointOnCircle(center,angle,radius){
    return new THREE.Vector3(center.x+Math.cos(angle)*radius,ctx.GROUND_Y,center.z+Math.sin(angle)*radius);
  }
  function hordeCenter(soldiers,fallback){
    if(!soldiers.length)return fallback;
    return soldiers.reduce((sum,unit)=>sum.add(unit.position),new THREE.Vector3()).multiplyScalar(1/soldiers.length);
  }
  // Distant CH released by an EN box join the formation once they reach it.
  function mainBodyCenter(alive,fallback){
    const main=alive.filter(unit=>!unit.userData.rejoining);
    return hordeCenter(main.length?main:alive,fallback);
  }
  function resetDuel(unit){
    unit.userData.lockedTarget=null;unit.userData.faceoffAxis=null;unit.userData.faceoffHold=null;
    unit.userData.duelTurnId=null;unit.userData.detour=null;unit.userData.missedLunges=0;unit.userData.duelProgress=null;unit.userData.obstacleRoute=null;
    unit.userData.duelPhase=DUEL_PHASE.APPROACH;unit.userData.duelTimer=0;unit.userData.pathPreviousDistance=Infinity;unit.userData.pathStallTimer=0;unit.userData.pathFailures=0;unit.scale.set(1,1,1);
  }
  function releaseStaleDuel(unit){
    const foe=unit.userData.lockedTarget;
    resetDuel(unit);
    if(foe?.userData.lockedTarget===unit){
      resetDuel(foe);
      unit.userData.avoidOpponent=foe;unit.userData.avoidUntil=ctx.totalTime+1;
      foe.userData.avoidOpponent=unit;foe.userData.avoidUntil=ctx.totalTime+1;
    }
  }
  function duelPathNeedsRelock(unit,desired,dt){
    if(unit.userData.duelPhase!==DUEL_PHASE.APPROACH||unit.position.distanceTo(desired)<=.18){
      unit.userData.pathPreviousDistance=Infinity;unit.userData.pathStallTimer=0;unit.userData.pathFailures=0;return false;
    }
    const state=advancePathFailure({
      previousDistance:unit.userData.pathPreviousDistance,distance:unit.position.distanceTo(desired),
      timer:unit.userData.pathStallTimer??0,failures:unit.userData.pathFailures??0,dt
    });
    unit.userData.pathPreviousDistance=state.previousDistance;unit.userData.pathStallTimer=state.timer;unit.userData.pathFailures=state.failures;
    return state.relock;
  }
  function lockDuel(unit,foe,center){
    const axis=unit.position.clone().sub(center).setY(0);
    if(axis.lengthSq()<.001)axis.set(unit.id<foe.id?1:-1,0,0);
    axis.normalize();
    resetDuel(unit);
    unit.userData.lockedTarget=foe;
    unit.userData.faceoffAxis=axis;
    unit.userData.faceoffHold=center.clone().addScaledVector(axis,.68);
  }
  function engagementPathCost(ally,enemy,actors){
    const start=ally.position,end=enemy.position;
    const dx=end.x-start.x,dz=end.z-start.z,lengthSquared=dx*dx+dz*dz;
    const distance=Math.sqrt(lengthSquared);
    if(distance<.001)return 0;
    let blockers=0;
    for(const actor of actors){
      if(actor===ally||actor===enemy)continue;
      const x=actor.position.x-start.x,z=actor.position.z-start.z;
      const along=(x*dx+z*dz)/lengthSquared;
      if(along<=.05||along>=.95)continue;
      const lateral=Math.hypot(x-along*dx,z-along*dz);
      const width=Math.max(actor.userData.collisionHalf?.x??.2,actor.userData.collisionHalf?.z??.2)+.4;
      if(lateral<width)blockers++;
    }
    return distance+blockers*2.4;
  }
  function opposingSoldiers(a,b){
    if(ctx.opposing)return ctx.opposing(a,b);
    if(a.userData.faction==="player"||b.userData.faction==="player")return a.userData.faction!==b.userData.faction;
    return !!a.userData.horde&&!!b.userData.horde&&a.userData.horde!==b.userData.horde;
  }
  // Use the same moving centre for both human players, regardless of relay seat.
  const centers=new Map();
  function prepareCompanies(companies){
    centers.clear();
    for(const company of companies){
      const anchor=ctx.ensureCompanyAnchor(company.groupIndex);
      if(!company.soldiers.length)continue;
      const body=company.soldiers.filter(s=>!s.userData.rejoining);
      if(!body.length){
        anchor.position.copy(hordeCenter(company.soldiers,anchor.position));
        for(const s of company.soldiers)s.userData.rejoining=false;
      }
      const focus=anchor.lootTarget?.userData.alive&&anchor.lootRoamCenter
        ?anchor.lootRoamCenter:anchor.moving?hordeCenter(body,anchor.position):anchor.position;
      for(const s of company.soldiers)if(s.userData.rejoining&&s.position.distanceToSquared(focus)<=ctx.CH_ROAM_RADIUS**2)s.userData.rejoining=false;
      centers.set(company.groupIndex,focus);
    }
  }

  // Idle defenders can meet an opponent halfway, but cannot follow a retreat
  // beyond their formation. A direct attack moves the formation with them.
  function supported(unit,foe,charging=false){
    const d=unit.userData;
    if(d.faction!=="player")return true;
    const center=centers.get(d.companyId);
    if(!center)return false;
    const radius=ctx.CH_ROAM_RADIUS;
    const p=unit.position,q=foe.position;
    if(p.distanceToSquared(center)>(radius+(charging?0:1.15))**2)return false;
    if(charging)return q.distanceToSquared(center)<=(radius+.5)**2;
    if(p.distanceToSquared(q)<=1.15**2)return true;
    const x=(p.x+q.x)*.5-center.x,z=(p.z+q.z)*.5-center.z;
    return x*x+z*z<=(radius+.5)**2;
  }
  function assignEngagements(allies,enemies){
    const availableAllies=new Set(allies),availableEnemies=new Set(enemies);
    for(const soldier of [...allies,...enemies]){
      const foe=soldier.userData.lockedTarget;
      if(!foe)continue;
      if(!foe.userData.alive||foe.userData.lockedTarget!==soldier)resetDuel(soldier);
      else if(!supported(soldier,foe)||!supported(foe,soldier))releaseStaleDuel(soldier);
    }
    for(const soldier of allies)if(soldier.userData.lockedTarget||soldier.userData.charge||isAssignedLootAttacker(ctx.companyAnchors.get(soldier.userData.companyId),soldier))availableAllies.delete(soldier);
    for(const soldier of enemies){
      if(ctx.busy?.(soldier)||soldier.userData.lockedTarget||soldier.userData.charge||soldier.userData.pickupPriority||soldier.userData.horde?.fleeing)availableEnemies.delete(soldier);
    }
    const actors=[...allies,...enemies];
    while(availableAllies.size&&availableEnemies.size){
      let bestAlly,bestEnemy,bestCost=Infinity;
      for(const ally of availableAllies){
        if(ctx.busy?.(ally))continue;
        const companyAnchor=ctx.companyAnchors.get(ally.userData.companyId);
        if(ally.userData.orderPending&&!companyAnchor?.lootTarget?.userData.alive&&!companyAnchor?.commandTargetHorde)continue;
        for(const enemy of availableEnemies){
          if(!ally.userData.alive||!enemy.userData.alive)continue;
          if(enemy.userData.horde?.evadedCompany===ally.userData.companyId)continue;
          if(ally.position.distanceToSquared(enemy.position)>ctx.CH_ATTACK_RADIUS**2)continue;
          if(!supported(ally,enemy)||!supported(enemy,ally))continue;
          if((ally.userData.avoidOpponent===enemy&&ctx.totalTime<ally.userData.avoidUntil)||
             (enemy.userData.avoidOpponent===ally&&ctx.totalTime<enemy.userData.avoidUntil))continue;
          const cost=engagementPathCost(ally,enemy,actors);
          if(cost<bestCost){bestAlly=ally;bestEnemy=enemy;bestCost=cost}
        }
      }
      if(!bestAlly)break;
      const center=bestAlly.position.clone().lerp(bestEnemy.position,.5);
      lockDuel(bestAlly,bestEnemy,center);lockDuel(bestEnemy,bestAlly,center);
      const firstAttacker=((bestAlly.id+bestEnemy.id)&1)===0?bestAlly:bestEnemy;
      bestAlly.userData.duelTurnId=firstAttacker.id;bestEnemy.userData.duelTurnId=firstAttacker.id;
      availableAllies.delete(bestAlly);availableEnemies.delete(bestEnemy);
    }
  }
  function assignEnemyEngagements(enemies){
    const free=enemies.filter(soldier=>!soldier.userData.lockedTarget&&!soldier.userData.charge&&!soldier.userData.pickupPriority&&!soldier.userData.horde?.fleeing);
    const candidates=[];
    for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++){
      const a=free[i],b=free[j],distance=a.position.distanceToSquared(b.position);
      const contested=a.userData.horde?.gemTarget&&a.userData.horde.gemTarget===b.userData.horde?.gemTarget;
      if(opposingSoldiers(a,b)&&(contested||a.userData.horde.targetHorde===b.userData.horde||b.userData.horde.targetHorde===a.userData.horde)&&distance<=ctx.CH_ATTACK_RADIUS**2&&!(a.userData.avoidOpponent===b&&ctx.totalTime<a.userData.avoidUntil)&&!(b.userData.avoidOpponent===a&&ctx.totalTime<b.userData.avoidUntil))candidates.push({a,b,distance});
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    for(const {a,b} of candidates){
      if(a.userData.lockedTarget||b.userData.lockedTarget)continue;
      const center=a.position.clone().lerp(b.position,.5);
      lockDuel(a,b,center);lockDuel(b,a,center);
      const first=((a.id+b.id)&1)===0?a:b;
      a.userData.duelTurnId=first.id;b.userData.duelTurnId=first.id;
    }
  }
  function turnSoldier(unit,angle,dt){
    const current=unit.rotation.y,smoothed=smoothAngle(current,angle,7,dt);
    const difference=Math.atan2(Math.sin(smoothed-current),Math.cos(smoothed-current));
    unit.rotation.y=current+THREE.MathUtils.clamp(difference,-4*dt,4*dt);
  }
  function permanentShafts(){
    return ctx.navigationObstacles??ctx.placedModels.map(model=>model.userData.gemShaftObstacle).filter(Boolean);
  }
  function beginShaftStep(){
    const shafts=permanentShafts();
    if(!shafts.length)return;
    for(const unit of [...ctx.followers,...ctx.enemyUnits])if(unit.visible&&unit.userData.alive){
      (unit.userData.shaftStepStart??=new THREE.Vector3()).copy(unit.position);
    }
  }
  function solidModels(){
    const solids=permanentShafts().slice();
    for(const model of ctx.placedModels){
      if(model.userData.obstacle)solids.push(model);
      if(model.userData.barriers)solids.push(...model.userData.barriers);
    }
    return solids;
  }
  function placedObstacleBounds(half){
    return solidModels().map(model=>{
      const o=model.userData.obstacle;
      const guard=half&&model.userData.gemShaftNavigation ? .015 : 0;
      const x=o.halfX+(half?.x??0)+guard,z=o.halfZ+(half?.z??0)+guard;
      return {minX:model.position.x-x,maxX:model.position.x+x,minZ:model.position.z-z,maxZ:model.position.z+z};
    });
  }
  function routeAroundPlacedModels(unit,goal){
    const d=unit.userData,start=unit.position;
    let cache=d.obstacleRoute;
    // Reuse a route only while the next leg is still clear. Crowd separation
    // and knockback can put a soldier on the wrong side of a corner.
    if(!cache||cache.revision!==ctx.obstacleRevision||ctx.totalTime>=cache.until||
       Math.hypot(goal.x-cache.goal.x,goal.z-cache.goal.z)>.8||
       (cache.path.length&&cache.solids.some(box=>segmentHitsObstacle(start,cache.path[0],box)))){
      const solids=placedObstacleBounds(d.collisionHalf);
      if(!solids.length){d.obstacleRoute=null;return goal}
      // The extra turning margin is optional. At contact start the route
      // tangent to the touched face instead of issuing a tiny retreat order.
      const padded=solids.map(box=>{
        const pad=expandedObstacle(box,.12);
        if(pointInsideObstacle(start,pad)){
          const gaps=[box.minX-start.x,start.x-box.maxX,box.minZ-start.z,start.z-box.maxZ];
          const gap=Math.max(...gaps),face=gaps.indexOf(gap);
          if(gap>=-1e-8)pad[["minX","maxX","minZ","maxZ"][face]]=face<2?start.x:start.z;
        }
        return pad;
      });
      const path=findObstaclePath(start,goal,padded,0);
      cache=d.obstacleRoute={revision:ctx.obstacleRevision,until:ctx.totalTime+.5,goal:{x:goal.x,z:goal.z},path,solids};
    }
    while(cache.path.length>1&&
      !cache.solids.some(box=>segmentHitsObstacle(start,cache.path[1],box)))cache.path.shift();
    const next=cache.path[0];
    return next?new THREE.Vector3(next.x,goal.y,next.z):start.clone();
  }
  function steerTowards(unit,desired,maxSpeed,acceleration,dt){
    const delta=desired.clone().sub(unit.position);delta.y=0;
    const distance=delta.length(), speed=arrivalSpeed(distance,maxSpeed),desiredVelocity=speed>0?delta.multiplyScalar(speed/distance):new THREE.Vector3();
    const velocity=unit.userData.velocity??=new THREE.Vector3(), change=desiredVelocity.sub(velocity), maxChange=acceleration*dt;
    if(change.length()>maxChange)change.setLength(maxChange);
    velocity.add(change);unit.position.addScaledVector(velocity,dt);
    if(!unit.userData.lockedTarget?.userData.alive&&velocity.lengthSq()>.03)turnSoldier(unit,Math.atan2(velocity.x,velocity.z),dt);
  }
  function resolveCharacterCollisions(){
    const units=[...ctx.followers,...ctx.enemyUnits].filter(u=>u.visible&&u.userData.alive!==false);
    for(let pass=0;pass<4;pass++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
      const a=units[i],b=units[j],correction=resolveBoxOverlap(a.position,a.userData.collisionHalf,b.position,b.userData.collisionHalf);if(!correction)continue;
      a.position.x+=correction.ax;a.position.z+=correction.az;
      b.position.x+=correction.bx;b.position.z+=correction.bz;
      if(correction.ax){
        if(a.userData.velocity.x*correction.ax<0)a.userData.velocity.x=0;
        if(b.userData.velocity.x*correction.bx<0)b.userData.velocity.x=0;
      }
      if(correction.az){
        if(a.userData.velocity.z*correction.az<0)a.userData.velocity.z=0;
        if(b.userData.velocity.z*correction.bz<0)b.userData.velocity.z=0;
      }
    }
  }
  function resolvePlacedModelCollisions(){
    for(const model of solidModels()){
      if(model.userData.gemShaftNavigation)continue; // handled by swept guard
      const o=model.userData.obstacle;
      for(const unit of [...ctx.followers,...ctx.enemyUnits]){
        if(!unit.visible||!unit.userData.alive)continue;
        const correction=resolveBoxOverlap(unit.position,unit.userData.collisionHalf,model.position,{x:o.halfX,z:o.halfZ});
        if(!correction)continue;
        const dx=correction.ax*2,dz=correction.az*2;
        unit.position.x+=dx;unit.position.z+=dz;
        if(dx&&unit.userData.velocity.x*dx<0)unit.userData.velocity.x=0;
        if(dz&&unit.userData.velocity.z*dz<0)unit.userData.velocity.z=0;
      }
    }
  }
  function attackSpeedMultiplier(unit){
    const rate=unit.userData.stats?.chAttackRate??(unit.userData.faction==="player"?ctx.blueprints.chAttackRate:(unit.userData.horde?.stats?.chAttackRate??1));
    return rate*(speedBoostActive(unit.userData.effects??pickupEffectOwner(unit,ctx.playerPickupEffects),ctx.totalTime,ctx.blueprints.energyBoost)?ctx.blueprints.energyBoost:1);
  }
  function updateDuel(unit,foe,dt){
    const data=unit.userData;
    data.duelPhase??=DUEL_PHASE.APPROACH;data.duelTimer??=0;data.attackSequence??=0;
    const direction=unit.position.clone().sub(foe.position).setY(0);
    if(direction.lengthSq()<.001)direction.copy(data.faceoffAxis??new THREE.Vector3(1,0,0));else direction.normalize();
    const hold=foe.position.clone().addScaledVector(direction,1.05);
    const distance=unit.position.distanceTo(hold);
    const strikeRange=1.15;
    const strikeDistance=unit.position.distanceTo(foe.position);
    const mutual=foe.userData.lockedTarget===unit;
    if(mutual&&(data.duelTurnId!==foe.userData.duelTurnId||(data.duelTurnId!==unit.id&&data.duelTurnId!==foe.id))){
      const firstAttacker=Math.min(unit.id,foe.id);
      data.duelTurnId=firstAttacker;foe.userData.duelTurnId=firstAttacker;
    }
    const mayAttack=!mutual||data.duelTurnId===unit.id;
    // The approach watchdog alone misses oscillating lunges and pairs with
    // inconsistent turns. Measure the actual fight, not animation progress.
    const stalled=mayAttack&&combatProgressStalled(data,foe,strikeDistance,dt);
    if(!mayAttack)data.duelProgress=null;
    const previousPhase=data.duelPhase;
    const next=mayAttack
      ?advanceDuelState({phase:data.duelPhase,timer:data.duelTimer,distance,strikeDistance,strikeRange,dt:dt*attackSpeedMultiplier(unit)})
      :{phase:DUEL_PHASE.APPROACH,timer:0,strike:false};
    if(mayAttack&&previousPhase===DUEL_PHASE.LUNGE&&next.phase===DUEL_PHASE.APPROACH&&!next.strike)data.missedLunges=(data.missedLunges??0)+1;
    if(next.strike)data.missedLunges=0;
    data.duelPhase=next.phase;data.duelTimer=next.timer;
    const away=data.faceoffAxis??unit.position.clone().sub(foe.position).setY(0).normalize();
    let desired=hold.clone(),speed=2.15,acceleration=5.4;
    if(next.phase===DUEL_PHASE.APPROACH){
      desired=hold.clone();speed=ctx.blueprints.duelApproachSpeed;acceleration=5.2;
    }else if(next.phase===DUEL_PHASE.LUNGE){
      const lungeStandOff=.72;
      const lungeAxis=unit.position.clone().sub(foe.position).setY(0);
      if(lungeAxis.lengthSq()<.001)lungeAxis.copy(away);else lungeAxis.normalize();
      desired=foe.position.clone().addScaledVector(lungeAxis,lungeStandOff);speed=ctx.blueprints.duelLungeSpeed;acceleration=18;
    }else{
      desired=hold.clone().addScaledVector(away,.32);speed=ctx.blueprints.duelRecoverSpeed;acceleration=8.2;
    }
    if(next.strike&&foe.userData.alive){
      unit.userData.attackAnim=1;
      const sequence=data.attackSequence++,landed=duelAttackHits(sequence);
      const distance=unit.position.distanceTo(foe.position);
      const valid=canApplyAttackDamage({attackerAlive:data.alive,victimAlive:foe.userData.alive,opposingFactions:opposingSoldiers(unit,foe),cooldown:0,distance,range:strikeRange});
      const strikeLanded=valid&&landed&&ctx.dealDamage(unit,foe);
      if(strikeLanded)data.duelProgress=null;
      if(mutual&&valid&&landed&&foe.userData.alive){
        const turnId=nextDuelTurn({attackerId:unit.id,defenderId:foe.id,strikeLanded:true});
        data.duelTurnId=turnId;foe.userData.duelTurnId=turnId;
        foe.userData.duelPhase=DUEL_PHASE.APPROACH;foe.userData.duelTimer=0;
      }
    }
    const facing=foe.position.clone().sub(unit.position);if(facing.lengthSq()>.001)turnSoldier(unit,Math.atan2(facing.x,facing.z),dt);
    return {desired,speed,acceleration,relock:(stalled&&!!data.duelProgress)||(data.missedLunges??0)>=3};
  }
  function routeLockedDesired(unit,desired,foe){
    const current=unit.userData.detour;
    if(current&&ctx.totalTime<current.until&&unit.position.distanceToSquared(current.point)>.09&&desired.distanceToSquared(current.goal)<2.25){
      return current.point.clone();
    }
    const obstacles=[...ctx.followers,...ctx.enemyUnits]
      .filter(actor=>actor!==unit&&actor!==foe&&actor.visible&&actor.userData.alive!==false)
      .map(actor=>({x:actor.position.x,z:actor.position.z,radius:Math.max(actor.userData.collisionHalf?.x??.2,actor.userData.collisionHalf?.z??.2)}));
    const detour=chooseLocalDetour({
      start:unit.position,goal:desired,obstacles,clearance:.48,lookAhead:1.65,preferLeft:(unit.id&1)===0
    });
    if(!detour){unit.userData.detour=null;return desired}
    const point=new THREE.Vector3(detour.x,desired.y,detour.z);
    unit.userData.detour={point,goal:desired.clone(),until:ctx.totalTime+.4};
    return point.clone();
  }
  function roamDestination(soldier,center,roamRadius,dt){
    const data=soldier.userData;
    if(data.regroupAfterCharge){
      if(soldier.position.distanceToSquared(center)>(roamRadius*.6)**2)return center.clone();
      data.regroupAfterCharge=false;
    }
    if(soldier.position.distanceToSquared(center)>roamRadius**2)return center.clone();
    if(data.roamTarget&&roamProgressStalled(data,soldier.position.distanceTo(data.roamTarget),dt)){
      data.roamTarget=null;data.roamWait=0;data.obstacleRoute=null;
    }
    if(!data.roamTarget||soldier.position.distanceToSquared(data.roamTarget)<.04){
      data.roamWait=(data.roamWait??0)-dt;
      if(data.roamWait<=0){
        data.roamTarget=pointOnCircle(center,ctx.rand()*Math.PI*2,Math.sqrt(ctx.rand())*(roamRadius-.3));
        data.roamWait=.35+ctx.rand()*.85;data.roamProgress=null;
      }
    }
    return (data.roamTarget??soldier.position).clone();
  }
  function moveSoldier(soldier,allies,destination,speed,dt,roaming=false){
    if(!soldier.userData.alive||soldier.userData.charge)return;
    const foe=soldier.userData.lockedTarget;
    let acceleration=5.2;
    if(foe?.userData.alive){
      const motion=updateDuel(soldier,foe,dt);
      destination=motion.desired;speed=motion.speed;acceleration=motion.acceleration;
      if(motion.relock||duelPathNeedsRelock(soldier,destination,dt)){
        releaseStaleDuel(soldier);
        destination=soldier.position.clone();
      }else destination=routeLockedDesired(soldier,destination,foe);
    }
    const spacing=soldierSpacingProfile(!!foe,allies.length);
    const separation=separationVector(soldier.position,allies.filter(other=>other!==soldier),spacing.distance);
    const travelling=soldier.userData.faction==="player"&&soldier.userData.orderPending&&!foe?.userData.alive;
    if(travelling){
      const smoothed=soldier.userData.travelSeparation??={x:0,z:0};
      const ease=1-Math.exp(-6*dt);
      smoothed.x+=(separation.x-smoothed.x)*ease;smoothed.z+=(separation.z-smoothed.z)*ease;
      destination.x+=smoothed.x*spacing.strength;destination.z+=smoothed.z*spacing.strength;
    }else{
      soldier.userData.travelSeparation=null;
      destination.x+=separation.x*spacing.strength;destination.z+=separation.z*spacing.strength;
    }
    const player=soldier.userData.faction==="player";
    const speedMultiplier=(roaming
      ? (player?(soldier.userData.stats?.chRoamSpeed??ctx.soldierSettings.chRoamSpeed):ctx.soldierSettings.enRoamSpeed)
      : (player?(soldier.userData.stats?.chSeekSpeed??ctx.soldierSettings.chSeekSpeed):(soldier.userData.horde?.stats?.chSeekSpeed??ctx.soldierSettings.enSeekSpeed)))*Math.max(ctx.totalTime<((soldier.userData.effects??pickupEffectOwner(soldier,ctx.playerPickupEffects))?.energyUntil??0)?ctx.blueprints.energyBoost:1,ctx.totalTime<((soldier.userData.effects??pickupEffectOwner(soldier,ctx.playerPickupEffects))?.invincibleUntil??0)?ctx.blueprints.invincibleSpeed:1);
    destination=routeAroundPlacedModels(soldier,destination);
    steerTowards(soldier,destination,speed*speedMultiplier,acceleration*speedMultiplier,dt);
    soldier.position.y=ctx.GROUND_Y;
  }
  function attackLootBox(target,anchor,soldiers,allies,dt){
    const o=target.userData.obstacle;
    const bounds={minX:target.position.x-o.halfX,maxX:target.position.x+o.halfX,minZ:target.position.z-o.halfZ,maxZ:target.position.z+o.halfZ};
    const enemy=anchor.objective?.kind==="loot"&&anchor.objective.source===target;
    let direct=false;
    if(enemy){
      let nearest=Infinity;
      for(const unit of soldiers)if(unit.userData.alive)nearest=Math.min(nearest,boxApproach(unit.position,bounds).distance);
      const mode=trackLootProgress(anchor,target,nearest,dt,ctx.totalTime);
      if(mode==="skip"){
        resetEnemyLoot(anchor);
        anchor.objective=null;
        return;
      }
      if(mode==="retry"){
        for(const {userData:d} of soldiers){d.obstacleRoute=null;d.lootSlam=null}
      }
      direct=mode!=="slots";
    }
    const signature=soldiers.map(s=>s.id).join(",")+":"+[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].join(",");
    if(anchor.lootSlotTarget!==target||anchor.lootSlotSignature!==signature){
      const slots=lootAttackSlots(bounds,soldiers.length,enemy ? .45 : .6),assignment=assignLootSlots(soldiers.map(s=>s.position),slots);
      anchor.lootSlotTarget=target;anchor.lootSlotSignature=signature;anchor.lootSlots=new Map(soldiers.map((soldier,i)=>[soldier,slots[assignment[i]]]));
    }
    for(const soldier of soldiers){
      if(!target.userData.alive)break;
      if(!soldier.userData.alive)continue;
      if(soldier.userData.lockedTarget?.userData.alive){soldier.userData.lootSlam=null;moveSoldier(soldier,allies,soldier.position.clone(),0,dt);continue}
      if(soldier.userData.lootSlam?.target!==target)soldier.userData.lootSlam=null;
      if(soldier.userData.lootSlam){updateLootSlam(soldier,target,bounds,allies,dt);continue}
      const approach=boxApproach(soldier.position,bounds),slot=anchor.lootSlots.get(soldier);
      const goal=direct?approach.point:slot;
      const approaching=approach.distance>.8;
      if(soldier.userData.faction==="player")soldier.userData.orderPending=approaching;
      else soldier.userData.hordeTravel=approaching;
      if(approaching){
        moveSoldier(soldier,allies,new THREE.Vector3(goal.x,ctx.GROUND_Y,goal.z),ctx.blueprints.orderSpeed,dt);
        continue;
      }
      soldier.userData.lootSlam={target,phase:"retreat",seed:soldier.id,cycle:0};
      updateLootSlam(soldier,target,bounds,allies,dt);
    }
  }
  function updateLootSlam(soldier,target,bounds,allies,dt){
    const data=soldier.userData,state=data.lootSlam;
    if(!state||state.target!==target||!target.userData.alive){data.lootSlam=null;return}
    const closest=boxApproach(soldier.position,bounds,0).point;
    const dx=closest.x-soldier.position.x,dz=closest.z-soldier.position.z;
    if(dx*dx+dz*dz>.000001)turnSoldier(soldier,Math.atan2(dx,dz),dt);
    const otherBoxes=solidModels().filter(model=>model!==target).map(model=>{
      const o=model.userData.obstacle;return {minX:model.position.x-o.halfX,maxX:model.position.x+o.halfX,minZ:model.position.z-o.halfZ,maxZ:model.position.z+o.halfZ};
    });
    const step=advanceLootSlam(state,soldier.position,bounds,data.collisionHalf,dt*1.33*(data.faction==="player"?(data.stats?.chAttackRate??ctx.blueprints.chAttackRate):1),otherBoxes,ctx.blueprints.lootChargeSpeed);
    soldier.position.set(step.x,ctx.GROUND_Y,step.z);data.velocity.set(0,0,0);data.orderPending=false;data.hordeTravel=false;
    if(step.hit){
      data.attackAnim=1;data.lootStrikeTarget=target;
      damageLootBox(target,soldier,data.attack);
      if(!target.userData.alive)data.lootSlam=null;
    }
  }
  function damageLootBox(target,attacker,amount){
    const data=target.userData,previous=data.hp;
    data.hp=applyBoxDamage(previous,amount);
    if(data.hp===previous)return;
    data.boxDamageAt=ctx.totalTime;
    data.bounceTime=0;
    ctx.showActorHealth(target,previous);
    ctx.spawnBoxHitDebris(target,attacker);
    if(data.hp<=0)ctx.destroyLootBox(target,attacker);
    else if(!data.automaticLoot)ctx.savePlacedModels();
  }
  function hitLootWithArrow(shot,attacker){
    for(const box of ctx.placedModels){
      const {alive,interactable,obstacle}=box.userData;
      if(!alive||!interactable||!obstacle)continue;
      if(Math.abs(shot.to.x-box.position.x)<=obstacle.halfX&&
         Math.abs(shot.to.z-box.position.z)<=obstacle.halfZ){
        damageLootBox(box,attacker,shot.damage);
        return true;
      }
    }
    return false;
  }
  function updatePlayerCharges(dt,companies,enemies){
    const boxes=placedObstacleBounds();
    for(const company of companies){
      const horde=ctx.ensureCompanyAnchor(company.groupIndex);
      if((horde.moving&&!horde.commandTargetHorde)||horde.lootTarget?.userData.alive)continue;
      horde.chargeCooldown=Math.max(0,(horde.chargeCooldown??0)-dt);
      let charger=company.soldiers.find(unit=>unit.userData.alive&&unit.userData.charge);
      if(!charger&&horde.chargeCooldown===0){
        let target=null,best=ctx.chChargeDistance**2;
        for(const unit of company.soldiers){
          if(!unit.userData.alive||unit.userData.lockedTarget||unit.userData.rejoining)continue;
          if(unit.userData.regroupAfterCharge){
            if(unit.position.distanceToSquared(centers.get(company.groupIndex))>(ctx.CH_ROAM_RADIUS*.6)**2)continue;
            unit.userData.regroupAfterCharge=false;
          }
          for(const ally of enemies){const d=unit.position.distanceToSquared(ally.position);if(ally.userData.alive&&supported(unit,ally,true)&&d>=Math.min(2.5,ctx.chChargeDistance*.5)**2&&d<=best){best=d;target=ally;charger=unit}}
        }
        if(charger&&target){
          const data=charger.userData,direction=target.position.clone().sub(charger.position).setY(0).normalize();
          const distance=Math.sqrt(best);
          data.charge={phase:"windup",target,timer:ctx.blueprints.chargeWindup,direction,distance,
            travelled:0,elapsed:0,duration:Math.max(.12,distance/ctx.chChargeSpeed)};
          data.hordeTravel=false;data.velocity.set(0,0,0);
        }
      }
      if(!charger)continue;
      const unit=charger,data=unit.userData,charge=data.charge;
      if(charge.phase==="windup"){
        data.velocity.set(0,0,0);turnSoldier(unit,Math.atan2(charge.direction.x,charge.direction.z),dt);
        if((charge.timer-=dt)<=0){
          const target=charge.target;
          if(!target.userData.alive||!enemies.includes(target)||!supported(unit,target,true)||
              unit.position.distanceToSquared(target.position)>ctx.chChargeDistance**2){
            data.charge=null;horde.chargeCooldown=ctx.chChargeDelay;continue;
          }
          charge.direction.copy(target.position).sub(unit.position).setY(0);
          charge.distance=charge.direction.length();
          charge.direction.normalize();
          charge.duration=Math.max(.12,charge.distance/ctx.chChargeSpeed);
          charge.phase="dash";data.attackAnim=1;
        }
      }else if(charge.phase==="dash"){
        charge.elapsed=Math.min(charge.duration,charge.elapsed+dt);
        const t=charge.elapsed/charge.duration,eased=1-Math.pow(1-t,3);
        const distance=Math.max(0,charge.distance*eased-charge.travelled),start=unit.position.clone(),end=start.clone().addScaledVector(charge.direction,distance);
        const impact=chargeImpact(start,end,enemies.filter(a=>a.userData.alive).map(actor=>({x:actor.position.x,z:actor.position.z,actor})),boxes,.5);
        unit.position.lerpVectors(start,end,impact.fraction);charge.travelled+=distance*impact.fraction;
        if(impact.actor)ctx.dealDamage(unit,impact.actor);
        if(impact.blocked||impact.actor||t>=1){charge.phase="recover";charge.timer=ctx.blueprints.chargeRecovery;data.velocity.set(0,0,0)}
      }else{
        data.velocity.set(0,0,0);
        if((charge.timer-=dt)<=0){
          data.charge=null;horde.chargeCooldown=ctx.chChargeDelay;
          data.regroupAfterCharge=true;data.roamTarget=null;
        }
      }
    }
  }
  function orderCompany(anchor,members,cell,startCenter,pickup,point,lootOrder){
    const collector=pickup?(nearestInjured(members,point)??members.reduce((best,unit)=>!best||unit.position.distanceToSquared(point)<best.position.distanceToSquared(point)?unit:best,null)):null;
    const direction=new THREE.Vector3(cell.x,ctx.GROUND_Y,cell.z).sub(startCenter).setY(0);
    if(direction.lengthSq()>.001)anchor.forward.copy(direction.normalize());
    anchor.position.set(cell.x,ctx.GROUND_Y,cell.z);anchor.moving=true;
    for(const member of members){
      const foe=member.userData.lockedTarget;
      if(foe?.userData.lockedTarget===member)resetDuel(foe);
      resetDuel(member);
      if(member.userData.charge){member.userData.charge=null;anchor.chargeCooldown=ctx.chChargeDelay}
      member.userData.regroupAfterCharge=false;member.userData.roamTarget=null;
      if(lootOrder)member.userData.velocity.set(0,0,0);
      const offset=lootOrder?new THREE.Vector3():member.position.clone().sub(startCenter).setY(0);
      const maxOffset=Math.max(.3,Math.min(ctx.CH_ROAM_RADIUS-.2,1.4));
      if(offset.length()>maxOffset)offset.setLength(maxOffset);
      member.userData.orderOffset=member===collector?offset.set(0,0,0):offset;
      member.userData.orderPending=true;
    }
  }
  function orderLoot(anchor,members,target,startCenter){
    for(const member of members)if(member.userData.charge){
      member.userData.charge=null;
      member.userData.velocity.setScalar(0);
      anchor.chargeCooldown=ctx.chChargeDelay;
    }
    anchor.lootRoamCenter=startCenter.clone();
    anchor.commandTargetHorde=null;anchor.lootTarget=target;anchor.lootTeamTarget=null;anchor.lootTeam=[];anchor.position.copy(target.position);anchor.moving=true;
    for(const soldier of members){
      soldier.userData.regroupAfterCharge=false;soldier.userData.roamTarget=null;soldier.userData.orderOffset=null;
      soldier.userData.orderPending=true;soldier.userData.lootAttackCooldown=0;soldier.userData.lootSlam=null;
    }
  }
  function reserveLoot(companies){
    // Reserve the loot team before pairing the remaining soldiers for combat.
    for(const company of companies){
      const anchor=ctx.ensureCompanyAnchor(company.groupIndex),target=anchor.lootTarget;
      if(!target?.userData.alive)continue;
      if(anchor.lootTeamTarget!==target){anchor.lootTeamTarget=target;anchor.lootTeamSize=3+Math.floor(ctx.rand()*2);anchor.lootTeam=[]}
      anchor.lootTeam=anchor.lootTeam.filter(s=>s.userData.alive&&company.soldiers.includes(s)&&!s.userData.lockedTarget?.userData.alive);
      const candidates=company.soldiers.filter(s=>!anchor.lootTeam.includes(s)&&!s.userData.lockedTarget?.userData.alive)
        .sort((a,b)=>a.position.distanceToSquared(target.position)-b.position.distanceToSquared(target.position));
      while(anchor.lootTeam.length<anchor.lootTeamSize&&candidates.length)anchor.lootTeam.push(candidates.shift());
    }
  }
  function idleMotion(dt,idleSoldiers){
    const moveIdle=(soldier,allies,center,roamRadius)=>{
      if(soldier.userData.charge)return;
      if(soldier.userData.lockedTarget)moveSoldier(soldier,allies,soldier.position.clone(),0,dt);
      else{
        if(soldier.position.distanceToSquared(center)<=roamRadius**2)idleSoldiers.set(soldier,{center,roamRadius});
        moveSoldier(soldier,allies,roamDestination(soldier,center,roamRadius,dt),ctx.blueprints.idleSpeed,dt,true);
      }
    };
    return moveIdle;
  }
  function moveCompanies(companies,livingAllies,dt,moveIdle){
    for(const company of companies){
      const anchor=ctx.ensureCompanyAnchor(company.groupIndex);
      const soldiers=company.soldiers;
      if(anchor.commandTargetHorde){
        const targets=anchor.commandTargetHorde.soldiers.filter(soldier=>soldier.userData.alive&&soldier.visible);
        if(targets.length){
          anchor.position.copy(hordeCenter(targets,anchor.commandTargetHorde.position));
          anchor.moving=true;
          for(const soldier of soldiers){
            if(soldier.position.distanceToSquared(anchor.position)>ctx.CH_ROAM_RADIUS**2)soldier.userData.orderPending=true;
          }
        }
        else{anchor.commandTargetHorde=null;anchor.moving=false;for(const soldier of soldiers){soldier.userData.orderPending=false;soldier.userData.orderOffset=null}}
      }
      if(anchor.lootTarget?.userData.alive){
        const target=anchor.lootTarget;
        if(anchor.lootTeamTarget!==target){
          anchor.lootTeamTarget=target;
          anchor.lootTeamSize=3+Math.floor(ctx.rand()*2);
          anchor.lootTeam=[];
        }
        anchor.lootTeam=anchor.lootTeam.filter(soldier=>soldier.userData.alive&&soldiers.includes(soldier));
        const candidates=soldiers.filter(soldier=>!anchor.lootTeam.includes(soldier)&&!soldier.userData.lockedTarget?.userData.alive)
          .sort((a,b)=>a.position.distanceToSquared(target.position)-b.position.distanceToSquared(target.position));
        while(anchor.lootTeam.length<anchor.lootTeamSize&&candidates.length)anchor.lootTeam.push(candidates.shift());
        attackLootBox(target,anchor,anchor.lootTeam,livingAllies,dt);
        for(const soldier of soldiers){
          if(anchor.lootTeam.includes(soldier))continue;
          soldier.userData.orderPending=false;
          moveIdle(soldier,livingAllies,anchor.lootRoamCenter??soldier.position,ctx.CH_ROAM_RADIUS);
        }
      }else if(anchor.moving){
        for(const soldier of soldiers){
          if(!soldier.userData.alive)continue;
          let destination=anchor.position.clone().add(soldier.userData.orderOffset??new THREE.Vector3());
          if(soldier.userData.orderPending){
            const boxes=placedObstacleBounds(),clearance=Math.max(soldier.userData.collisionHalf.x,soldier.userData.collisionHalf.z)+.1;
            if(boxes.some(box=>pointInsideObstacle(destination,expandedObstacle(box,clearance)))){
              const endpoint=projectDestination(destination,boxes.map(box=>expandedObstacle(box,clearance)));
              if(endpoint)destination=new THREE.Vector3(endpoint.x,ctx.GROUND_Y,endpoint.z);
            }
          }
          if(soldier.userData.orderPending&&soldier.position.distanceToSquared(destination)<=.65**2){
            soldier.userData.orderPending=false;soldier.userData.orderOffset=null;
          }
          if(soldier.userData.orderPending)moveSoldier(soldier,livingAllies,destination,ctx.blueprints.orderSpeed,dt);
          else moveIdle(soldier,livingAllies,anchor.position,ctx.CH_ROAM_RADIUS);
        }
        if(!anchor.commandTargetHorde&&soldiers.every(soldier=>!soldier.userData.orderPending))anchor.moving=false;
      }else soldiers.forEach(soldier=>moveIdle(soldier,livingAllies,anchor.position,ctx.CH_ROAM_RADIUS));
      ctx.updateHordeRings(anchor,anchor.moving?mainBodyCenter(soldiers,anchor.position):anchor.position,soldiers.length>0);
    }
  }
  function collide(idleSoldiers){
    resolveCharacterCollisions();
    for(const [soldier,{center,roamRadius}] of idleSoldiers){
      const point=limitPointToRadius(soldier.position,center,roamRadius);
      soldier.position.x=point.x;soldier.position.z=point.z;
    }
    resolvePlacedModelCollisions();
    const shafts=permanentShafts();
    if(shafts.length)for(const unit of [...ctx.followers,...ctx.enemyUnits]){
      if(!unit.visible||!unit.userData.alive)continue;
      const start=unit.userData.shaftStepStart??unit.position;
      for(const shaft of shafts){
        const stop=stopAtGemShaft(start,unit.position,shaft,unit.userData.collisionHalf);
        if(!stop)continue;
        unit.position.x=stop.x;unit.position.z=stop.z;
        const velocity=unit.userData.velocity;
        if(velocity)velocity.set(stop.slide==="x"?velocity.x:0,0,stop.slide==="z"?velocity.z:0);
      }
    }
  }
  return {beginShaftStep,pointOnCircle,hordeCenter,mainBodyCenter,resetDuel,opposingSoldiers,assignEngagements,assignEnemyEngagements,turnSoldier,placedObstacleBounds,attackSpeedMultiplier,roamDestination,moveSoldier,attackLootBox,hitLootWithArrow,updatePlayerCharges,orderCompany,orderLoot,prepareCompanies,reserveLoot,idleMotion,moveCompanies,collide};
}
