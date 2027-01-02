import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../vendor/three.module.js";
import {resizeGrateLayout,levelGrateFootprints,fixedGrateFootprint,reflowLevelGrates,closeWalkwayGaps} from "../crossroads.js";
import {grateJoints} from "../grate-joints.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import {FIXED_GRATE_KEY,DROP_GRATE_KEY,grateLayoutSpec,readAdjustment,applyModelTransform} from "../blueprint-transforms.js";
import {pickupGrates} from "../grate-pickups.js";
import {withCentralGemShaft} from "../gem-control.js";
const config={...squareGrateDefaults,grateSize:1,grateHeight:1,grateDepth:1};
const near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
const map=()=>withCentralGemShaft(JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))));
const footprints=l=>levelGrateFootprints(l.models,l.settings).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
function separation(a,b){
 const axes=p=>[[p.c,-p.s],[p.s,p.c]],extent=(p,[x,z])=>Math.abs(x*p.c-z*p.s)*p.hx+Math.abs(x*p.s+z*p.c)*p.hz;
 return Math.max(...[...axes(a),...axes(b)].map(u=>Math.abs((b.x-a.x)*u[0]+(b.z-a.z)*u[1])-extent(a,u)-extent(b,u)));
}

test("whole Crossroads layout keeps aspect, contacts, separation and orientation through slider sweep and reload",()=>{
 const level=map();level.settings={...config,...level.settings,grateSize:1};
 const source=structuredClone(level),base=footprints(level),links=grateJoints(base).map(p=>p.sides);
 for(const desired of [.5,.8,1,1.1,1.25,1.5,2,4,8,1.2,.5,1]){
  const previous={...level.settings};level.settings.grateSize=desired;resizeGrateLayout(level,previous);
  const actual=level.settings.grateSize,now=footprints(level);
  assert.deepEqual(grateJoints(now).map(p=>p.sides),links);
  for(let i=0;i<base.length;i++){
   near(now[i].x,base[i].x*actual);near(now[i].z,base[i].z*actual);
   near(now[i].hx,base[i].hx*actual);near(now[i].hz,base[i].hz*actual);near(now[i].rotation,base[i].rotation);
  }
  for(let i=0;i<now.length;i++)for(let j=i+1;j<now.length;j++){
   near(separation(now[i],now[j]),separation(base[i],base[j])*actual);
   assert.ok(separation(now[i],now[j])>=-1e-5,"grates overlapped");
  }
  // Reload the same saved layout; the proportions must not be applied twice.
  const reloaded=JSON.parse(JSON.stringify(level));closeWalkwayGaps(reloaded);
  assert.deepEqual(footprints(reloaded),now);
 }
 assert.equal(level.settings.grateSize,1);
 for(const [i,m] of level.models.entries()){near(m.x,source.models[i].x);near(m.z,source.models[i].z)}
});
test("actual procedural meshes add full square bays and match the mathematical footprint",()=>{
 const level=map();level.settings={...config,...level.settings,grateSize:1,mapSize:10,mapDepth:10};
 const before={...level.settings};level.settings.grateSize=1.6;resizeGrateLayout(level,before);
 assert.ok(level.settings.grateSize>1);
 for(const record of level.models.filter(m=>[FIXED_GRATE_KEY,DROP_GRATE_KEY].includes(m.key))){
   const spec=grateLayoutSpec(level.settings,readAdjustment(record.adjustment));
   const f=fixedGrateFootprint(record,level.settings)??pickupGrates([record],level.settings)[0];
   const group=new THREE.Group(),bounce=new THREE.Group(),visual=new THREE.Group();
   group.add(bounce);bounce.add(visual);const geom=straightGrate(level.settings,record.key===DROP_GRATE_KEY,record.key===FIXED_GRATE_KEY);
   visual.add(geom.scene);group.userData={placedModelKey:record.key,visual,adjustment:record.adjustment,updateGrate:geom.updateGrate};
   applyModelTransform(group,level.settings);
   assert.ok(spec.cells.every(n=>n%8===0));
   assert.deepEqual(visual.scale.toArray(),[1,1,1]);
   near(f.hx,3.6+group.userData.grateExtension[0]);near(f.hz,3.6+group.userData.grateExtension[1]);
   assert.ok(spec.cells[0]>=spec.baseCells[0]&&spec.cells[1]>=spec.baseCells[1]);
   if(record.adjustment.gemShaft)near(f.gemShaftHalf,group.userData.gemShaftHalf);
 }
});
test("shared-level settings use the same coherent layout resize",()=>{
 const l=map();l.settings={...config,...l.settings,mapSize:10,mapDepth:10,grateSize:1};
 const before={...l.settings},base=footprints(l);l.settings.grateSize=1.3;
 reflowLevelGrates(l,before);
 for(const [i,p] of footprints(l).entries()){near(p.x,base[i].x*1.3);near(p.z,base[i].z*1.3);near(p.hx,base[i].hx*1.3);near(p.hz,base[i].hz*1.3)}
});
