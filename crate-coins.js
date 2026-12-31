import * as THREE from "./vendor/three.module.js";

export function syncCrateCoins(data){
  if(!data.crateBatches)return;
  for(const batch of data.crateBatches){
    const total=batch.userData.crateCoins;
    batch.count=Math.round(total*THREE.MathUtils.clamp(data.hp/data.maxHp,0,1));
  }
}
