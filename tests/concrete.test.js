import test from "node:test";
import assert from "node:assert/strict";
import {concreteLayout,concreteSpan,concreteRelief} from "../concrete.js";

test("arena concrete keeps shades and wear fixed while adjusting relief",()=>{
  const layout=(gridSeed,pavingNoise)=>concreteLayout({gridSeed,pavingNoise});
  const tiles=layout(42,0),rough=layout(42,100);
  assert.equal(tiles.length,concreteSpan**2);
  assert.deepEqual(tiles,layout(42,0));
  assert.notDeepEqual(tiles,layout(43,0));
  assert.notDeepEqual(tiles,rough);
  const boosted=layout(42,200);
  assert.ok(boosted.every((tile,i)=>Math.abs(tile.height)>=Math.abs(rough[i].height)));
  assert.notDeepEqual(boosted,rough);
  const shades=tiles=>tiles.map(({height,...rest})=>rest);
  assert.deepEqual(shades(tiles),shades(rough));
  assert.ok(tiles.every(t=>Math.abs(t.height)<=1&&Math.abs(t.tint)<=1));
  assert.ok(tiles.some(t=>t.tint>.5)&&tiles.some(t=>t.tint<-.5));
});

test("concrete relief stays flat at zero and strengthens through the range",()=>{
  assert.equal(concreteRelief(0,12),0);
  assert.equal(concreteRelief(80,0),0);
  for(let v=1;v<=100;v++){
    assert.ok(concreteRelief(v,12)>v/100);
    assert.ok(concreteRelief(v,12)>concreteRelief(v-1,12));
  }
});
