import test from "node:test";
import assert from "node:assert/strict";
import {pavingBlocks} from "../courtyard.js";

function layout(seed){
  return pavingBlocks(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
}

test("Courtyard repeats across seams without overlapping or missing cells",()=>{
  for(let seed=1;seed<=100;seed++){
    const counts=new Uint8Array(32*32);
    for(const {x,y,w,h} of layout(seed)){
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)counts[j%32*32+i%32]++;
    }
    assert.ok(counts.every(count=>count===1));
  }
});

test("Paving is stable for a saved seed and varies between seeds",()=>{
  assert.deepEqual(layout(42),layout(42));
  assert.notDeepEqual(layout(42),layout(43));
});
