import {equippedWeapon,weaponSettings,weaponStock} from "./weapon-profile.js?v=b90f027ab484";
import {triggerBomb,crossesBombShell} from "./bomb-blueprint.js?v=0575f05c0a87";
import {collectHealth,collectShield,applySpeedPickup} from "./pickup-blueprints.js?v=95216a0e1b21";
import {Vector3} from "./vendor/three.module.js";
import {soldierLogic,SOLDIER_STEP,applySoldierHit} from "./soldier-logic.js?v=c32c8c98ed4d";
import {actorCollisionProfile,DUEL_PHASE} from "./sim-runtime-20260724g.js?v=464e77181478";
import {clearLootAssignment,isAssignedLootAttacker} from "./loot-interaction.js?v=3c3c3815cb86";

// Keep network coordinates (tenths) and the relay clock (10 Hz) at the boundary.
// Stable actors retain path, turn, velocity and attack state between commands.
import {clampBattlefield,multiplayerBounds} from "./map-window.js?v=5e53faee3176";
export function matchSoldiers(game,rand,breakBox,remove,burst,dropCoin,shaftObstacles=[]){
  const bounds=game.bounds??multiplayerBounds;
  const cfg=game.campaign,weapon=equippedWeapon(cfg),stock=weaponStock(weapon),weaponCfg=cfg&&weaponSettings(cfg,weapon),anchors=new Map(),actors=new WeakMap(),models=new WeakMap();
  const point=p=>new Vector3(p.x/10,0,p.z/10);
  const noop=()=>{};
  const ctx={
    GROUND_Y:0,CH_ROAM_RADIUS:cfg.chRoam??2.6,CH_ATTACK_RADIUS:cfg.attack??4,
    chChargeSpeed:cfg.chChargeSpeed??16,chChargeDelay:cfg.chChargeDelay??0,chChargeDistance:cfg.chChargeDistance??5,
    soldierSettings:{chRoamSpeed:cfg.chRoamSpeed??1},blueprints:cfg,
    navigationObstacles:shaftObstacles,companyAnchors:anchors,ensureCompanyAnchor:i=>anchors.get(i),rand,
    showActorHealth:noop,spawnBoxHitDebris:(box,attacker)=>{box.item.attacker=attacker.id;if(box.item.kind==='coinCrate')dropCoin(box.item,attacker.owner)},savePlacedModels:noop,updateHordeRings:noop,
    destroyLootBox:(box,actor)=>{box.userData.alive=false;breakBox(actor.owner,box.item)},
    opposing:(a,b)=>a.owner!==b.owner,
    busy(s){
      const a=anchors.get(s.owner.i);
      return isAssignedLootAttacker(a,s)||s.userData.orderPending&&!a.seekingGem&&!a.commandTargetHorde&&!a.lootTarget;
    },
    dealDamage(a,b){
      const d=b.userData;
      if(!a.userData.alive||!d.alive||ctx.totalTime<d.effects.invincibleUntil)return false;
      applySoldierHit(a,b,a.userData.attack);
      a.userData.attackAnim=1;
      Object.assign(b.record,{hitBy:a.owner.i,hitAt:game.tick,hurt:game.tick});
      if(d.hp<=0){d.alive=false;d.velocity.setScalar(0)}
      return true;
    }
  };
  const sim=soldierLogic(ctx);
  function actor(s,u){
    if(!actors.has(s)){
      actors.set(s,{id:s.id,record:s,owner:u,visible:true,position:point(s),rotation:{y:0},scale:new Vector3(1,1,1),
        userData:{matchTeam:u.i,alive:true,companyId:u.i,faction:"player",horde:u,attack:u.damage,stats:u.stats,effects:{},
          velocity:new Vector3(),collisionHalf:actorCollisionProfile("soldier"),maxHp:s.maxHp}});
    }
    const a=actors.get(s);
    a.position.copy(point(s));
    Object.assign(a.userData,{hp:s.hp,shield:s.shield,alive:s.hp>0});
    Object.assign(a.userData.effects,{energyUntil:u.energyUntil/10,invincibleUntil:u.invincibleUntil/10});
    return a;
  }
  function model(b){
    if(!models.has(b)||models.get(b).id!==b.id)models.set(b,{id:b.id,item:b,position:point(b),
      userData:{automaticLoot:true,interactable:true,obstacle:{halfX:.8,halfZ:.8}}});
    const m=models.get(b);
    if(b.kind==='coinCrate'){
      m.userData.obstacle.halfX=1.265*(cfg.squareSizeX??6)/6*(cfg.coinCrateSize??100)/100;
      m.userData.obstacle.halfZ=.88*(cfg.squareSizeZ??6)/6*(cfg.coinCrateSize??100)/100;
    }
    Object.assign(m.userData,{hp:b.hp,alive:b.alive});
    return m;
  }
  // Check the same world-space pickup radii after every movement step. A dash
  // may traverse a small trigger completely between two relay messages.
  function interact(soldiers,now,landing){
    const tick=game.tick;
    for(const kind of ["bomb","health","shield","speed","invincible","refill"]){
      for(const b of game.items){
        if(!b.alive||b.kind!==kind||now<b.collectAt)continue;
        const model={position:point(b),userData:b};
        if(kind==="bomb"){
          const damage=(source,a,amount,push)=>{
            if(now<a.userData.effects.invincibleUntil)return;
            applySoldierHit(source,a,amount,push);
            a.userData.alive=a.userData.hp>0;
            a.record.hurt=tick;
          };
          const direct=game.arrows.find(a=>!a.hitBomb&&crossesBombShell(model,cfg,a,now+SOLDIER_STEP-a.born/10,SOLDIER_STEP));
          const shot=direct??landing?.find(a=>!a.hitBomb&&triggerBomb(model,soldiers,cfg,damage,0,a.to));
          if(direct)triggerBomb(model,soldiers,cfg,damage,0,model.position);
          if(shot)shot.hitBomb=true;
          else if(!triggerBomb(model,soldiers,cfg,damage,SOLDIER_STEP))continue;
          burst(b,"bomb");
        }else if(kind==="refill"){
          const collector=soldiers.find(s=>s.userData.alive&&(s.owner[stock]??0)<(s.owner.bot?weaponCfg.enStartingArrows:weaponCfg.startingArrows)&&s.position.distanceToSquared(model.position)<=cfg.refillRadius**2);
          if(!collector)continue;
          collector.owner[stock]=Math.min(collector.owner.bot?weaponCfg.enStartingArrows:weaponCfg.startingArrows,(collector.owner[stock]??0)+weaponCfg.arrowsPerPickup);
        }else if(kind==="health"||kind==="shield"){
          const collect=kind==="health"?collectHealth:collectShield;
          if(!collect(model,soldiers,cfg,a=>{a.record[kind+"At"]=tick}))continue;
        }else{
          const radius=kind==="speed"?cfg.energyRadius:cfg.invincibleRadius;
          const a=soldiers.find(s=>s.userData.alive&&s.position.distanceToSquared(model.position)<=radius**2);
          if(!a)continue;
          const owner=a.owner;
          if(kind==="speed")applySpeedPickup(a,owner,now*10,cfg.energyDuration*10);
          else owner.invincibleUntil=(now+cfg.invincibleDuration)*10;
          for(const s of soldiers)if(s.owner===owner){
            s.userData.effects.energyUntil=owner.energyUntil/10;
            s.userData.effects.invincibleUntil=owner.invincibleUntil/10;
          }
        }
        remove(b);
      }
    }
  }
  return {advance};
  function advance(living,boxes,moves,landing){
    const companies=living.map(u=>{
      const soldiers=u.members.map(s=>actor(s,u));
      if(!anchors.has(u.i)||anchors.get(u.i).generation!==u.generation){
        anchors.set(u.i,{position:point(u),forward:new Vector3(),generation:u.generation});
      }
      const anchor=anchors.get(u.i);
      anchor.soldiers=soldiers;
      if(anchor.lootTarget&&!anchor.lootTarget.userData.alive){clearLootAssignment(anchor,soldiers);anchor.moving=false}
      return {groupIndex:u.i,soldiers};
    });
    const soldiers=companies.flatMap(c=>c.soldiers),active=new Set(soldiers);
    for(const a of active)if(a.userData.lockedTarget&&!active.has(a.userData.lockedTarget))sim.resetDuel(a);
    for(const [i,a] of anchors)if(!living.some(u=>u.i===i))a.soldiers=[];
    ctx.followers=companies[0]?.soldiers??[];ctx.enemyUnits=companies.slice(1).flatMap(c=>c.soldiers);
    const rivals=companies.map(c=>soldiers.filter(s=>s.owner.i!==c.groupIndex));
    const later=companies.map((_,i)=>companies.slice(i+1).flatMap(c=>c.soldiers));
    ctx.placedModels=boxes.map(model);ctx.obstacleRevision=boxes.map(b=>b.id).join(",");
    for(const u of living){
      if(!u.bot&&!u.target&&moves.some(m=>m[1]===u.i&&m[4]===2)){
        const anchor=anchors.get(u.i);
        clearLootAssignment(anchor,anchor.soldiers);
        anchor.moving=false;
        anchor.commandTargetHorde=null;
        continue;
      }
      if(!moves.some(m=>m[1]===u.i)||!u.target)continue;
      const a=anchors.get(u.i),goal=u.target,center=sim.hordeCenter(a.soldiers,a.position);
      const loot=!!a.lootTarget;
      clearLootAssignment(a,a.soldiers);
      a.commandTargetHorde=null;
      a.seekingGem=u.bot&&goal.kind==="gem";
      if(goal.box){goal.clicked=game.tick;sim.orderLoot(a,a.soldiers,model(goal),center)}
      else{
        const p=clampBattlefield(point(goal),bounds);
        sim.orderCompany(a,a.soldiers,p,center,!!goal.kind,p,loot);
        if(goal.members)a.commandTargetHorde=anchors.get(goal.i);
      }
    }
    const dt=SOLDIER_STEP;
    for(const a of active){
      const samples=a.record.motion??=new Float64Array(28);
      samples[0]=a.position.x;samples[1]=a.position.z;samples[2]=a.rotation.y;samples[3]=0;
    }
    for(let frame=0;frame<6;frame++){
      ctx.totalTime=(game.tick-1)/10+frame*dt;
      sim.beginShaftStep();
      const idle=new Map(),moveIdle=sim.idleMotion(dt,idle);
      sim.prepareCompanies(companies);
      sim.reserveLoot(companies);
      companies.forEach((c,i)=>sim.updatePlayerCharges(dt,[c],rivals[i]));
      companies.forEach((c,i)=>{if(later[i].length)sim.assignEngagements(c.soldiers,later[i])});
      for(const c of companies)sim.moveCompanies([c],c.soldiers,dt,moveIdle);
      sim.collide(idle);
      for(const actor of active)clampBattlefield(actor.position,bounds);
      interact(soldiers,ctx.totalTime,frame===5?landing:null);
      if(frame===5&&landing)for(const shot of landing){
        if(shot.hitBomb)continue;
        const owner=game.units[shot.attacker];
        if(sim.hitLootWithArrow(shot,{owner,id:shot.shooterId}))shot.hitBox=true;
      }
      for(const a of active){
        const d=a.userData,samples=a.record.motion,k=(frame+1)*4;
        samples[k]=a.position.x;samples[k+1]=a.position.z;samples[k+2]=a.rotation.y;
        samples[k+3]=Number(d.charge?.phase==="dash"||d.duelPhase===DUEL_PHASE.LUNGE);
      }
      for(const m of ctx.placedModels)if(m.item.hp!==m.userData.hp){
        m.item.hp=m.userData.hp;m.item.hit=game.tick;
        if(!m.userData.alive){
          for(const a of anchors.values())if(a.lootTarget===m){clearLootAssignment(a,a.soldiers);a.moving=false}
          ctx.placedModels=ctx.placedModels.filter(b=>b!==m);ctx.obstacleRevision+="!";
        }
      }
    }
    for(const a of active){
      const d=a.userData,s=a.record;
      if(d.attackAnim){s.strike=game.tick;d.attackAnim=0}
      Object.assign(s,{x:a.position.x*10,z:a.position.z*10,yaw:a.rotation.y,hp:d.hp,alive:d.alive,shield:d.shield,
        phase:d.duelPhase,locked:d.lockedTarget?.id,job:isAssignedLootAttacker(anchors.get(a.owner.i),a)?anchors.get(a.owner.i).lootTarget.id:undefined});
    }
    for(const u of living){
      const a=anchors.get(u.i),center=sim.hordeCenter(a.soldiers,a.position);
      u.x=center.x*10;u.z=center.z*10;
      if(!a.moving&&!a.lootTarget){u.target=null;u.x=a.position.x*10;u.z=a.position.z*10}
    }
  };
}
