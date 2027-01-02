import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import * as THREE from "../vendor/three.module.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import {applyModelTransform,isGrate,DROP_GRATE_KEY,FIXED_GRATE_KEY,readAdjustment} from "../blueprint-transforms.js";
import {grateJoints,reflowGrateContacts,snapPlacement,fittedLineOffsets} from "../grate-joints.js";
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
function worldBars(model,anchor){
 const scene=model.userData.visual.children[0],grid=scene.getObjectByName("SquareGrid");
 grid.updateWorldMatrix(true,false);
 const a=grid.geometry.attributes.position,detail=grid.geometry.attributes.grateDetailWidth;
 const c=Math.cos(anchor.rotation),sn=Math.sin(anchor.rotation),out=[];
 for(let i=0;i<a.count;i+=36){
  if(!(detail.getX(i)>0))continue;
  const xs=[],zs=[];
  for(let k=i;k<i+36;k++){
   const v=new THREE.Vector3().fromBufferAttribute(a,k).applyMatrix4(grid.matrixWorld);
   const x=v.x-anchor.x,z=v.z-anchor.z;
   xs.push(x*c-z*sn);zs.push(x*sn+z*c);
  }
  const x=[Math.min(...xs),Math.max(...xs)],z=[Math.min(...zs),Math.max(...zs)];
  out.push({x,z,w:x[1]-x[0],d:z[1]-z[0]});
 }
 return out;
}
function inspectSeamlessWorld(models,measure){
 const joined=models.filter(m=>m.userData.joinedSides.some(Boolean)),moving=joined.find(m=>m.userData.openingCount>0),anchor=measure(moving??joined.find(m=>m.userData.adjustment?.gemShaft)??joined[0]);
 const pitch=joined[0].userData.renderedLatticePitch,bar=anchor.latticeBar;
 assert.ok(pitch>0&&joined.length===9);
 const rects=joined.map(m=>{const p=measure(m),c=Math.cos(anchor.rotation),s=Math.sin(anchor.rotation),x=p.x-anchor.x,z=p.z-anchor.z;
  return {x:x*c-z*s,z:x*s+z*c,hx:p.hx,hz:p.hz,bars:worldBars(m,anchor)};
 });
 for(const [i,m] of joined.entries()){
  near(m.userData.renderedLatticePitch,pitch);
  near(m.userData.visual.position.x,0);near(m.userData.visual.position.z,0);
  const p=rects[i];
  // Every ordinary grid line belongs to the same fitted axis map. A
  // moving door alone may have its own thin stationary square cut edge.
  const axes=["x","z"].map((axis,k)=>fittedLineOffsets(rects.flatMap(r=>[r[axis]-r[k?"hz":"hx"],r[axis]+r[k?"hz":"hx"]]),pitch));
  if(!m.userData.openingCount)for(const b of p.bars){
   const narrow=Math.min(b.w,b.d),long=Math.max(b.w,b.d);
   if(narrow<bar*.7||long<narrow*3)continue;
   const k=b.w<b.d?0:1,axis=k?"z":"x",v=(b[axis][0]+b[axis][1])/2;
   assert.ok(axes[k].some(at=>Math.abs(at-v)<Math.max(.0002,(bar-narrow)/2+.0002)),`unmatched grid line ${v}`);
  }
  // Boundary intervals contain full cells rather than a leftover sliver.
  for(const [k,axis] of ["x","z"].entries()){
   const half=k?p.hz:p.hx,lo=p[axis]-half,hi=p[axis]+half;
   const lines=axes[k].filter(v=>v>=lo-.0001&&v<=hi+.0001);
   near(lines[0],lo);near(lines.at(-1),hi);
   for(let i=1;i<lines.length;i++){
    const step=lines[i]-lines[i-1];
    assert.ok(step>pitch*.48&&step<pitch*1.52,`irregular cell ${step/pitch} at ${axis}`);
   }
  }
 }
 // Inspect real ribs that touch each of the eight seams. Crossing ribs
 // must have the same phase rather than only matching nominal extents.
 let joins=0;
 for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
  const a=rects[i],b=rects[j];
  for(const axis of ["x","z"]){
   const other=axis==="x"?"z":"x",ha=axis==="x"?a.hx:a.hz,hb=axis==="x"?b.hx:b.hz,oa=other==="x"?a.hx:a.hz,ob=other==="x"?b.hx:b.hz;
   const side=Math.sign(b[axis]-a[axis]);
   if(!side||Math.abs(Math.abs(b[axis]-a[axis])-ha-hb)>.0002)continue;
   const lo=Math.max(a[other]-oa,b[other]-ob)+pitch*.35,hi=Math.min(a[other]+oa,b[other]+ob)-pitch*.35;
   if(hi<=lo)continue;
   const edge=a[axis]+side*ha;
   const cross=(p,outgoing)=>{const pieces=p.bars.filter(q=>{
    const thick=q[other][1]-q[other][0],length=q[axis][1]-q[axis][0],v=(q[other][0]+q[other][1])/2;
    return length>thick*2&&v>lo&&v<hi&&Math.abs(q[axis][outgoing>0?1:0]-edge)<.0002;
   }).map(q=>q[other]).sort((a,b)=>a[0]-b[0]);
    const merged=[];for(const q of pieces){const last=merged.at(-1);if(last&&q[0]<=last[1]+.0002)last[1]=Math.max(last[1],q[1]);else merged.push(q.slice())}
    return new Set(merged.map(([lo,hi])=>(lo+hi)/2));
   };
   const ca=cross(a,side),cb=cross(b,-side),matching=[...ca].filter(v=>[...cb].some(w=>Math.abs(v-w)<.0002));
   assert.ok(matching.length>=2,`No continuous ribs at ${axis} join: ${[...ca]} vs ${[...cb]}`);
   assert.ok([...ca].every(v=>[...cb].some(w=>Math.abs(v-w)<.0002))&&[...cb].every(v=>[...ca].some(w=>Math.abs(v-w)<.0002)),`crossing ribs do not align: ${[...ca]} vs ${[...cb]}`);
   joins++;
  }
 }
 assert.equal(joins,8);
 // Independent pads are only grid bars and four narrow edge rails; no
 // filled concrete-coloured shoulder or frame slab is generated.
 for(const m of models.filter(m=>!m.userData.joinedSides.some(Boolean))){
  const grid=m.userData.visual.children[0].getObjectByName("SquareGrid");
  const detail=grid.geometry.attributes.grateDetailWidth;
  assert.ok(Array.from(detail.array).every(n=>n>0),"independent grate contains a solid filler strip");
  const mesh=m.userData.visual.children[0].getObjectByName("SquareGrid");
  const positions=mesh.geometry.attributes.position,half=measure(m);
  for(const [k,key] of ["getX","getZ"].entries()){
   const h=k?half.hz:half.hx,t=k?"getX":"getZ",centres=[];
   for(let i=0;i<positions.count;i+=36){
    const a=[],b=[];
    for(let j=i;j<i+36;j++){a.push(positions[key](j));b.push(positions[t](j))}
    const width=Math.max(...a)-Math.min(...a),length=Math.max(...b)-Math.min(...b);
    if(length>width*3)centres.push((Math.max(...a)+Math.min(...a))/2);
   }
   const lines=[-h,...new Set(centres.map(v=>Math.round(v*1e6)/1e6)),h].sort((a,b)=>a-b);
   const intervals=lines.slice(1).map((v,i)=>v-lines[i]);
   assert.ok(intervals.every(n=>n>pitch*.48&&n<pitch*1.52),`detached grate has partial cells ${intervals}`);
  }
  const frame=m.userData.visual.children[0].getObjectByName("SquareFrame").geometry.attributes.position;
  assert.ok(frame.count===144,"only four thin outer ribs expected");
  assert.ok(Array.from(m.userData.visual.children[0].getObjectByName("SquareFrame").geometry.attributes.grateDetailWidth.array).every(n=>n>0),"outer ribs must share lattice anti-aliasing");
  for(let i=0;i<frame.count;i+=36){
   const x=[],z=[];for(let k=i;k<i+36;k++){x.push(frame.getX(k));z.push(frame.getZ(k))}
   assert.ok(Math.min(Math.max(...x)-Math.min(...x),Math.max(...z)-Math.min(...z))<=m.userData.preferredLatticeBar+.0002);
  }
 }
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
 inspectSeamlessWorld(placedModels,measure);
 // Simulate old/custom editor placements missing a corner-marker object.
 for(const m of placedModels.filter(m=>Math.min(...m.userData.dropCells)===8)){m.remove(m.userData.grateCornerMesh);delete m.userData.grateCornerMesh;}
 for(const desired of [1.1,1.35,1.6,.75,1]){
  $("editor-grate-size").oninput({target:{value:String(desired)}});
  near(blueprints.grateSize,desired);
  assert.match($("grate-layout-status").textContent,/13\/13 grates in sync/);
  assert.deepEqual(grateJoints(placedModels.map(measure)).map(j=>j.sides),contacts);
  inspectSeamlessWorld(placedModels,measure);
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
 for(const [gap,width,cell] of [[0,0,1],[.25,.85,1.7],[.09,.32,1]]){
  Object.assign(blueprints,{grateGap:gap,grateFrameWidth:width,grateCellSize:cell});
  state.refreshEditor(true);
  inspectSeamlessWorld(placedModels,measure);
 }
 // Explicit toggle leaves existing detailed frame styling available, then
 // returns to one continuous lattice without changing any panel position.
 blueprints.grateSeamless=false;state.refreshEditor(true);
 assert.ok(placedModels.every(m=>!m.userData.seamlessGrate));
 blueprints.grateSeamless=true;state.refreshEditor(true);
 inspectSeamlessWorld(placedModels,measure);
});
