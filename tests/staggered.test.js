import test from "node:test";
import assert from "node:assert/strict";
import {staggeredLayout,staggeredGroups,cells} from "../staggered.js";

const settings={gridSeed:42,pavingMix:100,pavingWide:71};
test("Staggered slabs cover every cell once across repeat boundaries",()=>{
  for(let gridSeed=1;gridSeed<=100;gridSeed++){
    const counts=new Uint8Array(cells*cells);
    for(const {x,y,w,h} of staggeredLayout({...settings,gridSeed})){
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)counts[j%cells*cells+i%cells]++;
    }
    assert.ok(counts.every(count=>count===1));
  }
});
test("Default composition matches the reference and the sliders control shape and orientation",()=>{
  const layout=staggeredLayout(settings);
  assert.deepEqual(layout,staggeredLayout(settings));
  for(const [w,h,target] of [[1,1,.55],[2,1,.25],[1,2,.1],[2,2,.07],[3,1,.03]]){
    assert.ok(Math.abs(layout.filter(s=>s.w===w&&s.h===h).length/layout.length-target)<.015);
  }
  assert.equal(staggeredLayout({...settings,pavingMix:0}).length,cells*cells);
  for(const pavingWide of [0,100]){
    assert.ok(staggeredLayout({...settings,pavingWide}).filter(s=>s.w*s.h===2).every(s=>s.w===(pavingWide?2:1)));
  }
});

test("Raised and sunken patches have three to six connected slabs and stay fixed as height changes",()=>{
  for(const gridSeed of [1,42,333,1000]){
    const groups=staggeredGroups({...settings,gridSeed,gridVariation:0});
    const heights=groups.map(block=>block.height);
    assert.deepEqual(staggeredGroups({...settings,gridSeed,gridVariation:100}).map(block=>block.height),heights);
    assert.ok(heights.some(h=>h>0)&&heights.some(h=>h<0));
    const seen=new Set();
    for(const root of groups){
      if(!root.height||seen.has(root))continue;
      const patch=new Set([root]);
      for(const stone of patch){
        seen.add(stone);
        for(const other of stone.edges.flat())if(root.height===other.height)patch.add(other);
      }
      assert.ok(patch.size>=3&&patch.size<=6);
    }
  }
});
