import {arrowPoint} from "./arrow-projectile.js?v=1f3dd43c514d";
import {Vector3} from "./vendor/three.module.js";

const up=new Vector3(),back=new Vector3(),right=new Vector3(),ray=new Vector3(),delta=new Vector3();

// A tall arc towards the camera can start by travelling backwards on screen.
// Limit only the visible lift, keeping the simulation's eased progress and hit time.
export function visibleArrowPoint(shot,elapsed,camera,offset=0){
  const p=arrowPoint(shot,elapsed);
  p.y+=offset;
  const {from,to,arc}=shot;
  if(!arc||!(p.dx||p.dz))return p;
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  back.set(0,0,1).applyQuaternion(camera.quaternion);
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  ray.set(from.x,from.y+offset,from.z).sub(camera.position);
  const depth=ray.dot(back);
  if(depth>=-1e-6)return p;
  // Perspective derivative at the shooter, in camera-plane units.
  delta.set(p.dx,to.y-from.y,p.dz);
  delta.addScaledVector(ray,-delta.dot(back)/depth);
  const drop=-delta.dot(up),lift=up.y-back.y*ray.dot(up)/depth;
  if(drop<=0||lift<=0)return p;
  // Blend in the limit for oblique shots, leaving sideways volleys unaffected.
  const ratio=drop/Math.hypot(drop,delta.dot(right));
  const t=Math.min(1,ratio/.55);
  const limit=.86*drop/(4*lift);
  if(arc<=limit)return p;
  // Restore mid-flight height with a cubic lift u²(1-u). Its initial slope
  // is zero. Bounding the extra term by limit keeps the total lift concave,
  // so the shot can dive more steeply without turning back at release.
  const blend=t*t*(3-2*t);
  const reduction=arc-limit;
  const extra=Math.min(limit,2*reduction);
  const u=Math.abs(p.dx)>Math.abs(p.dz)?(p.x-from.x)/p.dx:(p.z-from.z)/p.dz;
  p.y+=4*blend*u*(1-u)*(extra*u-reduction);
  p.dy+=4*blend*(extra*u*(2-3*u)-reduction*(1-2*u));
  return p;
}
