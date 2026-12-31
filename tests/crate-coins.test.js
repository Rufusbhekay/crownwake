import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../vendor/three.module.js";
import {batchCrateCoins,syncCrateCoins} from "../crate-coins.js";

test("V4 depletes all parts together, top first, without shared crate state",()=>{
  const bytes=readFileSync(new URL("../Models/Boxes/Horde_Coin_Crate_V4_Game.glb",import.meta.url));
  const glb=JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
  const root=new THREE.Group(),ids=new Map();
  const nodes=glb.nodes.map((node,i)=>{
    const obj=new THREE.Group();
    obj.name=node.name;
    obj.userData=node.extras??{};
    if(node.mesh===1){
      obj.position.x=i;
      ids.set(i,node.name);
      for(const part of glb.meshes[node.mesh].primitives)obj.add(new THREE.Mesh());
    }
    return obj;
  });
  glb.nodes.forEach((node,i)=>node.children?.forEach(j=>nodes[i].add(nodes[j])));
  glb.scenes[0].nodes.forEach(i=>root.add(nodes[i]));
  batchCrateCoins(root);
  const batches=root.children.filter(c=>c.isInstancedMesh);
  assert.equal(batches.length,4);
  const order=new Map();
  for(let i=0;i<375;i++)order.set(ids.get(batches[0].instanceMatrix.array[i*16+12]),i);
  assert.equal(order.size,375);
  for(const node of glb.nodes){
    const id=node.extras?.sourceStack;
    const stack=id?nodes.find(n=>n.name==="Stack_"+String(id).padStart(2,"0")):nodes.find(n=>n.name===node.name);
    if(!stack?.name.startsWith("Stack_")||stack.name.includes("_Coin_"))continue;
    const sequence=stack.children.map(c=>order.get(c.name));
    if(id)sequence.push(order.get(node.name));
    assert.ok(sequence.every((n,i)=>!i||n>sequence[i-1]));
  }
  const crateBatches=batches.map(b=>b.clone());
  for(const hp of [100,75,50,25,0,100]){
    syncCrateCoins({crateBatches,hp,maxHp:100});
    assert.ok(crateBatches.every(b=>b.count===Math.round(hp*3.75)));
    assert.equal(batches[0].count,375);
  }
});
