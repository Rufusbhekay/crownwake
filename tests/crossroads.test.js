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

test("Crossroads walkways have matching apparent widths at the normal gameplay camera angle",async()=>{
 const {balanceCrossroadsWalkways,walkwayProjectionRatio,snapCrossroadsGrates,resizeGrateLayout}=await import("../crossroads.js");
 const {withCentralGemShaft}=await import("../gem-control.js");
 const {grateJoints}=await import("../grate-joints.js");
 const THREE=await import("../vendor/three.module.js");
 const settings={...squareGrateDefaults,mapSize:5,mapDepth:5,grateSize:1};
 const legacy={settings,models:snapCrossroadsGrates(crossroadsLayout(settings),settings),scene:{player:{x:15,z:15},enemies:[]}};
 // Also cover a published level where a side trap has already been enabled.
 const published=withCentralGemShaft(legacy),before=structuredClone(published);
 const level=balanceCrossroadsWalkways(published);
 assert.equal(level.settings.crossroadsWalkwayVersion,1);
 assert.deepEqual(published,before);
 assert.deepEqual(level.models.slice(8),before.models.slice(8));
 assert.deepEqual(balanceCrossroadsWalkways(level),level);
 const panels=()=>levelGrateFootprints(level.models,level.settings).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
 const initial=panels();
 const joined=grateJoints(initial);
 assert.equal(joined.flatMap(j=>j.sides).filter(Boolean).length,16);
 const arms=initial.filter((p,i)=>joined[i].sides.some(Boolean)&&Math.hypot(p.x,p.z)>1);
 assert.equal(arms.length,8);
 const ratio=walkwayProjectionRatio(arms[0].rotation);
 const h=arms.filter(p=>p.hx>p.hz),v=arms.filter(p=>p.hz>p.hx);
 assert.equal(h.length,4);assert.equal(v.length,4);
 for(const p of h)assert.ok(Math.abs(p.hz-h[0].hz)<1e-6);
 for(const p of v)assert.ok(Math.abs(p.hx-h[0].hz*ratio)<1e-6);
 // Project the physical widths locally at gameplay focus, not merely count
 // cells. The perspective difference should be imperceptible at crossings.
 const camera=new THREE.PerspectiveCamera(37,1.5,.1,500);
 camera.position.set(11,18,18);camera.lookAt(0,.4,0);camera.updateMatrixWorld();
 const c=h[0].c,s=h[0].s;
 function projected(x,z){
  return new THREE.Vector3(c*x+s*z,0,-s*x+c*z).project(camera);
 }
 const a=projected(-v[0].hx,0),b=projected(v[0].hx,0),f=projected(0,-h[0].hz),g=projected(0,h[0].hz);
 const horizontal=Math.abs(b.x-a.x)*camera.aspect,vertical=Math.abs(g.y-f.y);
 assert.ok(Math.abs(horizontal/vertical-1)<.045, JSON.stringify({horizontal,vertical}));
 const prev={...level.settings};level.settings.grateSize=1.3;resizeGrateLayout(level,prev);
 const resized=panels(),factor=level.settings.grateSize;
 assert.deepEqual(grateJoints(resized).map(j=>j.sides),joined.map(j=>j.sides));
 resized.forEach((p,i)=>{assert.ok(Math.abs(p.hx-initial[i].hx*factor)<1e-5);assert.ok(Math.abs(p.hz-initial[i].hz*factor)<1e-5)});
});
