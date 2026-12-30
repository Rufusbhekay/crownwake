import test from "node:test";
import assert from "node:assert/strict";
import {span,interlockingLayout} from "../interlocking.js";

test("Slabs are connected, wrap across the texture and have no internal seams",()=>{
  for(const gridSeed of [1,42,75,500,1000]){
    const tiles=interlockingLayout({gridSeed,pavingNoise:57});
    assert.equal(tiles.length,span*span);
    const seen=new Set(),ids=new Set();
    for(let k=0;k<tiles.length;k++){
      if(seen.has(k))continue;
      const {id}=tiles[k];
      assert.ok(!ids.has(id));
      ids.add(id);
      const slab=new Set([k]);
      for(const i of slab){
        seen.add(i);
        const x=i%span,y=Math.floor(i/span);
        const adjacent=[(i+tiles.length-span)%tiles.length,y*span+(x+1)%span,
          (i+span)%tiles.length,y*span+(x+span-1)%span];
        adjacent.forEach((j,side)=>{
          const same=tiles[j].id===id;
          assert.equal(tiles[i].edges[side],same?null:tiles[j].stone.height);
          if(same)slab.add(j);
        });
      }
      assert.ok(slab.size<=8);
    }
  }
});
test("Relief changes preserve outlines and a new seed changes the pattern",()=>{
  const layout=(gridSeed,pavingNoise)=>interlockingLayout({gridSeed,pavingNoise});
  const ids=tiles=>tiles.map(t=>t.id);
  assert.deepEqual(ids(layout(42,0)),ids(layout(42,100)));
  assert.notDeepEqual(ids(layout(42,57)),ids(layout(13,57)));
  assert.deepEqual(layout(42,57),layout(42,57));
});
