import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {squareCellLayout,straightGrate,squareGrateDefaults} from "../square-grate.js";
import {FIXED_GRATE_KEY,applyModelTransform} from "../blueprint-transforms.js";
import * as THREE from "../vendor/three.module.js";
const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
function boxes(mesh){
 const p=mesh.geometry.attributes.position,result=[];
 for(let i=0;i<p.count;i+=36){
  const x=[],z=[];
  for(let j=i;j<i+36;j++){x.push(p.getX(j));z.push(p.getZ(j))}
  result.push({x:[Math.min(...x),Math.max(...x)],z:[Math.min(...z),Math.max(...z)]});
 }
 return result;
}
function gaps(mesh,axis,scale){
 const all=boxes(mesh),other=axis==="x"?"z":"x";
 const bars=all.filter(b=>b[axis][1]-b[axis][0]<b[other][1]-b[other][0])
  .map(b=>b[axis].map(x=>x*scale)).sort((a,b)=>a[0]-b[0]);
 return bars.slice(1).map((b,i)=>b[0]-bars[i][1]);
}
function equalGaps(values){
 assert.ok(values.length>2);
 for(const value of values)assert.ok(Math.abs(value-values[0])<1e-5,`not square: ${value} vs ${values[0]}`);
}
test("Every authored Crossroads fixed grate has square clear cells in world space, including its edge cells",()=>{
 const level=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
 for(const m of level.models.filter(m=>m.key===FIXED_GRATE_KEY)){
  const {scene,updateGrate}=straightGrate(settings);
  const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
  group.add(bounce);bounce.add(visual);visual.add(scene);
  group.userData={placedModelKey:m.key,visual,updateGrate,adjustment:m.adjustment};
  for(const cell of [1,1.7,3.2]){
   applyModelTransform(group,{...settings,grateCellSize:cell});
   const grid=scene.getObjectByName("SquareGrid");
   equalGaps([...gaps(grid,"x",visual.scale.x),...gaps(grid,"z",visual.scale.z)]);
   const dims=grid.geometry;dims.computeBoundingBox();
   assert.ok(dims.boundingBox.max.x>0&&dims.boundingBox.max.z>0);
  }
 }
});
test("Drop grate bays retain square fine holes for fractional grid settings",()=>{
 const {scene,updateGrate}=straightGrate(settings,true);
 for(const cell of [1,1.7,2.5]){
  updateGrate({...settings,grateCellSize:cell},[64,64],6,1202);
  for(const leaf of scene.dropLeaves)equalGaps([...gaps(leaf,"x",1),...gaps(leaf,"z",1)]);
 }
});
test("Career miniature fits square cells in narrow or wide rectangles",()=>{
 for(const [w,d] of [[1.3,.31],[.31,1.3],[.9,.9],[2,.14]]){
  const bar=.01,layout=squareCellLayout(w,d,.12,bar);
  assert.ok(layout.clearWidth<=w+1e-8&&layout.clearDepth<=d+1e-8);
  assert.ok(Math.abs((layout.clearWidth-(layout.cols-1)*bar)/layout.cols-(layout.clearDepth-(layout.rows-1)*bar)/layout.rows)<1e-9);
 }
});
