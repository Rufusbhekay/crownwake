import {saveGrateSwatches} from "../saved-colours.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {syncGrateGridSettings,sharedGrateGridKeys,sharedGrateGridSettings,duplicateLevel,readLevelCopies,saveLevelCopy} from "../level-json.js";
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}};
const original=JSON.parse(readFileSync(new URL("../levels/current-level.json",import.meta.url)));
test("the bundled Level 2 is a complete, independently loadable level document",()=>{
  const copy=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
  assert.equal(copy.format,original.format);
  assert.equal(copy.version,original.version);
  assert.ok(copy.settings.mapSize>0 && Array.isArray(copy.models) && copy.scene.player && Array.isArray(copy.scene.enemies));
});
test("duplicating preserves independent complete source and level two snapshots",()=>{
  const store=memory(),level=structuredClone(original),copies=duplicateLevel(store,level);
  assert.deepEqual(copies.original,original);
  assert.deepEqual(copies.copy,original);
  level.settings.mapSize=21;level.models.length=0;
  copies.copy.settings.mapDepth=20;
  assert.deepEqual(readLevelCopies(store).copy,original);
  assert.deepEqual(readLevelCopies(store).original,original);
  assert.throws(()=>duplicateLevel(store,level),/already exists/);
  saveLevelCopy(store,level);
  assert.equal(readLevelCopies(store).copy.settings.mapSize,21);
  assert.equal(readLevelCopies(store).copy.models.length,0);
  assert.deepEqual(readLevelCopies(store).original,original);
});

test("An existing distinct Level 2 snapshot and source can be saved atomically",()=>{
  const store=memory(),copy=structuredClone(original);copy.settings.mapDepth=8;
  copy.models.push({key:"builtin:drop-grate",x:3,z:7});
  duplicateLevel(store,original,copy);
  const saved=readLevelCopies(store);
  assert.deepEqual(saved.original,original);
  assert.deepEqual(saved.copy,copy);
});

test("synchronize all shared grate and grid settings, including existing colour-matched copies",()=>{
 const store=memory();
 const settings=Object.fromEntries(sharedGrateGridKeys.map((k,i)=>[k,k==="showGridLines"||k==="grateCornerMarks"?false:i]));
 const one={settings:{...settings,mapSize:12,gratePreviewScale:1,weaponSelection:1},models:[{key:"original"}],scene:{player:{x:1,z:2}}};
 const two={settings:{...Object.fromEntries(sharedGrateGridKeys.map(k=>[k,99])),mapSize:8,gratePreviewScale:1.53,weaponSelection:0},models:[{key:"builtin:fixed-grate",x:2,z:7,adjustment:{cells:[16,24],boxSnap:true,cellReferenceSize:1}}],scene:{player:{x:8,z:5}}};
 const originalOne=structuredClone(one),originalTwo=structuredClone(two);
 duplicateLevel(store,one,two);
 const prior=readLevelCopies(store);prior.matchedGrateColours=true;store.setItem("crownwake.levelCopies",JSON.stringify(prior));
 assert.equal(syncGrateGridSettings(store,one,two),true);
 assert.deepEqual(sharedGrateGridSettings(two.settings),settings);
 const saved=readLevelCopies(store);
 assert.deepEqual(saved.original,originalOne);
 assert.deepEqual(saved.copy.models,originalTwo.models);
 assert.deepEqual(saved.copy.scene,originalTwo.scene);
 assert.equal(saved.copy.settings.mapSize,8);
 assert.equal(saved.copy.settings.gratePreviewScale,1.53);
 assert.equal(saved.copy.settings.weaponSelection,0);
 assert.deepEqual(sharedGrateGridSettings(saved.copy.settings),settings);
 // Preserve deliberate duplicate edits when the primary source has not changed.
 two.settings.grateGapColor=42;saveLevelCopy(store,two);
 assert.equal(syncGrateGridSettings(store,one,two),false);
 assert.equal(two.settings.grateGapColor,42);
 one.settings.grateGapColor=0x123456;one.settings.gridScale=.9;
 assert.equal(syncGrateGridSettings(store,one,two),true);
 assert.equal(two.settings.grateGapColor,0x123456);
 assert.equal(two.settings.gridScale,.9);
 assert.deepEqual(two.models,originalTwo.models);
 assert.deepEqual(readLevelCopies(store).original,originalOne);
 // Manual Match Level 1 can restore the profile without altering placements.
 two.settings.gridScale=2;saveLevelCopy(store,two);
 assert.equal(syncGrateGridSettings(store,one,two,{force:true}),true);
 assert.equal(two.settings.gridScale,.9);
});
test("copy settings even when storage has no existing duplicate",()=>{
 const store=memory(),one={settings:{grateGapColor:0,showGridLines:false}},two={settings:{grateGapColor:7,showGridLines:true,gratePreviewScale:1.5}};
 assert.equal(syncGrateGridSettings(store,one,two),true);
 assert.deepEqual(two.settings,{grateGapColor:0,showGridLines:false,gratePreviewScale:1.5});
});
test("save grate swatches once, preserving saved swatches and later deletions",()=>{
 const store=memory(),one={settings:{grateColor:0xabcdef,grateEdgeColor:0x123456,grateFinishVersion:3}};
 const key="horde.editor.saved-colours.v1";
 store.setItem(key,"[123]");
 saveGrateSwatches(store,one.settings);
 assert.deepEqual(JSON.parse(store.getItem(key)),[123,0xabcdef,0x123456]);
 store.setItem(key,"[123]");
 saveGrateSwatches(store,one.settings);
 assert.equal(store.getItem(key),"[123]");
});
