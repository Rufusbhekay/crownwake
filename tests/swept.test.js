import test from "node:test";
import assert from "node:assert/strict";
import {sweptLayout,columns,rows} from "../swept.js";
const defaults={gridSeed:42,pavingCurve:60,pavingFrequency:2,pavingNoise:57};
test("Swept rows share vertices and wrap at all wave frequencies",()=>{
  for(const pavingFrequency of [1,2,3,4,5]){
    const {at,outline}=sweptLayout({...defaults,pavingFrequency,pavingCurve:100});
    for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
      const p=outline(x,y);
      const below=[...outline(x-1,y+1),...outline(x,y+1),...outline(x+1,y+1)];
      for(let i=0;i<5;i++){
        assert.ok(p[9-i][1]>p[i][1]);
        assert.ok(below.some(([u,v])=>u===p[i][0]&&v===p[9-i][1]));
      }
      assert.equal(at(x,y),at(x+columns,y-rows));
      const q=outline(x+columns,y+rows);
      assert.ok(q.every(([u,v],i)=>u===p[i][0]+columns&&Math.abs(v-p[i][1]-columns)<1e-9));
    }
  }
});
test("Swept terraces retain their three levels when the waves are straightened",()=>{
  const layout=sweptLayout(defaults),flat=sweptLayout({...defaults,pavingCurve:0});
  assert.ok(flat.outline(0,0).slice(0,5).every(([,y])=>y===0));
  const heights=l=>Array.from({length:columns*rows},(_,i)=>l.at(i%columns,Math.floor(i/columns)).height);
  assert.deepEqual(heights(layout),heights(flat));
  assert.deepEqual(new Set(heights(layout)),new Set([0,1,2]));
  assert.notDeepEqual(heights(layout),heights(sweptLayout({...defaults,gridSeed:5})));
});
