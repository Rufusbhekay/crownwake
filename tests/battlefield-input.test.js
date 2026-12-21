import test from "node:test";
import assert from "node:assert/strict";
import {battlefieldTouches,framing} from "../battlefield-input.js";

function fixture(mode="playing"){
  const state={mode, taps:0, zoom:1, interruptions:0};
  const input=battlefieldTouches({
    mode:()=>state.mode, tap:()=>state.taps++, zoom:factor=>state.zoom*=factor,
    interruptDrag:()=>state.interruptions++
  });
  const point=(pointerId,clientX,clientY=0,type="pointerup")=>({pointerId,clientX,clientY,type});
  return {state,input,point};
}
test("wide screens fill more of the frame without changing a portrait or 16:9 camera",()=>{
  assert.equal(framing(375,812),1);
  assert.equal(framing(1280,720),1);
  assert.ok(framing(844,390)>1);
  assert.equal(framing(2400,500),1.35);
});
test("only a completed single tap issues a command",()=>{
  const {state,input,point}=fixture();
  input.down(point(1,10));
  assert.equal(state.taps,0);
  input.end(point(1,14));
  input.end(point(1,14,0,"lostpointercapture"));
  input.down(point(2,10));input.move(point(2,60));input.end(point(2,10));
  input.down(point(3,10));input.end(point(3,10,0,"pointercancel"));
  input.down(point(4,10));state.mode="paused";input.end(point(4,10));
  assert.equal(state.taps,1);
});
for(const mode of ["playing","paused","editor"]){
  test(mode+" pinch tracks distance and never becomes a tap",()=>{
    for(const first of [1,2]){
      const {state,input,point}=fixture(mode);
      input.down(point(1,90,110));input.down(point(2,90,210));
      input.move(point(2,90,310));assert.equal(state.zoom,2);
      input.move(point(2,90,160));assert.equal(state.zoom,.5);
      input.end(point(first,90,110));input.move(point(3-first,90,110));
      input.end(point(3-first,90,110));
      assert.equal(state.taps,0);
      assert.equal(state.interruptions,mode==="editor"?1:0);
    }
  });
}
test("third contact and rotation do not leave a stuck pinch",()=>{
  const {state,input,point}=fixture();
  for(const id of [1,2,3])input.down(point(id,100*id));
  input.move(point(2,300));input.end(point(3,300));
  assert.equal(state.zoom,1);
  input.cancel();input.move(point(1,99));input.end(point(2,300));
  input.down(point(5,50));input.end(point(5,50));
  assert.equal(state.zoom,1);assert.equal(state.taps,1);
});
