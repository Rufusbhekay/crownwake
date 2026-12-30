import test from "node:test";
import assert from "node:assert/strict";
import {hexLayout,columns,rows} from "../hex-stone.js";
const settings={gridSeed:42,pavingNoise:57};
test("Hex neighbours wrap in both directions across the repeating texture",()=>{
  const tiles=hexLayout(settings);
  assert.equal(tiles.length,columns*rows);
  for(const [i,tile] of tiles.entries()){
    assert.equal(new Set(tile.near).size,6);
    tile.near.forEach((j,k)=>assert.equal(tiles[j].near[(k+3)%6],i));
  }
});
test("Seeded terraces stay put when changing relief and branch with randomness",()=>{
  const heights=b=>hexLayout({...settings,...b}).map(t=>t.height);
  assert.deepEqual(heights({gridVariation:0}),heights({gridVariation:100}));
  assert.notDeepEqual(heights({}),heights({gridSeed:21}));
  const boundaries=pavingNoise=>{
    const tiles=hexLayout({...settings,pavingNoise});
    return tiles.reduce((n,t)=>n+t.near.filter(i=>tiles[i].height!==t.height).length,0);
  };
  assert.ok(boundaries(100)>boundaries(0));
  assert.ok(new Set(heights({})).size>=3);
});
