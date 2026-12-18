export const BOMB_KEY="builtin:bomb";
export const bombDefaults={
  bombRadius:3,bombBlastRadius:3,bombDamage:30,bombLocked:false,
  bombEffectSize:1,bombDebrisCount:10,bombSmokeCount:5,bombSmokeDuration:1
};
export const bombBounds={
  bombRadius:[.5,12],bombBlastRadius:[.5,24],bombDamage:[1,100],
  bombEffectSize:[.25,3],bombDebrisCount:[0,30],bombSmokeCount:[0,15],bombSmokeDuration:[.25,4]
};

const distanceSquared=(a,b)=>(a.position.x-b.position.x)**2+(a.position.z-b.position.z)**2;
const living=unit=>unit.userData.alive&&unit.userData.hp>0;

// Only a soldier in the inner circle can set off the bomb. Everyone in
// the blast circle takes the same damage on that simulation step.
export function triggerBomb(model,soldiers,settings,damage){
  const data=model.userData;
  if(data.placedModelKey!==BOMB_KEY||!data.alive)return false;
  const triggerSquared=settings.bombRadius**2;
  if(!soldiers.some(s=>living(s)&&distanceSquared(s,model)<=triggerSquared))return false;
  data.alive=false;
  const blastSquared=Math.max(settings.bombRadius,settings.bombBlastRadius??settings.bombRadius)**2;
  for(const soldier of soldiers){
    if(living(soldier)&&distanceSquared(soldier,model)<=blastSquared)damage(model,soldier,settings.bombDamage);
  }
  return true;
}
