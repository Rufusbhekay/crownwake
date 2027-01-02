import * as THREE from "./vendor/three.module.js";
import {DROP_GRATE_KEY,dropCellCounts,readAdjustment,grateBoxUnits,grateLayoutSpec} from "./blueprint-transforms.js?v=3512bae4e977";
import {layoutPanelSize,squareGrateDefaults,gemShaftHalf} from "./square-grate.js?v=2908dcae4f3e";

// Use the published layout for lockstep matches and live placements for Campaign.
export function pickupGrates(records,settings){
  const values={grateSize:1,...squareGrateDefaults,...settings};
  const width=values.grateFrameWidth,gap=width?values.grateGap:0;
  return records.filter(r=>r.key===DROP_GRATE_KEY).map(({x,z,adjustment:a})=>{
    const adj=readAdjustment(a),layout=grateLayoutSpec(values,adj),cells=layout?.cells??dropCellCounts(values,adj),whole=layout?.whole??adj?.boxSnap;
    const {hx,hz}=layoutPanelSize(width,gap,...cells,whole,grateBoxUnits(values),layout);
    const yaw=adj?.rotation?new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(adj.rotation),"YXZ").y:0;
    return {x,z,hx,hz,...(adj?.gemShaft?{gemShaftHalf:gemShaftHalf(values,cells,whole,layout)}:{}),c:Math.cos(yaw),s:Math.sin(yaw),radius:Math.max(0,(Math.min(hx,hz)-width-gap-.4)*.8)};
  });
}

export function onGrate(grates,p,halfX=0,halfZ=halfX){
  return grates.some(g=>{
    const x=p.x-g.x,z=p.z-g.z;
    // Test the entire item footprint against both axes of a rotated panel.
    const c=Math.abs(g.c),s=Math.abs(g.s);
    return Math.abs(x*g.c-z*g.s)<=g.hx+c*halfX+s*halfZ &&
      Math.abs(x*g.s+z*g.c)<=g.hz+s*halfX+c*halfZ &&
      Math.abs(x)<=halfX+c*g.hx+s*g.hz && Math.abs(z)<=halfZ+s*g.hx+c*g.hz;
  });
}

// Only use the ground when the map has no usable grate within its spawn bounds.
export function reachableGrates(grates,bounds){
  return grates.filter(g=>{
    const dx=Math.max(0,bounds.minX-g.x,g.x-bounds.maxX);
    const dz=Math.max(0,bounds.minZ-g.z,g.z-bounds.maxZ);
    return dx*dx+dz*dz<g.radius*g.radius;
  });
}

// Rebuild from expired cooldowns only. Excess demand stays in the configured
// spawn slots, without adding tickets or resetting their original due times.
export function queueGratePickup(queue,slot,due){
  const limit=10;
  let i=queue.length;
  while(i>0&&queue[i-1].due>due)i--;
  if(i>=limit)return;
  if(queue.length===limit)queue.pop();
  queue.splice(i,0,{slot,due});
}

export function gratePoint(grates,random,allowed,occupied=[]){
  // Reserve the whole placement, including stretched ends and in-flight loads.
  const blocked=grates.filter(g=>occupied.some(p=>onGrate([g],p)));
  const free=grates.filter(g=>g.radius&&!blocked.includes(g)).map(g=>({g,tie:random()}));
  free.sort((a,b)=>a.tie-b.tie);
  for(const {g} of free){
    // Try four jittered positions around the centre before sampling the whole disk.
    const first=Math.floor(random()*4);
    for(let n=0;n<64;n++){
      const a=n<4?(first+n)*Math.PI/2+(random()-.5)*.26:random()*2*Math.PI;
      const r=(n<4?.84+.15*random():Math.sqrt(random()))*g.radius;
      const p={x:g.x+r*Math.cos(a),z:g.z+r*Math.sin(a)};
      if(!onGrate(blocked,p)&&(!g.gemShaftHalf||!onGrate([{...g,hx:g.gemShaftHalf,hz:g.gemShaftHalf}],p,.4))&&allowed(p))return p;
    }
  }
  return null;
}
