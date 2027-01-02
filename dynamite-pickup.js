export const DYNAMITE_KEY="builtin:dynamite";
export const dynamiteDefaults={
  dynamiteCount:0,dynamiteDelay:8,dynamiteSize:1,dynamiteRadius:1.5,
  dynamiteFuse:3.5,dynamiteBlast:3,dynamiteDamage:30,dynamitePushback:2.25
};
export const dynamiteBounds={
  dynamiteCount:[0,10],dynamiteDelay:[1,60],dynamiteSize:[.25,3],dynamiteRadius:[.5,6],
  dynamiteFuse:[.5,10],dynamiteBlast:[.5,12],dynamiteDamage:[1,100],dynamitePushback:[0,10]
};
export function armDynamite(data,b){
  if(!data.alive||!data.dynamitePickup||data.armedDynamite)return false;
  data.dynamitePickup=false;
  data.automaticLoot=true;
  data.armedDynamite={
    bombRadius:b.dynamiteBlast,bombBlastRadius:b.dynamiteBlast,
    bombDamage:b.dynamiteDamage,bombPushback:b.dynamitePushback
  };
  data.fuseDuration=data.fuseLeft=b.dynamiteFuse;
  return true;
}
