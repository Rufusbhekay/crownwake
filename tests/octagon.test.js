import test from "node:test";
import assert from "node:assert/strict";
import {courtyardLayout,span} from "../octagon.js";

test("Octagons and diamond inserts wrap on both axes and use local heights",()=>{
  for(const gridSeed of [1,42,1000])for(const pavingNoise of [0,57,100]){
    const at=courtyardLayout({gridSeed,pavingNoise});
    const heights=new Set();
    for(let x=0;x<span;x++)for(let y=0;y<span;y++){
      const tile=at(x,y);
      assert.equal(tile,at(x-span,y));
      assert.equal(tile,at(x,y+span));
      heights.add(tile.height);
      const local=[tile,at(x-1,y),at(x,y-1),at(x-1,y-1)];
      assert.ok(local.filter(t=>t.height===tile.insert).length>=2);
    }
    assert.deepEqual(heights,new Set([0,1,2]));
  }
});
test("Height and cut sliders retain the layout, seed and randomness reshape it",()=>{
  const map=options=>{
    const at=courtyardLayout({gridSeed:42,pavingNoise:57,...options});
    return Array.from({length:span*span},(_,i)=>at(i%span,Math.floor(i/span)).height);
  };
  assert.deepEqual(map({gridVariation:0,pavingCut:10}),map({gridVariation:100,pavingCut:40}));
  assert.notDeepEqual(map({}),map({gridSeed:583}));
  assert.notDeepEqual(map({}),map({pavingNoise:0}));
});