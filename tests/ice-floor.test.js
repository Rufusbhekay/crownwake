import test from "node:test";
import assert from "node:assert/strict";
import {floorLayout} from "../ice-floor.js";

test("paired floor plates stay aligned, disjoint and inside every arena",()=>{
  for(let size=5;size<=21;size+=2){
    const points=floorLayout(size);
    assert.equal(points.length,8);
    assert.deepEqual(floorLayout(size),points);
    points.forEach(([x,z],i)=>{
      assert.ok(Number.isInteger(x)&&Number.isInteger(z));
      assert.ok(Math.abs(x)+3<=size*5&&Math.abs(z)+2<=size*5);
      for(const [a,b] of points.slice(0,i))assert.ok(Math.abs(a-x)>=6||Math.abs(b-z)>=4);
    });
  }
});
