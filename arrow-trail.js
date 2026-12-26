import * as THREE from "./vendor/three.module.js";

// One dynamic ribbon batch for all flying arrows. History belongs to the mesh,
// never the simulation, and is measured in world units rather than frames.
export function createArrowTrails(capacity=256){
  const steps=24,stride=steps+1;
  const positions=new THREE.BufferAttribute(new Float32Array(capacity*stride*6),3).setUsage(THREE.DynamicDrawUsage);
  const colors=new THREE.BufferAttribute(new Float32Array(capacity*stride*8).fill(1),4).setUsage(THREE.DynamicDrawUsage);
  const indices=[];
  for(let i=0;i<capacity*stride;i++)if(i%stride<steps){
    const a=i*2;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",positions);
  geometry.setAttribute("color",colors);
  geometry.setIndex(indices);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  material.forceSinglePass=true;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.raycast=()=>{};
  let paths=new WeakMap(),count=0,enabled=false,length,width;
  const tail=new THREE.Vector3(),side=new THREE.Vector3(),tangent=new THREE.Vector3(),point=new THREE.Vector3();
  const eye=new THREE.Vector3(),back=new THREE.Vector3(),right=new THREE.Vector3(),ray=new THREE.Vector3();
  function begin(settings,camera){
    count=0;
    const active=settings.arrowTrailVisible&&settings.arrowTrailOpacity>0;
    if(enabled&&!active)paths=new WeakMap();
    enabled=active;
    length=settings.arrowTrailLength;
    if(!enabled)return;
    eye.copy(camera.position);
    back.set(0,0,1).applyQuaternion(camera.quaternion);
    right.set(1,0,0).applyQuaternion(camera.quaternion);
    // Anchor the slider to the old apparent width on the ground at the
    // bottom of the viewport. The inverse projection includes zoom and offset.
    ray.set(0,-1,0).applyMatrix4(camera.projectionMatrixInverse).applyQuaternion(camera.quaternion);
    const bottomDepth=eye.y*ray.dot(back)/ray.y;
    width=settings.arrowTrailWidth/Math.max(camera.near,bottomDepth);
    material.opacity=settings.arrowTrailOpacity/100;
    material.color.setHex(settings.arrowTrailColor);
  }
  function add(arrow,offset){
    if(!enabled||count>=capacity)return;
    tail.set(0,-offset*arrow.scale.y,0).applyQuaternion(arrow.quaternion).add(arrow.position);
    let path=paths.get(arrow);
    if(!path){
      path=Array.from({length:stride},()=>tail.clone());
      paths.set(arrow,path);
      return;
    }
    if(tail.distanceTo(path[0])>=length/steps)path.unshift(path.pop().copy(tail));
    let distance=0;
    const start=count++*stride*2;
    side.copy(right);
    for(let i=0;i<stride;i++){
      const current=i===0?tail:path[i];
      const prev=i<=1?tail:path[i-1];
      const segment=current.distanceTo(prev);
      distance+=segment;
      point.copy(current);
      if(distance>length&&segment)point.lerp(prev,Math.min(1,(distance-length)/segment));
      tangent.subVectors(path[Math.min(steps,i+1)],prev);
      // Remove motion along the local sightline before taking the normal.
      // Each pair of edges then lies at one depth, perpendicular to the
      // projected path even off centre or during a dive towards the camera.
      ray.subVectors(point,eye);
      const depth=Math.max(1e-6,-ray.dot(back));
      tangent.addScaledVector(ray,tangent.dot(back)/depth);
      if(tangent.lengthSq()>1e-12)side.crossVectors(back,tangent);
      side.setLength(width*depth*.5);
      const strength=Math.max(0,1-distance/length);
      const a=start+2*i;
      positions.setXYZ(a,point.x+side.x,point.y+side.y,point.z+side.z);
      positions.setXYZ(a+1,point.x-side.x,point.y-side.y,point.z-side.z);
      colors.setW(a,strength);colors.setW(a+1,strength);
    }
  }
  function end(){
    mesh.visible=count>0;
    geometry.setDrawRange(0,count*steps*6);
    if(count)for(const attr of [positions,colors]){
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,count*stride*2*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  return {mesh,begin,add,end};
}
