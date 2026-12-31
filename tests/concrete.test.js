import test from "node:test";
import assert from "node:assert/strict";
import {concreteLayout,concreteSpan} from "../concrete.js";

test("arena concrete keeps shades and wear fixed while adjusting relief",()=>{
  const layout=(gridSeed,pavingNoise)=>concreteLayout({gridSeed,pavingNoise});
  const tiles=layout(42,0),rough=layout(42,100);
  assert.equal(tiles.length,concreteSpan**2);
  assert.deepEqual(tiles,layout(42,0));
  assert.notDeepEqual(tiles,layout(43,0));
  assert.notDeepEqual(tiles,rough);
  const shades=tiles=>tiles.map(({height,...rest})=>rest);
  assert.deepEqual(shades(tiles),shades(rough));
  assert.ok(tiles.every(t=>Math.abs(t.height)<=1&&t.cool>=0&&t.cool<=1));
  assert.ok(tiles.some(t=>t.cool>.85)&&tiles.some(t=>t.cool<.05));
});
