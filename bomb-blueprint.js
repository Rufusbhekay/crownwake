import {arrowPoint} from "./arrow-projectile.js?v=506bbadb0b68";

export const BOMB_KEY="builtin:bomb";
export const bombDefaults={
  bombFuseEnabled:true,bombFuseDuration:3.5,bombSparkCount:5,bombSparkSize:1,bombSparkIntensity:1,bombSparkColor:0xff972d,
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

// The shell is a unit sphere. Match the blueprint and placement scale,
// excluding the fuse, debug rings and particles from the direct-hit area.
function hitsShell(data,settings,dx,dz){
  const rx=data.visual?.scale.x??(settings.bombSizeX??6)/6;
  const rz=data.visual?.scale.z??(settings.bombSizeZ??6)/6;
  return (dx/rx)**2+(dz/rz)**2<=1;
}

// Sweep the arrow between simulation samples in unit-sphere space. The
// shell rests on the floor, independent of decorative spin and bob.
export function crossesBombShell(model,settings,shot,elapsed,step){
  if(elapsed<shot.delay||elapsed-step>=shot.delay+shot.duration)return false;
  const scale=model.userData.visual?.scale;
  const ry=scale?.y??(settings.bombSizeY??6)/6;
  const p=model.position,cy=(p.y??0)+ry;
  const end=arrowPoint(shot,elapsed);
  const start=arrowPoint(shot,elapsed-step);
  if(Math.min(start.y,end.y)>cy+ry)return false;
  const rx=scale?.x??(settings.bombSizeX??6)/6;
  const rz=scale?.z??(settings.bombSizeZ??6)/6;
  const x=(start.x-p.x)/rx,y=(start.y-cy)/ry,z=(start.z-p.z)/rz;
  const dx=(end.x-start.x)/rx,dy=(end.y-start.y)/ry,dz=(end.z-start.z)/rz;
  const length2=dx*dx+dy*dy+dz*dz;
  const t=length2?Math.max(0,Math.min(1,-(x*dx+y*dy+z*dz)/length2)):0;
  return (x+t*dx)**2+(y+t*dy)**2+(z+t*dz)**2<=1;
}

// Return true only for an explosion. A near miss starts the normal fuse
// without spending another simulation tick or resetting an existing fuse.
export function triggerBomb(model,soldiers,settings,damage,dt,impact){
  const data=model.userData;
  if((data.placedModelKey!==BOMB_KEY&&!data.armedDynamite)||!data.alive)return false;
  const radius2=settings.bombRadius**2;
  if(impact){
    const dx=impact.x-model.position.x,dz=impact.z-model.position.z;
    if(!hitsShell(data,settings,dx,dz)){
      if(!(dx*dx+dz*dz<=radius2)||data.fuseLeft!=null)return false;
      if(settings.bombFuseEnabled!==false){
        data.fuseLeft=data.fuseDuration=settings.bombFuseDuration??bombDefaults.bombFuseDuration;
        return false;
      }
    }
  }else if(data.fuseLeft==null){
    if(!soldiers.some(s=>living(s)&&distanceSquared(s,model)<=radius2))return false;
    if(dt!==undefined&&settings.bombFuseEnabled!==false){
      data.fuseLeft=data.fuseDuration=settings.bombFuseDuration??bombDefaults.bombFuseDuration;
      return false;
    }
  }else{
    data.fuseLeft-=dt??0;
    if(data.fuseLeft>1e-8)return false;
  }
  delete data.fuseLeft;
  delete data.fuseDuration;
  data.alive=false;
  const blastSquared=Math.max(settings.bombRadius,settings.bombBlastRadius??settings.bombRadius)**2;
  for(const soldier of soldiers){
    if(living(soldier)&&distanceSquared(soldier,model)<=blastSquared)damage(model,soldier,settings.bombDamage,settings.bombPushback??bombDefaults.bombPushback);
  }
  return true;
}
