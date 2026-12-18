// An EN horde can follow an orange signal, but only identifies it inside its ring.
const distance2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
export function needsHealth(soldiers){
  return soldiers.some(({userData:d})=>d.alive&&d.hp>0&&d.hp<d.maxHp);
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

export function chooseObjective(horde,signals,radius,busy){
  if(busy)return null;
  const injured=needsHealth(horde.soldiers);
  const previous=horde.objective?.source;
  const checked=horde.checkedSignals??=new WeakSet();
  let health=null,unknown=null,box=null;
  for(const {source,position} of signals){
    if(source===horde||source.userData?.alive===false)continue;
    const d=distance2(horde.position,position);
    if(d<=radius*radius){
      if(source.userData?.healthPickup){
        if(injured&&(!health||d<health.distance))health={kind:"health",source,position,distance:d};
      }else{
        checked.add(source);
        if(source.userData?.interactable&&horde.roamDestination&&
          (!box||source===previous||(box.source!==previous&&d<box.distance))){
          box={kind:"loot",source,position,distance:d};
        }
      }
    }else if(injured&&!checked.has(source)&&
      (!unknown||source===previous||(unknown.source!==previous&&d<unknown.distance))){
      unknown={kind:"investigate",source,position,distance:d};
    }
  }
  return health??unknown??box;
}
