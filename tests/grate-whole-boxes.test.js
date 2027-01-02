import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {grateBoxUnits,snapGrateCount,readAdjustment,dropCellCounts,FIXED_GRATE_KEY,DROP_GRATE_KEY,applyModelTransform} from "../blueprint-transforms.js";
import {squareGrateDefaults,straightGrate,panelSize} from "../square-grate.js";
import {levelGrateFootprints,refineCrossroads,wholeCrossroadsLayout,crossroadsLayout} from "../crossroads.js";
import {careerPropLayout} from "../career-preview.js";
import * as THREE from "../vendor/three.module.js";
const s={...squareGrateDefaults,grateDepth:1,grateSize:1};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
test("Stretch counts snap to full boxes at all slider sizes, with no fractional terminal box",()=>{
 for(let units=4;units<=12;units++)for(let n=0;n<=240;n++){
   const count=snapGrateCount(n,units);
   assert.equal(count%units,0);assert.ok(count>=6&&count<=192);
 }
 for(const units of [4,7,8,12]){
  const cfg={...s,grateBoxSize:units},a=readAdjustment({boxSnap:true,cells:[31,47],cellReferenceSize:1});
  assert.equal(a.boxSnap,true);assert.ok(dropCellCounts(cfg,a).every(n=>n%grateBoxUnits(cfg)===0));
 }
});
test("A snapped centre grate grows by exactly one full bay, retaining the same square bay pitch and no excess strips",()=>{
 const g=straightGrate(s,true);
 for(const units of [4,8,11,12]){
  const cfg={...s,grateBoxSize:units};
  for(const nx of [units*3,units*4,units*5]){
   const nz=units*4,d=g.updateGrate(cfg,[nx,nz],2,57,[1,1,1],true);
   assert.equal(d.boxColumns,nx/units);assert.equal(d.boxRows,nz/units);
   const p=panelSize(cfg.grateFrameWidth,cfg.grateGap,nx,nz,true,units);
   near(d.grateBoxSpan,units*p.step);
   near(p.hx-cfg.grateFrameWidth-cfg.grateGap-d.boxColumns*d.grateBoxSpan/2,.088*p.ratio);
   near(p.hz-cfg.grateFrameWidth-cfg.grateGap-d.boxRows*d.grateBoxSpan/2,.088*p.ratio);
   const wider=panelSize(cfg.grateFrameWidth,cfg.grateGap,nx+units,nz,true,units);
   near(2*(wider.hx-p.hx),d.grateBoxSpan);near(wider.hz,p.hz);
   assert.ok(g.scene.dropLeaves.every(l=>Math.abs(l.userData.halfX-l.userData.halfZ)<1e-9));
  }
 }
});
test("All authored Level 2 panels have whole boxes, no mesh stretch, and touching T-junctions",()=>{
 const level=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))),cfg={...s,...level.settings};
 const records=level.models.filter(m=>m.key===FIXED_GRATE_KEY||m.key===DROP_GRATE_KEY);
 assert.equal(records.length,13);
 for(const m of records){
  assert.ok(m.adjustment.boxSnap&&m.adjustment.cells.every(n=>n%grateBoxUnits(cfg)===0));
  const g=new THREE.Group(),b=new THREE.Group(),visual=new THREE.Group();
  g.add(b);b.add(visual);const geom=straightGrate(cfg,m.key===DROP_GRATE_KEY);visual.add(geom.scene);
  g.userData={placedModelKey:m.key,visual,adjustment:m.adjustment,updateGrate:geom.updateGrate};
  applyModelTransform(g,cfg);
  assert.deepEqual(visual.scale.toArray(),[1,1,1]);
  assert.equal(g.userData.boxColumns,m.adjustment.cells[0]/grateBoxUnits(cfg));
  assert.equal(g.userData.boxRows,m.adjustment.cells[1]/grateBoxUnits(cfg));
 }
 const footprints=levelGrateFootprints(records,cfg);
 const [centre,...fixed]=footprints;
 const local=p=>[p.x*p.c-p.z*p.s,p.x*p.s+p.z*p.c];
 for(let i=0;i<8;i+=2){
  const [cap,stem]=fixed.slice(i,i+2),axis=i===0||i===4?1:0,k=axis?"hz":"hx";
  near(Math.abs(local(cap)[axis]-local(stem)[axis]),cap[k]+stem[k]);
  near(Math.abs(local(stem)[axis]-local(centre)[axis]),stem[k]+centre[k]);
 }
 const prop=careerPropLayout(level);assert.equal(prop.grates.length,13);
 for(const g of prop.grates)assert.ok(g.cells.every(n=>n%grateBoxUnits(cfg)===0));
});
test("Migration preserves custom objects, orientation, center hatch and previous source",()=>{
 const cfg={...s,mapSize:5,mapDepth:5};
 const old={settings:cfg,models:[...crossroadsLayout(cfg),{key:"builtin:health-refill",x:2,z:1}],scene:{player:{x:100,z:100},enemies:[]}};
 const snapshot=structuredClone(old),updated=refineCrossroads(old);
 assert.deepEqual(old,snapshot);
 assert.deepEqual(updated.models.at(-1),old.models.at(-1));
 assert.deepEqual(updated.scene,old.scene);
 assert.deepEqual(updated.models.filter(m=>m.key===DROP_GRATE_KEY).map(m=>[m.x,m.z]),[[0,0]]);
 assert.ok(wholeCrossroadsLayout(cfg).every(m=>m.adjustment.boxSnap));
});

test("Restored pre-01:56 resizing leaves fixed pads unchanged while drop grates add complete bays",()=>{
 const cfg={...s,grateSize:1,grateBoxSize:8,grateHeight:1};
 for(const key of [FIXED_GRATE_KEY,DROP_GRATE_KEY]){
  const adjustment={boxSnap:true,cells:[24,8],cellReferenceSize:1,scale:[1,1,1]};
  const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
  group.add(bounce);bounce.add(visual);
  const geom=straightGrate(cfg,key===DROP_GRATE_KEY,key===FIXED_GRATE_KEY);visual.add(geom.scene);
  group.userData={placedModelKey:key,visual,adjustment,updateGrate:geom.updateGrate};
  applyModelTransform(group,cfg);
  const original=group.userData.grateExtension.slice();
  applyModelTransform(group,{...cfg,grateSize:2});
  if(key===FIXED_GRATE_KEY){
   assert.deepEqual(group.userData.dropCells,[24,8]);
   assert.deepEqual(group.userData.grateExtension,original);
  }else{
   assert.deepEqual(group.userData.dropCells,[48,16]);
   assert.ok(group.userData.grateExtension.every((v,i)=>v>original[i]));
  }
  assert.deepEqual(visual.scale.toArray(),[1,1,1]);
 }
});
