import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {applyModelTransform,transformDefaults,migrateSizes} from "../blueprint-transforms.js";
import {TALL_KEY,HEALTH_KEY,SQUARE_KEY,COIN_CRATE_KEY} from "../pickup-blueprints.js";

function model(key){
  const group=new THREE.Group(),bounceGroup=new THREE.Group(),visual=new THREE.Group();
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(2,4,1));
  mesh.position.set(1,2,3);
  group.add(bounceGroup);bounceGroup.add(visual);visual.add(mesh);
  group.position.set(7,.015,-5);
  Object.assign(group.userData,{placedModelKey:key,visual,bounceGroup});
  return group;
}

test("legacy sizes seed all axes while saved individual axes win",()=>{
  const s={...transformDefaults,squareSizeX:3};
  migrateSizes(s,{lootBoxSize:8,healthSize:2,squareSizeX:3});
  assert.deepEqual([s.squareSizeX,s.squareSizeY,s.squareSizeZ],[3,8,8]);
  assert.equal(s.tallSizeX,8);
  assert.equal(s.healthSizeZ,2);
  assert.equal(s.healthRotationX,0);
});
test("resize before rotating and keep the footprint centered",()=>{
  const box=model(TALL_KEY);
  const s={...transformDefaults,tallSizeX:12,tallSizeY:3,tallRotationY:90};
  assert.equal(applyModelTransform(box,s),true);
  assert.equal(applyModelTransform(box,s),false);
  assert.ok(box.userData.visualSize.distanceTo(new THREE.Vector3(1,2,4))<1e-6);
  const other=model(SQUARE_KEY);
  applyModelTransform(other,s);
  assert.deepEqual(other.userData.visualSize.toArray(),[2,4,1]);
});
test("tilted models stay grounded through movement, edits, bounce and reset",()=>{
  for(const [key,type] of [[HEALTH_KEY,"health"],[TALL_KEY,"tall"],[SQUARE_KEY,"square"]]){
    const item=model(key);
    item.userData.bounceGroup.scale.y=1.12;
    for(const angle of [25,-120,180,0]){
      item.position.x+=5;
      applyModelTransform(item,{...transformDefaults,[type+"RotationX"]:angle,[type+"RotationZ"]:angle/2,[type+"SizeZ"]:9});
      item.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(item,true),center=bounds.getCenter(new THREE.Vector3());
      assert.ok(Math.abs(bounds.min.y-item.position.y)<1e-6);
      assert.ok(Math.abs(center.x-item.position.x)<1e-6&&Math.abs(center.z-item.position.z)<1e-6);
      assert.equal(item.userData.bounceGroup.scale.y,1.12);
    }
  }
});

test("coin box height stays independent of the footprint and defaults to 100 percent",()=>{
  const box=model(COIN_CRATE_KEY),cfg={...transformDefaults,coinCrateSize:150};
  applyModelTransform(box,cfg);
  const original=box.userData.visual.scale.clone();
  assert.equal(original.y,1);
  for(const cartonHeight of [50,150,220]){
    applyModelTransform(box,{...cfg,cartonHeight});
    assert.deepEqual(box.userData.visual.scale.toArray(),[original.x,cartonHeight/100,original.z]);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(box).min.y-box.position.y)<1e-6);
  }
});
