import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {arenaOrigin,mapBounds,clampBattlefield,battlefieldCorners} from "../map-window.js";
import {editorBoundary,editorOverviewDistance,editorZoomLimit,editorFog} from "../editor-map-view.js";

test("red boundary follows the exact rectangle and legacy rotated square movement limits",()=>{
  for(const [width,depth] of [[5,5],[5,9],[21,21],[3,21]]){
    const bounds=mapBounds(arenaOrigin,width,0,depth);
    const corners=battlefieldCorners(bounds);
    for(const p of corners){
      const edge=clampBattlefield({...p},bounds);
      assert.ok(Math.hypot(edge.x-p.x,edge.z-p.z)<1e-8);
      const outside=clampBattlefield({x:p.x*1.1,z:p.z*1.1},bounds);
      assert.ok(Math.hypot(outside.x-p.x,outside.z-p.z)<1e-8);
    }
  }
});
test("wide editor zoom fits every playable corner at supported sizes and orientations",()=>{
  for(const [w,h] of [[5,5],[5,9],[21,21],[3,21]])for(const aspect of [16/9,9/16]){
    const b=mapBounds(arenaOrigin,w,0,h),camera=new THREE.PerspectiveCamera(37,aspect,.1,3000);
    const d=editorOverviewDistance(b,camera);
    camera.position.copy(new THREE.Vector3(11,18,18).setLength(d));camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
    for(const p of battlefieldCorners(b)){
      const ndc=new THREE.Vector3(p.x,0,p.z).project(camera);
      assert.ok(Math.abs(ndc.x)<1 && Math.abs(ndc.y)<1);
    }
    assert.ok(editorZoomLimit(b,camera)>110);
  }
});
test("thick outline is editor-only, ignores fog, and resizes with live map changes",()=>{
  const c=new THREE.PerspectiveCamera(37,16/9,.1,2000);
  c.position.set(0,150,150);
  const outline=editorBoundary();
  outline.update(mapBounds(arenaOrigin,5,0,5),c,700,.015,true);
  assert.equal(outline.mesh.visible,true);
  assert.equal(outline.mesh.material.fog,false);
  assert.equal(outline.mesh.material.color.getHex(),0xff2020);
  const original=Array.from(outline.mesh.geometry.attributes.position.array);
  outline.update(mapBounds(arenaOrigin,5,0,9),c,700,.015,true);
  assert.notDeepEqual(Array.from(outline.mesh.geometry.attributes.position.array),original);
  outline.update(mapBounds(arenaOrigin,5,0,9),c,700,.015,false);
  assert.equal(outline.mesh.visible,false);
  assert.equal(editorFog(.013,30),.013);
  assert.ok(editorFog(.013,230)<.003);
});

test("editor slider runs continuously from entire map to close-up and follows wheel or pinch zoom",async()=>{
  const {editorSliderDistance,editorSliderValue,EDITOR_MIN_DISTANCE}=await import("../editor-map-view.js");
  for(const limit of [220,358,1200]){
    assert.equal(editorSliderDistance(0,limit),limit);
    assert.ok(Math.abs(editorSliderDistance(100,limit)-EDITOR_MIN_DISTANCE)<1e-9);
    let previous=Infinity;
    for(let v=0;v<=100;v+=.5){
      const d=editorSliderDistance(v,limit);
      assert.ok(d<previous);
      assert.ok(Math.abs(editorSliderValue(d,limit)-v)<1e-8);
      previous=d;
    }
    assert.equal(editorSliderValue(limit*2,limit),0);
    assert.ok(Math.abs(editorSliderValue(1,limit)-100)<1e-8);
  }
});

test("editor boundary is hidden by default until requested",()=>{
  const c=new THREE.PerspectiveCamera(37,16/9,.1,2000),outline=editorBoundary();
  const bounds=mapBounds(arenaOrigin,5,0,5);
  assert.equal(outline.mesh.visible,false);
  outline.update(bounds,c,700,.015,false);
  assert.equal(outline.mesh.visible,false);
  outline.update(bounds,c,700,.015,true);
  assert.equal(outline.mesh.visible,true);
  outline.update(bounds,c,700,.015,false);
  assert.equal(outline.mesh.visible,false);
});
