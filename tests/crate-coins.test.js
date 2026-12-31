import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../vendor/three.module.js";
import {prepareCarton,repackCarton} from "../carton-layout.js";
import {syncCrateCoins} from "../crate-coins.js";

test("open cardboard box repacks without stretching coins and depletes each instance top first",()=>{
  const bytes=readFileSync(new URL("../Models/Boxes/Horde_Coin_Box_V1.glb",import.meta.url));
  const glb=JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
  assert(!glb.materials.some(m=>/outline/i.test(m.name)));
  const nodes=glb.nodes.map(node=>{
    const obj=new THREE.Group();
    obj.name=node.name;
    if(node.mesh!=null)for(const part of glb.meshes[node.mesh].primitives)obj.add(new THREE.Mesh(new THREE.BoxGeometry()));
    return obj;
  });
  const root=new THREE.Group();
  glb.nodes.forEach((node,i)=>node.children?.forEach(j=>nodes[i].add(nodes[j])));
  glb.scenes[0].nodes.forEach(i=>root.add(nodes[i]));
  prepareCarton(root);
  assert(root.getObjectByName("Cardboard_Body"));
  const options={cartonDiameter:100,cartonThickness:100,cartonFill:100,cartonLeaning:1,coinSizeX:1,coinSizeY:1,coinThickness:1};
  function create(){
    const visual=root.clone(),crateBatches=visual.children.filter(m=>m.userData.crateCoins);
    assert.equal(crateBatches.length,3);
    const data={visual,crateBatches,hp:100,maxHp:100};
    repackCarton(data,options);
    return data;
  }
  const a=create(),b=create(),batch=a.crateBatches[0],total=batch.count;
  assert(total>0);
  const heights=new Map(),matrix=new THREE.Matrix4();
  for(let i=0;i<total;i++){
    batch.getMatrixAt(i,matrix);
    const {x,y,z}=new THREE.Vector3().setFromMatrixPosition(matrix);
    const key=[x,z].join();
    assert(y>(heights.get(key)??0));
    heights.set(key,y);
  }
  assert(heights.size<total);
  for(const hp of [75,50,0,100]){
    a.hp=hp;syncCrateCoins(a);
    assert(a.crateBatches.every(m=>m.count===Math.round(total*hp/100)));
    assert(b.crateBatches.every(m=>m.count===total));
  }
  a.visual.scale.y=1.5;
  repackCarton(a,options);
  assert(batch.count>total);
  batch.getMatrixAt(0,matrix);
  const heightScale=new THREE.Vector3().setFromMatrixScale(matrix.premultiply(new THREE.Matrix4().makeScale(1,1.5,1)));
  assert.ok(Math.abs(heightScale.y-1/6)<1e-6);
  a.visual.scale.y=1;
  a.visual.scale.x=1.5;
  repackCarton(a,options);
  assert(batch.count>total);
  batch.getMatrixAt(0,matrix);
  const size=new THREE.Vector3().setFromMatrixScale(matrix.premultiply(new THREE.Matrix4().makeScale(1.5,1,1)));
  assert(Math.abs(size.x-1/6)<1e-6);
  a.visual.scale.x=1;
  repackCarton(a,{...options,cartonThickness:150});
  assert(batch.count<total);
  repackCarton(a,{...options,cartonDiameter:150});
  assert(batch.count<total);
});

test("carton thickness moves the inner rim only and repacks without cumulative drift",()=>{
  const body=new THREE.Group(),visual=new THREE.Group();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute([1.282,1,1.082,1.22,1,1.02],3));
  const part=new THREE.Mesh(geometry);
  part.material.name="Fold";
  body.add(part);
  const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
  const data={visual,cartonBody:body,crateBatches:[batch]};
  function pack(cartonEdge){
    repackCarton(data,{coinSizeX:1,coinSizeY:1,coinThickness:1,cartonDiameter:100,cartonThickness:100,cartonFill:100,cartonEdge});
    return batch.count;
  }
  const start=pack(100);
  assert(pack(300)<start);
  const p=part.geometry.attributes.position;
  assert.equal(p.getX(0),geometry.attributes.position.getX(0));
  assert.equal(p.getZ(0),geometry.attributes.position.getZ(0));
  assert(Math.abs(p.getX(1)-1.12)<1e-6);
  pack(40);
  assert(Math.abs(p.getZ(1)-1.05)<1e-6);
  assert.equal(pack(100),start);
  assert.deepEqual(p.array,geometry.attributes.position.array);
});
