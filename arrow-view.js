import {arrowPoint,arrowDefaults} from "./arrow-projectile.js?v=1f3dd43c514d";
import {Vector3} from "./vendor/three.module.js";

const up=new Vector3(),back=new Vector3(),right=new Vector3(),ray=new Vector3(),delta=new Vector3();

// Apply the speed curve to distance on screen. A world-space speed curve
// alone looks reversed as the arrow dives towards the camera.
// Height and lateral bank are independent so tall shots stay in frame.
const downwardHeightMultiplier=2.5;
const downwardBank=2;
const downwardArcStrength=2*downwardHeightMultiplier;
const steps=64,lengths=new Float64Array(steps+1);
function screenProgress(t,x,y,liftX,liftY,depth,travel,h,k,peak,bow){
  if(t<=0||t>=1)return t;
  let px=0,py=0;
  for(let i=1;i<=steps;i++){
    const u=i/steps;
    const rise=4*u*(1-u)*(h+k*u)+4*peak*u**3*(1-u**3);
    const z=depth+travel*u+back.y*rise;
    if(z>=-1e-5)return t;
    const nx=(x*u+liftX*rise+bow*u*u*(1-u))/z,ny=(y*u+liftY*rise)/z;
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
  // A head-on parabola projects to a line. Bank a little of its height
  // towards the light, fading out as the side view reveals the arc itself.
  const headOn=Math.max(0,(ratio-.65)/.35);
  const bow=-downwardBank*Math.min(drop*.94,arc*1.05)*headOn*headOn;
  const projected=screenProgress(distance,delta.dot(right),-drop,
    right.y-back.y*ray.dot(right)/depth,lift,depth,travel,h,k,peak,bow);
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
  const bend=bow*u*u*(1-u),slope=bow*u*(2-3*u);
  p.x+=right.x*bend;p.y+=right.y*bend;p.z+=right.z*bend;
  p.dx+=right.x*slope;p.dy+=right.y*slope;p.dz+=right.z*slope;
  return p;
}

// The shaft is parallel to the image plane, so projected size varies as 1/depth.
// Sample after the arc's camera pull and use the same reference during zoom.
export function arrowSizeFactor(position,from,camera,offset=0){
  back.set(0,0,1).applyQuaternion(camera.quaternion);
  const launch=ray.subVectors(camera.position,from).dot(back)-offset*back.y;
  const depth=ray.subVectors(camera.position,position).dot(back);
  return launch>camera.near&&depth>camera.near?depth/launch:1;
}
