export const BOMB_KEY="builtin:bomb";
export const bombDefaults={
  bombFuseEnabled:true,bombFuseDuration:3.5,bombSparkCount:5,bombSparkSize:1,bombSparkIntensity:1,bombSparkColor:0xff972d,bombWarningFlash:true,
  bombRadius:3,bombBlastRadius:3,bombDamage:30,bombPushback:2.25,bombShake:3,bombLocked:false,bombDebugRings:true,bombRingThickness:.04,
  bombCount:0,bombDelayMin:5,bombDelayMax:10,
  bombEffectSize:1,bombDebrisSize:1,bombDebrisCount:10,bombSmokeCount:5,bombSmokeDuration:1
};
export const bombBounds={
  bombFuseDuration:[.5,10],bombSparkCount:[0,8],bombSparkSize:[.25,3],bombSparkIntensity:[0,2],bombSparkColor:[0,0xffffff],
  bombRadius:[.5,12],bombBlastRadius:[.5,24],bombDamage:[1,100],bombPushback:[0,10],bombShake:[0,10],bombRingThickness:[.01,.3],
  bombCount:[0,10],bombDelayMin:[0,59],bombDelayMax:[1,60],
  bombEffectSize:[.25,9],bombDebrisSize:[.25,3],bombDebrisCount:[0,30],bombSmokeCount:[0,15],bombSmokeDuration:[.25,4]
};

// Screen-space kick with a fast decay. Never feed it back into camera tracking.
export function bombShakeOffset(age,strength,shortSide){
  const duration=.3;
  if(age<0||age>=duration||strength<=0)return null;
  const amplitude=Math.min(1.6,shortSide*.002)*strength*(1-age/duration)**2;
  return {
    x:amplitude*Math.cos(age*2*Math.PI*15),
    y:amplitude*.65*Math.cos(age*2*Math.PI*11+.6)
  };
}

const distanceSquared=(a,b)=>(a.position.x-b.position.x)**2+(a.position.z-b.position.z)**2;
const living=unit=>unit.userData.alive&&unit.userData.hp>0;

// Only a soldier in the inner circle can set off the bomb. Everyone in
// the blast circle takes the same damage on that simulation step.
export function triggerBomb(model,soldiers,settings,damage,dt){
  const data=model.userData;
  if(data.placedModelKey!==BOMB_KEY||!data.alive)return false;
  if(data.fuseLeft==null){
    const triggerSquared=settings.bombRadius**2;
    if(!soldiers.some(s=>living(s)&&distanceSquared(s,model)<=triggerSquared))return false;
    // Untimed callers resolve an immediate blast. Gameplay supplies simulation seconds.
    if(dt!==undefined&&settings.bombFuseEnabled!==false){
      data.fuseLeft=data.fuseDuration=settings.bombFuseDuration??bombDefaults.bombFuseDuration;
      return false;
    }
  }else{
    data.fuseLeft-=dt??0;
    if(data.fuseLeft>1e-8)return false;
    delete data.fuseLeft;
    delete data.fuseDuration;
  }
  data.alive=false;
  const blastSquared=Math.max(settings.bombRadius,settings.bombBlastRadius??settings.bombRadius)**2;
  for(const soldier of soldiers){
    if(living(soldier)&&distanceSquared(soldier,model)<=blastSquared)damage(model,soldier,settings.bombDamage,settings.bombPushback??bombDefaults.bombPushback);
  }
  return true;
}
