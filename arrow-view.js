import {arrowPoint,arrowDefaults} from "./arrow-projectile.js?v=506bbadb0b68";
import {Vector3} from "./vendor/three.module.js";

const up=new Vector3(),back=new Vector3(),right=new Vector3(),ray=new Vector3(),delta=new Vector3();

// Apply the speed curve to distance on screen. A world-space speed curve
// alone looks reversed as the arrow dives towards the camera.
// Keep the arc in the vertical plane between shooter and landing point.
const downwardHeightMultiplier=2.5;
const downwardArcStrength=2*downwardHeightMultiplier;
const steps=64,lengths=new Float64Array(steps+1);
function screenProgress(t,x,y,liftX,liftY,depth,travel,h,k,peak){
  if(t<=0||t>=1)return t;
  let px=0,py=0;
  for(let i=1;i<=steps;i++){
    const u=i/steps;
    const rise=4*u*(1-u)*(h+k*u)+4*peak*u**3*(1-u**3);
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
  if(shot.weapon==="dagger")return p;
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
  // Short upward volleys need a lower crest. Advance along the ground
  // smoothly through the apex instead of racing over a tall, narrow peak.
  const range=Math.hypot(p.dx,p.dz);
  if(drop<0&&lift>0&&range<10&&arc>0){
    const weight=Math.min(1,(10-range)/3,-drop/Math.hypot(drop,delta.dot(right))/.45);
    const blend=weight*weight*(3-2*weight);
    const height=arc-blend*Math.max(0,arc-.28*range);
    if(height===arc)return p;
    const t=Math.max(0,Math.min(1,(elapsed-shot.delay)/shot.duration));
    const curve=shot.arrowCurve??arrowDefaults.arrowCurve;
    const strength=(shot.arrowStrength??arrowDefaults.arrowStrength)/100;
    const eased=curve===0?t:curve===3?t*t*(3-2*t):t*(2-t);
    const original=Math.abs(p.dx)>Math.abs(p.dz)?(p.x-from.x)/p.dx:(p.z-from.z)/p.dz;
    const smoothing=blend*Math.min(1,(arc-height)/height);
    const u=original+smoothing*(t+strength*(eased-t)-original);
    p.x=from.x+p.dx*u;
    p.z=from.z+p.dz*u;
    p.y=from.y+offset+(to.y-from.y)*u+4*height*u*(1-u);
    p.dy=to.y-from.y+4*height*(1-2*u);
    return p;
  }
  if(drop<=0||lift<=0)return p;
  // Blend in the limit for oblique shots, leaving sideways volleys unaffected.
  const ratio=drop/Math.hypot(drop,delta.dot(right));
  const t=Math.min(1,ratio/.55);
  const limit=.86*drop/(4*lift);

  // Restore mid-flight height with a cubic lift u²(1-u). Its initial slope
  // is zero. Bounding the extra term by limit keeps the total lift concave,
  // so the shot can dive more steeply without turning back at release.
  const blend=t*t*(3-2*t);
  const raisedArc=arc*(1+(downwardHeightMultiplier-1)*blend);
  const reduction=Math.max(0,raisedArc-limit);
  const extra=Math.min(limit,2*reduction);
  const h=arc+blend*(Math.min(raisedArc,limit)-arc),k=blend*extra;
  // Carry the capped rise further into flight before diving. The extra
  // lift changes u-u³ towards u-u⁶ with the same forward launch slope.
  const peak=Math.min(k,Math.max(0,raisedArc-h-k))*blend;
  const time=Math.max(0,Math.min(1,(elapsed-shot.delay)/shot.duration));
  const curve=shot.arrowCurve??arrowDefaults.arrowCurve;
  const strength=(shot.arrowStrength??arrowDefaults.arrowStrength)/100;
  // Mirror Slow start for downward shots. Linear and Fast middle remain distinct.
  const eased=curve===0?time:curve===3?time*time*(3-2*time):time*(2-time);
  const distance=time+strength*(eased-time);
  const projected=screenProgress(distance,delta.dot(right),-drop,
    right.y-back.y*ray.dot(right)/depth,lift,depth,travel,h,k,peak);
  const original=Math.abs(p.dx)>Math.abs(p.dz)?(p.x-from.x)/p.dx:(p.z-from.z)/p.dz;
  const u=blend===1?projected:original+blend*(projected-original);
  p.x=from.x+p.dx*u;
  p.z=from.z+p.dz*u;
  p.y=from.y+offset+(to.y-from.y)*u+4*u*(1-u)*(h+k*u)+4*peak*u**3*(1-u**3);
  p.dy=to.y-from.y+4*(h*(1-2*u)+k*u*(2-3*u)+3*peak*u*u*(1-2*u**3));

  // Give the lost height back along the line of sight. This brings the mesh
  // closer at the peak without changing its screen path or reversing the tip.
  // Use visible distance for a smooth rise and fall even on short shots.
  const crest=4*distance*(1-distance);
  const height=blend*crest*arc;
  if(height>0){
    const eye=camera.position;
    // Perspective magnification is 1/(1-pull). Scale the visible gain
    // instead of doubling camera travel, keeping the mesh clear of the lens.
    const pull=Math.min(.32,height/Math.max(1,eye.y-from.y-offset))*crest;
    p.pull=downwardArcStrength*pull/(1+(downwardArcStrength-1)*pull);
    p.shadowSize=Math.min(1,height*1.8);
    p.shadowX=p.x+downwardArcStrength*height*.12;
    p.shadowZ=p.z-downwardArcStrength*height*.105;
  }
  return p;
}

// The shaft is parallel to the image plane, so projected size varies as 1/depth.
// Sample after the arc's camera pull and use the same reference during zoom.
export function arrowSizeFactor(position,focus,camera){
  back.set(0,0,1).applyQuaternion(camera.quaternion);
  const reference=ray.subVectors(camera.position,focus).dot(back);
  const depth=ray.subVectors(camera.position,position).dot(back);
  return reference>camera.near?Math.max(camera.near,depth)/reference:1;
}

// The head pivot is where the metal meets the shaft. Hide the buried
// metal so its wide corners cannot poke through during a shallow wobble.
export function setArrowBuried(mesh,buried){
  const head=mesh.getObjectByName("Arrow_Head_Pivot")??mesh.getObjectByName("Dagger_Blade");
  if(head)head.visible=!buried;
}

// Position the cosmetic floor contact along the visible model's local Y axis.
// Zero places the tip at the surface, 100 the head/shaft join, and 150 allows
// a little of the shaft to sink too. No simulation coordinates are changed.
export function weaponLandingAnchor(base,tip,depth=100){
  const amount=Math.max(0,Math.min(150,Number.isFinite(depth)?depth:100))/100;
  const end=Math.max(base,tip);
  return end-(end-base)*amount;
}
