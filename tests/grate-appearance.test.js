import test from "node:test";
import assert from "node:assert/strict";
import {GRATE_STEEL,GRATE_RIM,GRATE_CORNER_COLOUR,upgradeGrateFinish,grateCornerSegments,grateCornerGeometry,grateCornerPreference,saveGrateCornerPreference} from "../grate-appearance.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
test("Reference metallic palette migrates once and preserves future choices",()=>{
 const s={grateColor:0x123456,grateEdgeColor:0x333333},old={...s};upgradeGrateFinish(s,old);
 assert.equal(s.grateColor,GRATE_STEEL);assert.equal(s.grateEdgeColor,GRATE_RIM);assert.equal(s.grateCornerMarks,true);
 s.grateColor=0xff0000;s.grateCornerMarks=false;upgradeGrateFinish(s,s);assert.equal(s.grateColor,0xff0000);assert.equal(s.grateCornerMarks,false);
});
test("Four angle accents fit inside every rectangular grate without changing its bounds",()=>{
 for(const [hx,hz] of [[3.6,3.6],[2,20],[20,2],[.5,.5]]){
  const marks=grateCornerSegments(hx,hz);assert.equal(marks.length,8);
  for(const [x,z,w,d] of marks){assert.ok(Math.abs(x)+w/2<=hx+1e-9);assert.ok(Math.abs(z)+d/2<=hz+1e-9)}
  const geometry=grateCornerGeometry(hx,hz);geometry.computeBoundingBox();
  assert.ok(Math.abs(geometry.boundingBox.max.x-hx)<1e-5);assert.ok(Math.abs(geometry.boundingBox.max.z-hz)<1e-5);
  geometry.dispose();
 }
 const s={grateSize:1,grateDepth:1,...squareGrateDefaults,grateColor:GRATE_STEEL};
 for(const drop of [false,true]){
  const g=straightGrate(s,drop);assert.ok(g.scene.getObjectByName("SquareGrid").material.metalness>.32);
  assert.ok(g.scene.getObjectByName("SquareGrid").geometry.attributes.color);
 }
});
test("One preference toggles all level views and survives reload",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 assert.equal(grateCornerPreference(storage,true),true);saveGrateCornerPreference(storage,false);
 assert.equal(grateCornerPreference(storage,true),false);saveGrateCornerPreference(storage,true);
 assert.equal(grateCornerPreference(storage,false),true);
});

test("blue steel upgrade retains custom paint and trim follows the frame",()=>{
 const settings={...squareGrateDefaults,grateFinishVersion:1,grateDepth:1,grateColor:0x91a3af,grateEdgeColor:0x334455};
 upgradeGrateFinish(settings);
 assert.equal(settings.grateColor,GRATE_STEEL);
 assert.equal(settings.grateEdgeColor,0x334455);
 const {scene,updateGrate}=straightGrate(settings,true);
 const trim=scene.getObjectByName("FrameTrim");
 for(const cells of [[32,16],[48,40]]){
   const dims=updateGrate(settings,cells);
   trim.geometry.computeBoundingBox();
   const max=trim.geometry.boundingBox.max;
   assert.ok(Math.abs(max.x-3.6-dims.grateExtension[0])<1e-5);
   assert.ok(Math.abs(max.z-3.6-dims.grateExtension[1])<1e-5);
 }
 updateGrate({...settings,grateFrameWidth:0});
 assert.equal(trim.geometry.attributes.position.count,0);
});
