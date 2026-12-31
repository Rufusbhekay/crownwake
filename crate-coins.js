import * as THREE from "./vendor/three.module.js";

// Order bottom first. A shorter visible prefix must always be supported.
export function batchCrateCoins(scene){
  const stacks=scene.getObjectByName("Coin_Stacks");
  const leaning=scene.getObjectByName("Leaning_Coins");
  const ordered=[];
  let seed=375;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const stack of stacks.children){
    const id=Number(stack.name.slice(6));
    const coins=[...stack.children].sort((a,b)=>a.position.y-b.position.y);
    coins.push(...leaning.children.filter(c=>c.userData.sourceStack===id));
    coins.forEach((coin,i)=>ordered.push({coin,rank:(i+random())/coins.length}));
  }
  if(ordered.length!==375)throw new Error("Unexpected V4 coin hierarchy");
  ordered.sort((a,b)=>a.rank-b.rank);
  scene.updateMatrixWorld(true);
  const inverse=scene.matrixWorld.clone().invert(),matrix=new THREE.Matrix4(),batches=[];
  ordered.forEach(({coin},index)=>{
    let part=0;
    coin.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(!batches[part]){
        const batch=new THREE.InstancedMesh(mesh.geometry,mesh.material,ordered.length);
        batch.userData.crateCoins=ordered.length;
        batches.push(batch);
      }
      batches[part++].setMatrixAt(index,matrix.multiplyMatrices(inverse,mesh.matrixWorld));
    });
  });
  stacks.removeFromParent();
  leaning.removeFromParent();
  scene.add(...batches);
}

export function syncCrateCoins(data){
  if(!data.crateBatches)return;
  for(const batch of data.crateBatches){
    const total=batch.userData.crateCoins;
    batch.count=Math.round(total*THREE.MathUtils.clamp(data.hp/data.maxHp,0,1));
  }
}
