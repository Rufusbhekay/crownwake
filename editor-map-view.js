import * as THREE from "./vendor/three.module.js";
import {battlefieldCorners} from "./map-window.js?v=5e53faee3176";

// Overview distance is independent of the authored gameplay zoom.
export function editorOverviewDistance(bounds,camera){
  const radius=Math.max(...battlefieldCorners(bounds).map(p=>Math.hypot(p.x,p.z)));
  const vertical=Math.atan(Math.tan(camera.fov*Math.PI/360)/camera.zoom);
  const horizontal=Math.atan(Math.tan(vertical)*camera.aspect);
  return Math.max(160,radius/Math.sin(Math.min(vertical,horizontal))*1.1);
}
export function editorZoomLimit(bounds,camera){
  return Math.max(220,editorOverviewDistance(bounds,camera)*1.18);
}

// Logarithmic travel gives useful precision near objects without requiring
// hundreds of slider steps to reach the full-map overview.
export const EDITOR_MIN_DISTANCE=10;
export function editorSliderDistance(value,limit){
  const t=THREE.MathUtils.clamp(value,0,100)/100;
  return limit*Math.pow(EDITOR_MIN_DISTANCE/limit,t);
}
export function editorSliderValue(distance,limit){
  const d=THREE.MathUtils.clamp(distance,EDITOR_MIN_DISTANCE,limit);
  return 100*Math.log(limit/d)/Math.log(limit/EDITOR_MIN_DISTANCE);
}

// One mesh of four flat, joined red strips. Mesh width is used rather than
// WebGL lineWidth, which is limited to one pixel on many devices.
export function editorBoundary(){
  const geometry=new THREE.BufferGeometry();
  const coordinates=new Float32Array(8*3);
  geometry.setAttribute("position",new THREE.BufferAttribute(coordinates,3));
  geometry.setIndex([0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,3,0,7,0,4,7]);
  const material=new THREE.MeshBasicMaterial({color:0xff2020,side:THREE.DoubleSide,fog:false,toneMapped:false,depthTest:false,depthWrite:false});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name="Editor playable boundary";
  mesh.renderOrder=100;
  mesh.visible=false;
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  let last="";
  return {mesh,update(bounds,camera,viewportHeight,ground,visible){
    mesh.visible=visible;
    if(!visible)return;
    // About 6 pixels at the current camera distance, never microscopic.
    const points=battlefieldCorners(bounds);
    const distance=camera.position.distanceTo(new THREE.Vector3(0,ground,0));
    const thickness=Math.max(.24,12*distance*Math.tan(camera.fov*Math.PI/360)/(Math.max(1,viewportHeight)*camera.zoom));
    const key=[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ,thickness.toFixed(3),ground].join(",");
    if(key===last)return;
    last=key;
    for(let i=0;i<4;i++){
      const p=points[i],prev=points[(i+3)%4],next=points[(i+1)%4];
      const from=new THREE.Vector2(p.x-prev.x,p.z-prev.z).normalize();
      const to=new THREE.Vector2(next.x-p.x,next.z-p.z).normalize();
      const miter=new THREE.Vector2(from.y+to.y,-from.x-to.x).multiplyScalar(thickness*.5);
      for(const [index,sign] of [[i,1],[i+4,-1]]){
        coordinates[index*3]=p.x+miter.x*sign;
        coordinates[index*3+1]=ground+.055;
        coordinates[index*3+2]=p.z+miter.y*sign;
      }
    }
    geometry.attributes.position.needsUpdate=true;
  }};
}

export function editorFog(density,distance){
  return density*Math.min(1,Math.pow(55/Math.max(1,distance),1.35));
}
