import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {axisLayout, pickAxis, ringAngle, rotateFromStart, scaleFromStart} from "../placement-gizmo.js";
import {GRATE_KEY,applyModelTransform,readAdjustment,transformDefaults,scaleAxes} from "../blueprint-transforms.js";
import {SQUARE_KEY} from "../pickup-blueprints.js";

const camera=new THREE.PerspectiveCamera(45,16/9,.1,1000);
camera.position.set(11,18,18);camera.lookAt(0,.4,0);
const identity=new THREE.Quaternion();

test("each rotation pad is an unambiguous touch target at every editor zoom",()=>{
  for(const zoom of [10,27,110]){
    camera.position.set(11,18,18).setLength(zoom);camera.lookAt(0,.4,0);
    const layout=axisLayout(camera.quaternion,identity,80,true);
    for(const axis of layout){
      for(let j=0;j<16;j++){
        const p=axis.handle.clone().add(new THREE.Vector2(12,0).rotateAround(new THREE.Vector2(),j*Math.PI/8));
        assert.equal(pickAxis(layout,p,true),axis);
      }
    }
    assert.equal(pickAxis(layout,new THREE.Vector2(),false),null);
  }
});
test("each axis maps its projected circle to one complete turn without reversing at the seam",()=>{
  const layout=axisLayout(camera.quaternion,identity,100,true);
  for(const [i,axis] of layout.entries()){
    let angle=0,last=ringAngle(axis,axis.points[0]);
    for(const p of axis.points.slice(1)){
      const a=ringAngle(axis,p);
      angle+=Math.atan2(Math.sin(a-last),Math.cos(a-last));last=a;
      const q=new THREE.Quaternion().fromArray(rotateFromStart(identity,i,angle));
      const fixed=new THREE.Vector3().setComponent(i,1);
      assert.ok(fixed.clone().applyQuaternion(q).distanceTo(fixed)<1e-6);
    }
    assert.ok(Math.abs(angle-2*Math.PI)<1e-6);
  }
});
test("local scale handles stay separated for rotated and camera-aligned placements",()=>{
  for(let angle=0;angle<360;angle++){
    const q=camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(angle*.02,angle*.05,angle*.01)));
    const layout=axisLayout(camera.quaternion,q,80,false);
    for(const [i,axis] of layout.entries()){
      assert.equal(pickAxis(layout,axis.handle,true),axis);
      for(const other of layout)if(other!==axis)assert.ok(axis.handle.distanceTo(other.handle)>48);
      const scaled=scaleFromStart([1,1,1],i,40,80);
      assert.deepEqual(scaled,[0,1,2].map(n=>n===i?1.5:1));
    }
  }
});
test("saved placement transforms compose with defaults and remain isolated",()=>{
  function placement(){
    const root=new THREE.Group(),pivot=new THREE.Group(),visual=new THREE.Group();
    root.userData={placedModelKey:SQUARE_KEY,visual,interactable:true};
    root.add(pivot);pivot.add(visual);visual.add(new THREE.Mesh(new THREE.BoxGeometry(2,2,2)));
    return root;
  }
  const a=placement(),b=placement(),settings={...transformDefaults,squareSizeY:3};
  a.userData.adjustment=readAdjustment(JSON.parse(JSON.stringify({scale:[1.5,1,1],rotation:rotateFromStart(identity,1,Math.PI/2)})));
  applyModelTransform(a,settings);applyModelTransform(b,settings);
  assert.ok(a.userData.visualSize.distanceTo(new THREE.Vector3(2,1,3))<1e-6);
  assert.deepEqual(b.userData.visualSize.toArray(),[2,1,2]);
  assert.deepEqual(readAdjustment({scale:[0,1,1],rotation:[0,0,0,0]}),{});
});

test("locked sliders stop together at the first limit and preserve ratios",()=>{
  for(const axis of [0,1,2]){
    const base=[2,4,6];
    assert.deepEqual(scaleAxes(base,axis,base[axis]*1.5,1,12,true),[3,6,9]);
    assert.deepEqual(scaleAxes(base,axis,30,1,12,true),[4,8,12]);
    assert.deepEqual(scaleAxes(base,axis,0,1,12,true),[1,2,3]);
  }
});
test("locked in-level scale changes only the selected copy and stays within saved limits",()=>{
  const start=[.5,1,1.5];
  for(const axis of [0,1,2]){
    const next=scaleFromStart(start,axis,500,80,true);
    assert.deepEqual(next,[2/3,4/3,2]);
    assert.deepEqual(readAdjustment({scale:next}).scale,next);
    assert.deepEqual(scaleFromStart(start,axis,-500,80,true),[1/6,1/3,.5]);
    assert.deepEqual(start,[.5,1,1.5]);
  }
});

test("grate size changes the footprint while preserving the walking surface and individual edits",()=>{
  const root=new THREE.Group(),pivot=new THREE.Group(),visual=new THREE.Group();
  root.userData={placedModelKey:GRATE_KEY,visual,adjustment:{scale:[1.5,1,1]}};
  root.add(pivot);pivot.add(visual);visual.add(new THREE.Mesh(new THREE.BoxGeometry(7.2,.32,7.2)));
  const settings={...transformDefaults,squareSizeX:2,squareRotationZ:90};
  for(const grateSize of [.1,.25,1,8])for(const grateDepth of [.25,1,2]){
    applyModelTransform(root,{...settings,grateSize,grateDepth});
    const expected=new THREE.Vector3(7.2*grateSize*1.5,.32*grateSize*grateDepth,7.2*grateSize);
    assert.ok(root.userData.visualSize.distanceTo(expected)<1e-5);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(root).max.y)<1e-6);
  }
});
