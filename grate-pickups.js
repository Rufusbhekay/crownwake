import * as THREE from "./vendor/three.module.js";
import {DROP_GRATE_KEY,dropCellCounts,readAdjustment} from "./blueprint-transforms.js?v=8d243ba9f805";
import {panelSize,squareGrateDefaults} from "./square-grate.js?v=7433565f647c";

// Use the published layout for lockstep matches and live placements for Campaign.
export function pickupGrates(records,settings){
  const values={grateSize:1,...squareGrateDefaults,...settings};
  const width=values.grateFrameWidth,gap=width?values.grateGap:0;
  return records.filter(r=>r.key===DROP_GRATE_KEY).map(({x,z,adjustment:a})=>{
    const adj=readAdjustment(a);
    const {hx,hz}=panelSize(width,gap,...dropCellCounts(values,adj));
    const yaw=adj?.rotation?new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(adj.rotation),"YXZ").y:0;
    return {x,z,hx,hz,c:Math.cos(yaw),s:Math.sin(yaw),radius:Math.max(0,(Math.min(hx,hz)-width-gap-.4)*.8)};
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

export function gratePoint(grates,random,allowed,occupied=[]){
  // Rank whole placements, including their stretched ends. Draw ties before
  // sorting so every multiplayer client consumes the same random sequence.
  const ranked=grates.map(g=>{
    const panel=[g];
    const count=occupied.reduce((n,p)=>n+Number(onGrate(panel,p)),0);
    return {g,count,tie:random()};
  });
  ranked.sort((a,b)=>a.count-b.count||a.tie-b.tie);
  for(const {g} of ranked){
    if(!g.radius)continue;
    // Try four jittered positions around the centre before sampling the whole disk.
    const first=Math.floor(random()*4);
    for(let n=0;n<64;n++){
      const a=n<4?(first+n)*Math.PI/2+(random()-.5)*.26:random()*2*Math.PI;
      const r=(n<4?.84+.15*random():Math.sqrt(random()))*g.radius;
      const p={x:g.x+r*Math.cos(a),z:g.z+r*Math.sin(a)};
      if(allowed(p))return p;
    }
  }
  return null;
}
