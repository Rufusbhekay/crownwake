import * as THREE from "./vendor/three.module.js";

// Keep the authored geometry, replace the static preview with per-box batches.
export function prepareCarton(scene){
  const stacks=scene.getObjectByName("Coin_Stacks");
  const sample=stacks.getObjectByName("Stack_01_Coin_01");
  sample.traverse(part=>{
    if(!part.isMesh)return;
    const batch=new THREE.InstancedMesh(part.geometry,part.material,1);
    batch.userData.crateCoins=1;
    batch.name="Stacks_"+part.material.name;
    scene.add(batch);
  });
  stacks.removeFromParent();
}

// Distances from the outer Kraft panels in Horde_Coin_Box_V1, before scaling.
// Move the inner wall, return fold and tape together. Keep outside labels fixed.
const originals=new WeakMap();
function setEdge(body,ratio){
  if(!body)return;
  function shift(v,outer){
    const depth=outer-Math.abs(v);
    if(depth>.08)return v; // Ignore coordinates along the middle of a panel.
    return v-Math.sign(v)*THREE.MathUtils.clamp(depth,0,.05)*(ratio-1);
  }
  body.traverse(part=>{
    if(!part.isMesh||!["Kraft","Fold","Packing_Tape"].includes(part.material.name))return;
    if(!originals.has(part)){
      if(ratio===1)return;
      originals.set(part,part.geometry.attributes.position);
      part.geometry=part.geometry.clone();
    }
    const src=originals.get(part),dst=part.geometry.attributes.position;
    for(let i=0;i<src.count;i++){
      dst.setXYZ(i,shift(src.getX(i),1.28),src.getY(i),shift(src.getZ(i),1.08));
    }
    dst.needsUpdate=true;
    part.geometry.computeBoundingBox();
    part.geometry.computeBoundingSphere();
  });
}

export function repackCarton(data,s){
  const edge=(s.cartonEdge??100)/100;
  if(data.edgeRatio!==edge){
    setEdge(data.cartonBody,edge);
    data.edgeRatio=edge;
  }
  const {x,y,z}=data.visual.scale;
  const diameter=s.coinSizeX/3*s.cartonDiameter/100;
  const thickness=.39867*s.coinSizeY/6*s.coinThickness*s.cartonThickness/100;
  const signature=[x,y,z,edge,diameter,thickness,s.cartonFill,s.cartonLeaning].join();
  if(data.packKey===signature)return;
  data.packKey=signature;
  const inset=.1*(edge-1);
  const w=(2.44-inset)*x,l=(2.04-inset)*z,h=1.225*y;
  const nx=Math.floor(w/diameter),straight=Math.floor(l/diameter);
  // Stagger alternate rows when that packs more coins without scaling them.
  const staggered=1+Math.floor((l-diameter)/(diameter*Math.sqrt(.75)));
  const offsetCount=Math.floor(w/diameter-.5);
  const stagger=nx>1 && straight>0 && staggered*nx-Math.floor(staggered/2)*(nx-offsetCount)>nx*straight;
  const nz=stagger?staggered:straight;
  const totalStacks=nx*nz-(stagger?Math.floor(nz/2)*(nx-offsetCount):0);
  const rows=[];
  // Never shrink oversized coins. An impossible fit leaves the carton empty.
  if(totalStacks>0 && totalStacks<=4096 && thickness<=h && s.cartonFill>0){
    const layers=Math.max(1,Math.round(h*s.cartonFill/100/thickness));
    const cap=Math.max(1,Math.floor(4096/totalStacks));
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const shift=stagger && j%2;
      if(shift && i>=offsetCount)continue;
      const a=j*nx+i;
      const count=Math.min(cap,Math.max(1,layers+Math.round(Math.sin(7.3*a+1)*Math.min(3,layers*.18))));
      const tilt=s.cartonLeaning && count>1 && (a*7+3)%13<2;
      const px=stagger ? (i-(nx-1)/2+(shift ? .5 : 0)-(offsetCount===nx ? .25 : 0))*diameter : (i+.5-nx/2)*w/nx;
      const pz=stagger ? (j-(nz-1)/2)*(l-diameter)/(nz-1) : (j+.5-nz/2)*l/nz;
      for(let k=0;k<count;k++){
        const angle=tilt&&k===count-1 ? .84 : 0;
        const up=(k+.5)*thickness+.062*y+(diameter*Math.sin(angle)+thickness*(Math.cos(angle)-1))/2;
        rows.push({px,pz,up,angle,a,k,rank:(k+.5+.3*Math.sin(a*41))/count});
      }
    }
  }
  rows.sort((a,b)=>a.rank-b.rank);
  const total=rows.length;
  const inverse=new THREE.Matrix4().makeScale(1/x,1/y,1/z);
  const matrix=new THREE.Matrix4(),rot=new THREE.Euler(),size=new THREE.Vector3(diameter/2,thickness/.39867,diameter/2);
  for(const batch of data.crateBatches){
    if(batch.instanceMatrix.count<total){
      batch.dispose();
      batch.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(16*total),16);
    }
    batch.userData.crateCoins=total;
    batch.count=total;
    rows.forEach(({px,pz,up,angle,a,k},index)=>{
      matrix.makeRotationFromEuler(rot.set(angle,angle?-.5:a*.48+k*.03,0,"YXZ")).scale(size).setPosition(px,up,pz);
      batch.setMatrixAt(index,matrix.premultiply(inverse));
    });
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingBox();batch.computeBoundingSphere();
  }
}
