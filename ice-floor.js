import * as THREE from "./vendor/three.module.js";

// One offset near the opening view, then seven sectors around the arena.
// Local PRNG keeps placements identical without consuming battle randomness.
export function floorLayout(size){
  let seed=579;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const radius=size*5-4;
  const points=[[-5,-3]];
  for(let i=0;i<7;i++){
    const angle=2*Math.PI*(i+rand()*.24)/7;
    const distance=radius*(.71+.27*rand());
    points.push([Math.round(distance*Math.cos(angle)),Math.round(distance*Math.sin(angle))]);
  }
  return points;
}

export async function installIceFloor(loader,battle,cell){
  const {scene}=await loader.loadAsync("./Models/Floors/Horde_IceFloor_V1_Lite.glb");
  const groups=Array.from({length:8},()=>{
    const group=new THREE.Group();
    group.name="Ice floor 6x4";
    battle.add(group);
    return group;
  });
  scene.traverse(part=>{
    if(!part.isMesh)return;
    // Keep the backing above the terrain and the face below command markers.
    const geometry=part.geometry;
    const material=part.material;
    material.metalness*=.48;
    for(const group of groups){
      const pair=new THREE.InstancedMesh(geometry,material,2);
      for(let i=0;i<2;i++){
        const pose=new THREE.Matrix4().makeScale(6*cell/6.08,.097,2*cell/2.095);
        pose.setPosition(0,.006,(2*i-1)*cell);
        pair.setMatrixAt(i,pose);
      }
      pair.receiveShadow=true;
      group.add(pair);
    }
  });
  let last;
  return size=>{
    if(size===last)return;
    last=size;
    floorLayout(size).forEach(([x,z],i)=>groups[i].position.set(x*cell,0,z*cell));
  };
}
