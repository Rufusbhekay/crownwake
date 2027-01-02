import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import * as THREE from "../vendor/three.module.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import {applyModelTransform,isGrate,DROP_GRATE_KEY,FIXED_GRATE_KEY,readAdjustment} from "../blueprint-transforms.js";
import {grateJoints,reflowGrateContacts,snapPlacement} from "../grate-joints.js";
import {GRATE_HALF} from "../grate-floor.js";
import {GRATE_CORNER_COLOUR,grateHighlightGeometry,tintGrateHighlights} from "../grate-appearance.js";
import {hingedGrate} from "../hinged-grate.js";
import {gemShaftNavigation} from "../navigation.js";
import {gemDefaults} from "../gem-pickup.js";
import {withCentralGemShaft} from "../gem-control.js";
import {resizeEditorGrates} from "../grate-editor-layout.js";
import {fixedGrateFootprint} from "../crossroads.js";
import {pickupGrates} from "../grate-pickups.js";
const near=(a,b,t=1e-4)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
function visibleBounds(model){
 const scene=model.userData.visual.children[0],box=new THREE.Box3();
 for(const child of scene.children){
  if(!child.isMesh||!child.visible)continue;
  const a=child.geometry.attributes.position;
  if(!a)continue;
  for(let i=0;i<a.count;i++)box.expandByPoint(new THREE.Vector3().fromBufferAttribute(a,i).add(child.position));
 }
 return [box.getSize(new THREE.Vector3()).x/2,box.getSize(new THREE.Vector3()).z/2];
}
test("real editor range callback resizes every visible grate, including marker-free detached pads, and rebuilds actual joined meshes",()=>{
 const level=withCentralGemShaft(JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))));
 const blueprints={...squareGrateDefaults,...gemDefaults,grateDepth:1,grateSize:1,...level.settings,grateCornerMarks:false};
 const placedModels=level.models.filter(m=>isGrate(m.key)).map(r=>{
  const root=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
  const geom=straightGrate(blueprints,r.key===DROP_GRATE_KEY,r.key===FIXED_GRATE_KEY);
  visual.add(geom.scene);bounce.add(visual);root.add(bounce);root.position.set(r.x,0,r.z);
  Object.assign(root.userData,{placedModelKey:r.key,visual,adjustment:readAdjustment(r.adjustment),updateGrate:geom.updateGrate,tintGrate:geom.tintGrate,hinge:hingedGrate(root,geom.scene,true)});
  return root;
 });
 const code=readFileSync(new URL("../game.js",import.meta.url),"utf8");
 const section=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)};
 const state={THREE,blueprints,placedModels,GRATE_HALF,DROP_GRATE_KEY,FIXED_GRATE_KEY,GRATE_CORNER_COLOUR,grateJoints,reflowGrateContacts,snapPlacement,applyModelTransform,isGrate,grateHighlightGeometry,tintGrateHighlights,gemShaftNavigation,grateCuts:{invalidate(){}},gemShaftBeams:new Set(),createGemBeam:()=>({mesh:{rotation:{}},update(){},dispose(){}}),obstacleRevision:0,performance,resizeEditorGrates,mapSize:10,mapDepth:10,$,editWeaponKey:k=>k,blueprintFields:[["grate-size","grateSize"]],updateBlueprintAnimations(){},console};
 vm.createContext(state);
 // The actual functions used by the browser, not a separate layout algorithm.
 vm.runInContext(section("function gratePanel(model)","const lootStrikeVisualBounds="),state);
 vm.runInContext("function refreshEditor(preserveGrateLayout){"+section("  const connectedGrates=panels(),previousPanels=connectedGrates.map(gratePanel);","  updateBlueprintAnimations(0);")+"}",state);
 vm.runInContext(section('for(const [id,baseKey] of blueprintFields)$("editor-"+id).oninput=event=>{','for(const type of ["health","bomb","energy","refill"]){'),state);
 const apply=m=>state.applyBlueprintSettings(m),measure=m=>state.gratePanel(m);
 placedModels.forEach(apply);state.syncGrateJoints();
 const base=placedModels.map(m=>({...measure(m),visible:visibleBounds(m),cells:m.userData.dropCells.slice()}));
 assert.equal(base.length,13);
 const contacts=grateJoints(base).map(j=>j.sides);
 // Simulate old/custom editor placements missing a corner-marker object.
 for(const m of placedModels.filter(m=>Math.min(...m.userData.dropCells)===8)){m.remove(m.userData.grateCornerMesh);delete m.userData.grateCornerMesh;}
 for(const desired of [1.1,1.35,1.6,.75,1]){
  $("editor-grate-size").oninput({target:{value:String(desired)}});
  near(blueprints.grateSize,desired);
  assert.match($("grate-layout-status").textContent,/13\/13 grates in sync/);
  assert.deepEqual(grateJoints(placedModels.map(measure)).map(j=>j.sides),contacts);
  for(let i=0;i<placedModels.length;i++){
   const m=placedModels[i],p=measure(m),old=base[i],visible=visibleBounds(m);
   near(p.x,old.x*desired);near(p.z,old.z*desired);near(p.hx,old.hx*desired);near(p.hz,old.hz*desired);
   // Assert the actual rendered vertices, not only the metadata extents.
   near(visible[0],old.visible[0]*desired,.015);near(visible[1],old.visible[1]*desired,.015);
   assert.ok(m.userData.dropCells.every(n=>n%8===0));
   if(desired===1.6)assert.ok(m.userData.dropCells.some((n,j)=>n>old.cells[j]));
   assert.deepEqual(m.userData.visual.scale.toArray(),[1,1,1]);
   const persisted=readAdjustment(JSON.parse(JSON.stringify(m.userData.adjustment)));
   assert.ok(persisted.layoutFootprint&&persisted.layoutSize===1);
   const record={key:m.userData.placedModelKey,x:p.x,z:p.z,adjustment:persisted};
   const saved=fixedGrateFootprint(record,blueprints)??pickupGrates([record],blueprints)[0];
   near(saved.hx,p.hx);near(saved.hz,p.hz);
  }
 }
});
