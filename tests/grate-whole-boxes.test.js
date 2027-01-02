import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {grateBoxUnits,snapGrateCount,readAdjustment,dropCellCounts,FIXED_GRATE_KEY,DROP_GRATE_KEY,applyModelTransform,seedFixedGrateReference} from "../blueprint-transforms.js";
import {squareGrateDefaults,straightGrate,panelSize} from "../square-grate.js";
import {levelGrateFootprints,refineCrossroads,wholeCrossroadsLayout,crossroadsLayout,fixedGrateFootprint,reflowLevelGrates} from "../crossroads.js";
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


test("Global size scales detached fixed pads and drop grates using whole cells, matching collision and preview dimensions",()=>{
 const cfg={...s,grateHeight:1};
 for(const key of [FIXED_GRATE_KEY,DROP_GRATE_KEY]){
  // Same dimensions as the small independent Crossroads pads.
  const m={key,x:25,z:32,adjustment:{boxSnap:true,cells:[24,8],cellReferenceSize:1,scale:[1,1,1]}};
  const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
  group.add(bounce);bounce.add(visual);
  const geom=straightGrate(cfg,key===DROP_GRATE_KEY,key===FIXED_GRATE_KEY);visual.add(geom.scene);
  group.userData={placedModelKey:key,visual,adjustment:m.adjustment,updateGrate:geom.updateGrate};
  applyModelTransform(group,cfg);
  const initial=group.userData.grateExtension.slice(),pitch=group.userData.gratePitch;
  const larger={...cfg,grateSize:2};
  assert.equal(applyModelTransform(group,larger),true);
  assert.deepEqual(group.userData.dropCells,[48,16]);
  assert.ok(group.userData.grateExtension.every((v,i)=>v>initial[i]));
  assert.equal(group.userData.gratePitch,pitch);
  assert.deepEqual(visual.scale.toArray(),[1,1,1]);
  const footprint=key===FIXED_GRATE_KEY?fixedGrateFootprint(m,larger):levelGrateFootprints([m],larger)[0];
  near(footprint.hx,3.6+group.userData.grateExtension[0]);
  near(footprint.hz,3.6+group.userData.grateExtension[1]);
  applyModelTransform(group,cfg);
  assert.deepEqual(group.userData.dropCells,[24,8]);
  near(group.userData.grateExtension[0],initial[0]);near(group.userData.grateExtension[1],initial[1]);
 }
});
test("Legacy fixed grates keep their existing footprint at non-default save sizes, then follow the global slider",()=>{
 const old={key:FIXED_GRATE_KEY,x:8,z:12,adjustment:{cells:[24,8],boxSnap:true,scale:[1,1,1]}};
 const settings={...s,grateSize:1.5};
 const migrated=seedFixedGrateReference(old,settings);
 assert.equal(migrated.adjustment.cellReferenceSize,1.5);
 assert.equal(old.adjustment.cellReferenceSize,undefined);
 assert.deepEqual(fixedGrateFootprint(migrated,settings).cells,[24,8]);
 const level={settings:{...settings,grateSize:3},models:[migrated]};
 reflowLevelGrates(level,settings);
 const result=fixedGrateFootprint(level.models[0],level.settings);
 assert.deepEqual(result.cells,[48,16]);
 assert.equal(result.x,old.x);assert.equal(result.z,old.z);
 assert.equal(seedFixedGrateReference(migrated,level.settings),migrated);
});
test("Unsnapped legacy fixed grates grow proportionally without changing their height",()=>{
 const cfg={...s,grateSize:1.5,grateHeight:1};
 const m=seedFixedGrateReference({key:FIXED_GRATE_KEY,x:0,z:0,adjustment:{cells:[24,12],scale:[1.1,1,.9]}},cfg);
 const small=fixedGrateFootprint(m,cfg),larger={...cfg,grateSize:3},big=fixedGrateFootprint(m,larger);
 near(big.hx,small.hx*2);near(big.hz,small.hz*2);
 const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();group.add(bounce);bounce.add(visual);
 const geom=straightGrate(cfg,false,true);visual.add(geom.scene);group.userData={placedModelKey:m.key,visual,adjustment:m.adjustment,updateGrate:geom.updateGrate};
 applyModelTransform(group,larger);
 near(visual.scale.x,2.2);near(visual.scale.y,1);near(visual.scale.z,1.8);
 near(big.hx,(3.6+group.userData.grateExtension[0])*visual.scale.x);
});


import {grateJoints} from "../grate-joints.js";
test("Global grate size reflows Crossroads joints and leaves detached pads anchored",()=>{
 const level=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
 const before={...s,...level.settings,grateSize:1};
 level.settings={...before,grateSize:2};
 const panels=cfg=>levelGrateFootprints(level.models,cfg).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
 const initial=panels(before),links=grateJoints(initial).map(g=>g.sides);
 const isolated=initial.map((p,i)=>({p,i})).filter(({i})=>!links[i].some(Boolean));
 assert.equal(isolated.length,4);
 reflowLevelGrates(level,before);
 const updated=panels(level.settings),after=grateJoints(updated);
 for(let i=0;i<links.length;i++)for(let j=0;j<4;j++)if(links[i][j])assert.equal(after[i].sides[j],true);
 for(const {p,i} of isolated){near(updated[i].x,p.x);near(updated[i].z,p.z);assert.ok(updated[i].hx>p.hx&&updated[i].hz>p.hz)}
});

test("Every actual independent Crossroads pad responds to each fine slider increment, with no partial bays or non-square stretch",()=>{
 const level=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
 const cfg={...s,...level.settings,grateSize:1,grateBoxSize:8};
 const pads=level.models.filter(m=>m.key===FIXED_GRATE_KEY&&Math.min(...m.adjustment.cells)===8)
   .map(m=>seedFixedGrateReference(m,cfg));
 assert.equal(pads.length,4);
 for(const m of pads){
  const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
  group.add(bounce);bounce.add(visual);const geom=straightGrate(cfg,false,true);visual.add(geom.scene);
  group.userData={placedModelKey:m.key,visual,adjustment:m.adjustment,updateGrate:geom.updateGrate};
  let previous;
  for(let i=2;i<=160;i++){
   const settings={...cfg,grateSize:i*.05};
   const f=fixedGrateFootprint(m,settings);
   assert.ok(f.cells.every(n=>n%8===0&&n<=192));
   if(previous){assert.ok(f.hx>previous.hx&&f.hz>previous.hz,`pad did not grow at ${settings.grateSize}`)}
   previous=f;
   applyModelTransform(group,settings);
   near(visual.scale.x,visual.scale.z);
   near(visual.scale.y,1);
   near(f.hx,(3.6+group.userData.grateExtension[0])*visual.scale.x);
   near(f.hz,(3.6+group.userData.grateExtension[1])*visual.scale.z);
   near(f.x,m.x);near(f.z,m.z);
  }
  applyModelTransform(group,cfg);
  assert.deepEqual(group.userData.dropCells,m.adjustment.cells);
  near(visual.scale.x,1);near(visual.scale.z,1);
 }
});
