import {arrowPoint,arrowDefaults} from "./arrow-projectile.js?v=1f3dd43c514d";
import {Vector3} from "./vendor/three.module.js";

const up=new Vector3(),back=new Vector3(),right=new Vector3(),ray=new Vector3(),delta=new Vector3();

// Apply the speed curve to distance on screen. A world-space speed curve
// alone looks reversed as the arrow dives towards the camera.
const steps=64,lengths=new Float64Array(steps+1);
function screenProgress(t,x,y,liftX,liftY,depth,travel,h,k){
  if(t<=0||t>=1)return t;
  let px=0,py=0;
  for(let i=1;i<=steps;i++){
    const u=i/steps;
    const rise=4*u*(1-u)*(h+k*u);
    const z=depth+travel*u+back.y*rise;
    if(z>=-1e-5)return t;
    const nx=(x*u+liftX*rise)/z,ny=(y*u+liftY*rise)/z;
    lengths[i]=lengths[i-1]+Math.hypot(nx-px,ny-py);
    px=nx;py=ny;
  }
  const target=t*lengths[steps];
  let lo=0,hi=steps;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(lengths[mid]<target)lo=mid;else hi=mid;
  }
  const span=lengths[hi]-lengths[lo];
  return span?(lo+(target-lengths[lo])/span)/steps:t;
}

// A tall arc towards the camera can start by travelling backwards on screen.
// Limit only the visible lift, preserving the simulation and hit time.
export function visibleArrowPoint(shot,elapsed,camera,offset=0){
  const p=arrowPoint(shot,elapsed);
  p.y+=offset;
  const {from,to,arc}=shot;
  if(!(p.dx||p.dz))return p;
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  back.set(0,0,1).applyQuaternion(camera.quaternion);
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  ray.set(from.x,from.y+offset,from.z).sub(camera.position);
  const depth=ray.dot(back);
  if(depth>=-1e-6)return p;
  // Perspective derivative at the shooter, in camera-plane units.
  delta.set(p.dx,to.y-from.y,p.dz);
  const travel=delta.dot(back);
  delta.addScaledVector(ray,-travel/depth);
  const drop=-delta.dot(up),lift=up.y-back.y*ray.dot(up)/depth;
  if(drop<=0||lift<=0)return p;
  // Blend in the limit for oblique shots, leaving sideways volleys unaffected.
  const ratio=drop/Math.hypot(drop,delta.dot(right));
  const t=Math.min(1,ratio/.55);
  const limit=.86*drop/(4*lift);

  // Restore mid-flight height with a cubic lift u²(1-u). Its initial slope
  // is zero. Bounding the extra term by limit keeps the total lift concave,
  // so the shot can dive more steeply without turning back at release.
  const blend=t*t*(3-2*t);
  const reduction=Math.max(0,arc-limit);
  const extra=Math.min(limit,2*reduction);
  const h=arc-blend*reduction,k=blend*extra;
  const time=Math.max(0,Math.min(1,(elapsed-shot.delay)/shot.duration));
  const curve=shot.arrowCurve??arrowDefaults.arrowCurve;
  const strength=(shot.arrowStrength??arrowDefaults.arrowStrength)/100;
  // Mirror Slow start for downward shots. Linear and Fast middle remain distinct.
  const eased=curve===0?time:curve===3?time*time*(3-2*time):time*(2-time);
  const distance=time+strength*(eased-time);
  const projected=screenProgress(distance,delta.dot(right),-drop,
    right.y-back.y*ray.dot(right)/depth,lift,depth,travel,h,k);
  const original=Math.abs(p.dx)>Math.abs(p.dz)?(p.x-from.x)/p.dx:(p.z-from.z)/p.dz;
  const u=blend===1?projected:original+blend*(projected-original);
  p.x=from.x+p.dx*u;
  p.z=from.z+p.dz*u;
  p.y=from.y+offset+(to.y-from.y)*u+4*u*(1-u)*(h+k*u);
  p.dy=to.y-from.y+4*(h*(1-2*u)+k*u*(2-3*u));
  return p;
}
