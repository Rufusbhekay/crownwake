import test from "node:test";
import assert from "node:assert/strict";
import {circleGridOffsets,circleGridGLSL} from "../circle-grid.js";
test("grid size scales center-aligned spacing and leaves circle dimensions unchanged",()=>{
  assert.deepEqual(circleGridOffsets(1),[64,128,192,256,320,384,448]);
  assert.deepEqual(circleGridOffsets(3),[64,256,448]);
  const small=circleGridOffsets(.25);
  assert.equal(small.length,31);
  assert.equal(small[0],16);assert.equal(small.at(-1),496);
  assert.equal(small[15],256);
  assert.ok(small.every((x,i)=>i===0||x-small[i-1]===16));
});
test("circle shader computes line width in screen pixels rather than enforcing a pixel floor",()=>{
  assert.match(circleGridGLSL,/\.00390625\*gridWidth\*count/);
  assert.match(circleGridGLSL,/min\(dist\+\.5,halfWidth\)-max\(dist-\.5,-halfWidth\)/);
  assert.doesNotMatch(circleGridGLSL,/\.6\+\.35/);
});
