export const HEALTH_KEY="builtin:health-v2";
export const SQUARE_KEY="builtin:square-box";
export const TALL_KEY="builtin:tall-box";

// Preserve the old total using its saved tall-box percentage on the first load.
export function migrateBoxCounts(settings,saved){
  if(saved.squareCount!==undefined||saved.tallCount!==undefined||!Number.isInteger(saved.lootBoxCount))return;
  const chance=Number.isFinite(saved.tallChance)?saved.tallChance:50;
  settings.tallCount=Math.round(saved.lootBoxCount*chance/100);
  settings.squareCount=saved.lootBoxCount-settings.tallCount;
}

export function spawnCategory(data){
  if(!data.alive||data.fromTallBox)return null;
  if(data.healthPickup)return HEALTH_KEY;
  if(!data.interactable)return null;
  return data.placedModelKey===TALL_KEY?TALL_KEY:SQUARE_KEY;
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

// CH companies have numeric IDs. EN membership is defined by the horde object,
// since unrelated hordes can share a faction or a color.
function groupKey(unit){
  const data=unit.userData;
  return data.faction==="player"?(data.companyId??0):(data.horde??unit);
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
