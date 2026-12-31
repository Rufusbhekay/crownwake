import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeCrossroads,crossroadsLayout,CROSSROADS_VERSION,fixedGrateFootprint,levelGrateFootprints} from "../crossroads.js";
import {FIXED_GRATE_KEY,DROP_GRATE_KEY,readAdjustment} from "../blueprint-transforms.js";
import {careerPropLayout} from "../career-preview.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import {installLevelCopyDesign,duplicateLevel,readLevelCopies,saveLevelCopy} from "../level-json.js";
import {campaignSpawn} from "../campaign-spawn.js";
import {mapBounds,arenaOrigin} from "../map-window.js";
import {onGrate} from "../grate-pickups.js";
const baseline=JSON.parse(readFileSync(new URL("../levels/current-level.json",import.meta.url)));
const source=()=>structuredClone(baseline);
const mem=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
test("Crossroads has four T arms/four pads and a single central drop grate; source stays unchanged",()=>{
 const original=source(),previous=structuredClone(original);
 original.models.push({key:DROP_GRATE_KEY,x:12,z:8});previous.models.push({key:DROP_GRATE_KEY,x:12,z:8});
 const copy=makeCrossroads(original);
 assert.deepEqual(original,previous);
 assert.equal(copy.settings.pavingStyle,6);
 assert.equal(copy.models.filter(m=>m.key===FIXED_GRATE_KEY).length,12);
 assert.deepEqual(copy.models.filter(m=>m.key===DROP_GRATE_KEY).map(m=>[m.x,m.z]),[[0,0]]);
 assert.deepEqual(copy.models.filter(m=>m.key!==FIXED_GRATE_KEY&&m.key!==DROP_GRATE_KEY),baseline.models);
 assert.equal(careerPropLayout(copy).grates.length,13);
 assert.ok(copy.models.filter(m=>m.key===FIXED_GRATE_KEY).every(m=>readAdjustment(m.adjustment)));
});
test("Fixed grate lattice never acquires opening doors, and the centre remains a drop grate",()=>{
 const s={grateSize:1,grateDepth:1,grateColor:0x596477,...squareGrateDefaults};
 const staticGrate=straightGrate(s,false),drop=straightGrate(s,true);
 const map=crossroadsLayout({...s,mapSize:5,mapDepth:5}),m=map[0];
 staticGrate.updateGrate(s,m.adjustment.cells);
 assert.equal(staticGrate.scene.dropLeaves,undefined);
 assert.equal(staticGrate.updateGrate(s,m.adjustment.cells).openingCount,0);
 const middle=map.at(-1);
 assert.ok(drop.updateGrate(s,middle.adjustment.cells,6,1202).openingCount>0);
 assert.equal(middle.key,DROP_GRATE_KEY);
});
test("Crossroads exact joining and spawn clearance work at supported sizes",()=>{
 for(const [w,d] of [[3,3],[5,5],[5,7],[21,21],[3,21]]){
  const s={...squareGrateDefaults,mapSize:w,mapDepth:d,grateSize:1},models=crossroadsLayout(s),grates=levelGrateFootprints(models,s);
  assert.equal(grates.length,models.length);
  for(const m of models)assert.ok(readAdjustment(m.adjustment),JSON.stringify(m));
  // All fixed panels maintain their exact authored positions in the prop.
  const layout=careerPropLayout({settings:s,models});
  assert.equal(layout.grates.length,grates.length);
  for(const m of models.filter(m=>m.key===FIXED_GRATE_KEY)){
    const footprint=fixedGrateFootprint(m,s),preview=layout.grates.find(p=>p.key===FIXED_GRATE_KEY&&p.x===m.x*layout.scale&&p.z===m.z*layout.scale);
    assert.ok(preview);
    assert.ok(Math.abs(preview.hx-footprint.hx*layout.scale)<1e-5);
  }
  const start=campaignSpawn(mapBounds(arenaOrigin,w,0,d),grates,3,[],0,()=>.5);
  assert.ok(start&&!onGrate(grates,start,3),[w,d]);
 }
});
test("Installing the selected redesign preserves original and previous duplicate, only once",()=>{
 const store=mem(),original=source(),old=source();old.settings.mapDepth=7;duplicateLevel(store,original,old);
 const redesigned=makeCrossroads(old);
 const saved=installLevelCopyDesign(store,original,redesigned,CROSSROADS_VERSION);
 assert.deepEqual(saved.original,original);assert.deepEqual(saved.priorCopy,old);
 assert.deepEqual(saved.copy,redesigned);
 const edited=structuredClone(redesigned);edited.settings.mapSize=6;saveLevelCopy(store,edited);
 installLevelCopyDesign(store,original,redesigned,CROSSROADS_VERSION);
 assert.deepEqual(readLevelCopies(store).copy,edited);assert.deepEqual(readLevelCopies(store).priorCopy,old);
});

import {CROSSROADS_GAME_SCALE,CROSSROADS_PREVIEW_SCALE,compactCrossroads,wholeCrossroadsLayout} from "../crossroads.js";
test("Crossroads gameplay is 35% smaller while the Career display restores the connected pattern",()=>{
 const original=source(),s={...squareGrateDefaults,...original.settings};
 const large=crossroadsLayout(s,1),small=crossroadsLayout(s);
 const compact=makeCrossroads(original),preview=careerPropLayout(compact),snapped=wholeCrossroadsLayout(s);
 assert.equal(compact.settings.gratePreviewScale,CROSSROADS_PREVIEW_SCALE);
 assert.equal(CROSSROADS_GAME_SCALE,.65);
 for(let i=0;i<12;i++){
   const old=fixedGrateFootprint(large[i],s),current=fixedGrateFootprint(small[i],s);
   // All outer T bars and pads shrink toward the centre exactly. The inner
   // stems meet a centre grate which is quantized to full grid cells.
   assert.ok(Math.abs(current.hx/old.hx-.65)<.04);
   assert.ok(Math.abs(current.hz/old.hz-.65)<.04);
   const p=preview.grates[i],adjusted=fixedGrateFootprint(snapped[i],s);
   // Whole-box snapping now permits a small layout adjustment; preview
   // must reflect the exact new gameplay footprint with uniform emphasis.
   assert.ok(Math.abs(p.x/preview.scale-snapped[i].x*CROSSROADS_PREVIEW_SCALE)<1e-5);
   assert.ok(Math.abs(p.z/preview.scale-snapped[i].z*CROSSROADS_PREVIEW_SCALE)<1e-5);
   assert.ok(Math.abs(p.hx/preview.scale-adjusted.hx*CROSSROADS_PREVIEW_SCALE)<1e-5);
 }
});
test("Existing edited Crossroads copy is compacted without losing other objects or the original backup",()=>{
 const original=source(),old=structuredClone(original);old.models=[...old.models,...crossroadsLayout(old.settings,1)];
 const fixed=old.models.find(m=>m.key===FIXED_GRATE_KEY);fixed.x+=2;
 const moved=compactCrossroads(old),actual=moved.models.find(m=>m.key===FIXED_GRATE_KEY);
 assert.ok(Math.abs(actual.x-fixed.x*.65)<1e-8);
 assert.deepEqual(moved.models.filter(m=>m.key!==FIXED_GRATE_KEY&&m.key!==DROP_GRATE_KEY),original.models);
 const store=mem();duplicateLevel(store,original,old);installLevelCopyDesign(store,original,old,"crossroads-v1");
 installLevelCopyDesign(store,original,moved,CROSSROADS_VERSION);
 const saved=readLevelCopies(store);assert.deepEqual(saved.original,original);assert.deepEqual(saved.priorCopy,old);assert.deepEqual(saved.previousDesignCopy,old);
});
