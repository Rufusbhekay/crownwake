import test from "node:test";
import assert from "node:assert/strict";
import {GRATE_STEEL,GRATE_RIM,GRATE_CORNER_COLOUR,upgradeGrateFinish,grateCornerSegments,grateCornerGeometry,grateCornerPreference,saveGrateCornerPreference,grateDetailVisibility} from "../grate-appearance.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import * as THREE from "../vendor/three.module.js";
test("Grate minification preserves resolved detail and reduces subpixel glints smoothly",()=>{
 assert.equal(grateDetailVisibility(0,.03),1);
 assert.equal(grateDetailVisibility(.02,.01),1);
 assert.equal(grateDetailVisibility(.02,.10),0);
 assert.ok(grateDetailVisibility(.02,.02)>grateDetailVisibility(.02,.04));
});
test("Fine grid and moving hatch ribs share one opaque shaded pass; frames retain original finish",()=>{
 const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
 for(const drop of [false,true]){
  const {scene,updateGrate}=straightGrate(settings,drop);
  updateGrate(settings,[48,32],4,123,[.7,1,1.2],true);
  const frame=scene.getObjectByName("SquareFrame"),grid=scene.getObjectByName("SquareGrid");
  const fine=mesh=>Array.from(mesh.geometry.attributes.grateDetailWidth.array);
  assert.ok(fine(frame).every(v=>v===0));
  assert.ok(fine(grid).some(v=>v>0));
  for(const leaf of scene.dropLeaves??[]){assert.ok(fine(leaf).some(v=>v>0));assert.ok(fine(leaf).some(v=>v===0))}
  for(const mesh of scene.children){
   assert.equal(mesh.geometry.attributes.position.count,mesh.geometry.attributes.grateDetailWidth.count);
   assert.equal(mesh.material,grid.material);assert.equal(mesh.material.transparent,false);
  }
  const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  grid.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/vGrateDetailWidth = grateDetailWidth/);
  assert.match(shader.fragmentShader,/dFdx\(vViewPosition\)/);
  assert.match(shader.fragmentShader,/roughnessFactor = mix/);
 }
});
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

test("silver lattice migrates legacy steel while retaining custom edge paint",()=>{
 const settings={grateFinishVersion:1,grateColor:0x91a3af,grateEdgeColor:0x354673,grateCornerMarks:false};
 upgradeGrateFinish(settings);
 assert.equal(settings.grateColor,GRATE_STEEL);
 assert.equal(settings.grateEdgeColor,0x354673);
 assert.equal(settings.grateCornerMarks,false);
 const {scene}=straightGrate({...squareGrateDefaults,grateDepth:1,grateColor:GRATE_STEEL},true);
 const {color,normal}=scene.getObjectByName("SquareGrid").geometry.attributes;
 const up=Array.from({length:36},(_,i)=>i).find(i=>normal.getY(i)>.99);
 assert.ok(color.getX(up)>color.getX(0));
});

test("angle highlight colour is a saved independent swatch for all grate and shaft corners",async()=>{
 const {readFileSync}=await import("node:fs");
 const {careerMap}=await import("../career-levels.js");
 const {withCentralGemShaft}=await import("../gem-control.js");
 const {sharedGrateGridSettings}=await import("../level-json.js");
 const old={grateColor:0x123456,grateEdgeColor:0x333333};
 upgradeGrateFinish(old,{...old});
 assert.equal(old.grateCornerColor,GRATE_CORNER_COLOUR);
 assert.equal(squareGrateDefaults.grateCornerColor,GRATE_CORNER_COLOUR);
 old.grateCornerColor=0;upgradeGrateFinish(old,old);assert.equal(old.grateCornerColor,0);
 assert.equal(sharedGrateGridSettings(old).grateCornerColor,0);
 const level=withCentralGemShaft(JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))));
 level.settings.grateCornerMarks=true;level.settings.grateCornerColor=0xffc000;
 const map=careerMap(level);
 const accents=(map.match(/fill="#ffc000"/g)||[]).length;
 assert.ok(accents>8,"shared highlight includes the outer and shaft angles");
 const withoutShaft=structuredClone(level);
 withoutShaft.models.forEach(m=>{if(m.adjustment)delete m.adjustment.gemShaft});
 assert.equal(accents-(careerMap(withoutShaft).match(/fill="#ffc000"/g)||[]).length,8);
 level.settings.grateCornerMarks=false;assert.doesNotMatch(careerMap(level),/fill="#ffc000"/);
 const game=readFileSync(new URL("../game.js",import.meta.url),"utf8");
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const preview=readFileSync(new URL("../career-preview.js",import.meta.url),"utf8");
 assert.match(game,/tintGrateHighlights\(data.grateCornerMesh.geometry,blueprints\)/);
 assert.match(html,/data-floor-key="grateCornerColor"/);
 assert.match(preview,/MeshBasicMaterial\(\{color:level.settings.grateCornerColor\?\?GRATE_CORNER_COLOUR\}\)/);
});


test("gem shaft L marks use an independent colour in one live batched geometry and career preview",async()=>{
 const {grateHighlightGeometry,tintGrateHighlights}=await import("../grate-appearance.js");
 const {careerMap}=await import("../career-levels.js");
 const {withCentralGemShaft}=await import("../gem-control.js");
 const {readFileSync}=await import("node:fs");
 const settings={grateCornerColor:0xffc000,gemShaftCornerColor:0x0066ff};
 const geometry=grateHighlightGeometry(4,3,[],.8,settings);
 const colours=geometry.attributes.color;
 const shaftStart=geometry.userData.shaftStart;
 assert.ok(shaftStart>0&&shaftStart<colours.count);
 assert.ok(Math.abs(colours.getX(0)-1)<1e-6);assert.equal(colours.getX(shaftStart),0);assert.equal(colours.getZ(shaftStart),1);
 const previous=colours.array.slice();
 tintGrateHighlights(geometry,{...settings,gemShaftCornerColor:0xff0000});
 assert.equal(geometry.attributes.color,colours);
 assert.deepEqual(colours.array.slice(0,shaftStart*3),previous.slice(0,shaftStart*3));
 for(let i=shaftStart;i<colours.count;i++)assert.deepEqual([colours.getX(i),colours.getY(i),colours.getZ(i)],[1,0,0]);
 const level=withCentralGemShaft(JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))));
 Object.assign(level.settings,settings,{grateCornerMarks:true});
 const map=careerMap(level);
 assert.equal((map.match(/fill="#0066ff"/g)||[]).length,8);
 assert.ok((map.match(/fill="#ffc000"/g)||[]).length>8);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/data-floor-key="gemShaftCornerColor"/);
});
