import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {duplicateLevel,readLevelCopies,saveLevelCopy} from "../level-json.js";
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
