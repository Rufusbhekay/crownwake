export const REFILL_KEY="builtin:arrow-refill";
import { BOMB_KEY } from "./bomb-blueprint.js?v=67a30a02ab58";

export const HEALTH_KEY="builtin:health-v2";
export const SHIELD_KEY="builtin:shield-v9";
export const INVINCIBLE_KEY="builtin:invincibility-canister";
export const ENERGY_KEY="builtin:energy-can";
import { COIN_KEY } from "./coin-blueprint.js?v=5ec18207f318";
export { COIN_KEY };
export const SQUARE_KEY="builtin:square-box";
export const TALL_KEY="builtin:tall-box";
export const COIN_CRATE_KEY="builtin:coin-crate";
export const coinCrateHealth=(base,settings)=>base*(settings.coinCrateMultiplier??12);
export const CRATE_KEY="builtin:vented-crate";

// Preserve the old total using its saved tall-box percentage on the first load.
export function migrateBoxCounts(settings,saved){
  if(saved.squareCount!==undefined||saved.tallCount!==undefined||!Number.isInteger(saved.lootBoxCount))return;
  const chance=Number.isFinite(saved.tallChance)?saved.tallChance:50;
  settings.tallCount=Math.round(saved.lootBoxCount*chance/100);
  settings.squareCount=saved.lootBoxCount-settings.tallCount;
}

export function spawnCategory(data){
  if(!data.alive||data.fromTallBox||data.placedModelKey===COIN_CRATE_KEY)return null;
  if(data.placedModelKey===BOMB_KEY)return BOMB_KEY;
  if(data.dynamitePickup)return data.placedModelKey;
  if(data.invinciblePickup)return INVINCIBLE_KEY;
  if(data.refillPickup)return REFILL_KEY;
  if(data.energyPickup)return ENERGY_KEY;
  if(data.coinPickup)return COIN_KEY;
  if(data.healthPickup)return HEALTH_KEY;
  if(data.shieldPickup)return SHIELD_KEY;
  if(!data.interactable)return null;
  return data.placedModelKey===TALL_KEY?TALL_KEY:data.placedModelKey===CRATE_KEY?CRATE_KEY:SQUARE_KEY;
}

export function nearestInjured(soldiers,point,radius=Infinity){
  let nearest=null,best=radius*radius;
  for(const soldier of soldiers){
    const {alive,hp,maxHp}=soldier.userData;
    if(!alive||hp<=0||hp>=maxHp)continue;
    const distance=(soldier.position.x-point.x)**2+(soldier.position.z-point.z)**2;
    if(distance<=best&&(!nearest||distance<best)){nearest=soldier;best=distance}
  }
  return nearest;
}

// CH companies share a team; unrelated EN hordes remain opponents.
function groupKey(unit){
  const data=unit.userData;
  return data.matchTeam??(data.faction==="player"?"player":(data.horde??unit));
}

export function pickupEffectOwner(unit,playerEffects){
  return unit.userData.faction==="player"?playerEffects:unit.userData.horde;
}
export function isInvincible(unit,playerEffects,now){return now<(pickupEffectOwner(unit,playerEffects)?.invincibleUntil??0)}
export function applySpeedPickup(unit,playerEffects,now,duration){
  const owner=pickupEffectOwner(unit,playerEffects);
  if(!owner)return false;
  owner.energyUntil=now+duration;owner.energyPickupAt=now;
  return true;
}

export function collectHealth(pickup,soldiers,{healAmount,pickupRadius},onHeal){
  if(!pickup.userData.alive)return null;
  const injured=new Set();
  for(const soldier of soldiers){
    const d=soldier.userData;
    if(d.alive&&d.hp>0&&d.hp<d.maxHp)injured.add(groupKey(soldier));
  }
  if(!injured.size)return null;
  let collector=null,best=pickupRadius**2;
  for(const soldier of soldiers){
    if(!soldier.userData.alive||soldier.userData.hp<=0||!injured.has(groupKey(soldier)))continue;
    const distance=(soldier.position.x-pickup.position.x)**2+(soldier.position.z-pickup.position.z)**2;
    if(distance<=best&&(!collector||distance<best)){collector=soldier;best=distance}
  }
  if(!collector)return null;
  const group=groupKey(collector);
  for(const soldier of soldiers){
    const d=soldier.userData;
    if(!d.alive||d.hp<=0||d.hp>=d.maxHp||groupKey(soldier)!==group)continue;
    const previousHp=d.hp;
    d.hp=Math.min(d.maxHp,d.hp+healAmount);
    onHeal?.(soldier,previousHp);
  }
  pickup.userData.alive=false;
  return collector;
}

// Track each missing item separately, including the initial population.
export function scheduleSpawns(state,missing,now,min,max,random){
  const queue=state.queue;
  if(state.min!==min||state.max!==max){
    queue.length=0;state.min=min;state.max=max;
  }
  if(queue.length>missing)queue.length=missing;
  if(queue.length<missing){
    while(queue.length<missing)queue.push(now+min+random()*(max-min));
    queue.sort((a,b)=>a-b);
  }
  return queue.length>0&&queue[0]<=now;
}

export function collectShield(pickup,soldiers,{shieldAmount,pickupRadius},onShield){
 if(!pickup.userData.alive)return null;
 let collector=null,best=pickupRadius**2;
 const eligible=new Set(soldiers.filter(s=>s.userData.alive&&s.userData.hp>0&&(s.userData.shield??0)<s.userData.maxHp).map(groupKey));
 for(const s of soldiers){if(!s.userData.alive||s.userData.hp<=0||!eligible.has(groupKey(s)))continue;
   const d=(s.position.x-pickup.position.x)**2+(s.position.z-pickup.position.z)**2;
   if(d<=best){collector=s;best=d}
 }
 if(!collector)return null;
 for(const s of soldiers){const d=s.userData;if(d.alive&&d.hp>0&&groupKey(s)===groupKey(collector)){const previous=d.shield??0;d.shield=Math.min(d.maxHp,previous+shieldAmount);if(d.shield>previous)onShield?.(s,previous)}}
 pickup.userData.alive=false;return collector;
}
export function absorbShieldDamage(shield,damage){
 const absorbed=Math.min(Math.max(0,shield||0),Math.max(0,damage));
 return {shield:Math.max(0,(shield||0)-absorbed),healthDamage:Math.max(0,damage-absorbed)};
}
