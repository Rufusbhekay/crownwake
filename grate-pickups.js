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

// Draw without replacement. Failed loads never consume a slot.
export function pickupBatch(){
  let left=4,wanted=2;
  return {
    choose(grates,random,allowed){
      if(!grates.length||!wanted||random()>=wanted/left)return null;
      const start=Math.floor(random()*grates.length);
      for(let i=0;i<grates.length;i++){
        const g=grates[(start+i)%grates.length];
        if(!g.radius)continue;
        for(let n=0;n<32;n++){
          const a=random()*2*Math.PI,r=Math.sqrt(random())*g.radius;
          const p={x:g.x+r*Math.cos(a),z:g.z+r*Math.sin(a)};
          if(allowed(p,g))return p;
        }
      }
      return null;
    },
    commit(placedOnGrate){
      if(placedOnGrate)wanted--;
      if(!--left){left=4;wanted=2}
    }
  };
}
