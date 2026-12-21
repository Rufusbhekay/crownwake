import test from "node:test";
import assert from "node:assert/strict";
import {PerspectiveCamera, Vector3} from "../vendor/three.module.js";
import {renderCamera,usesFullGameFrame,resetFrameScroll,landscapeOffset} from "../battlefield-view.js";

for(const [width,height,left,right] of [[806,340,8,8],[806,340,0,0],[744,340,62,0],[744,340,0,62],[750,402,62,62],[874,402,0,0],[402,874,0,0]]){
  test(`viewport ${width}×${height} with ${left}/${right} extra pixels keeps taps and HUD aligned`,()=>{
    const camera=new PerspectiveCamera(37,width/height,.1,160);
    const spare=new PerspectiveCamera();
    const surface=width+left+right;
    camera.position.set(12,18,18);
    camera.lookAt(0,.4,0);
    for(const zoom of [1,1.35,2]){
      camera.zoom=zoom;
      if(zoom===1.35)camera.setViewOffset(width,height,3,height*.1,width,height);
      else camera.clearViewOffset();
      camera.updateMatrixWorld();
      const before=camera.projectionMatrix.clone();
      const paint=renderCamera(camera,spare,width,height,left,surface);
      paint.updateMatrixWorld();
      assert.equal(paint===camera,surface===width);
      assert.deepEqual(camera.projectionMatrix,before);
      for(const x of [-1,-.64,0,.54,1]){
        const world=new Vector3(x,.2,.95).unproject(camera);
        const projected=world.project(paint);
        assert.ok(Math.abs((1+projected.x)*surface/2-left-(1+x)*width/2)<1e-8);
        assert.ok(Math.abs(projected.y-.2)<1e-8);
      }
    }
  });
}

test("16 Pro profile follows screen dimensions across rotation and leaves other sizes alone",()=>{
  assert.equal(usesFullGameFrame(402,874),true);
  assert.equal(usesFullGameFrame(874,402),true);
  assert.equal(usesFullGameFrame(744,340),false);
  assert.equal(usesFullGameFrame(390,844),false);
  assert.equal(usesFullGameFrame(440,956),false);
});

test("rotation clears horizontal drift without changing width, vertical scroll or the left inset",()=>{
  const calls=[];
  const page={innerWidth:744,innerHeight:340,scrollX:4,scrollY:9,visualViewport:{scale:1},
    scrollTo(x,y){calls.push([x,y]);this.scrollX=x;this.scrollY=y}};
  const right=leftInset=>806-leftInset-page.scrollX;
  assert.equal(right(0),802);
  resetFrameScroll(page);
  assert.equal(right(0),806);
  assert.equal(right(62),744);
  resetFrameScroll(page);
  assert.deepEqual(calls,[[0,9]]);
  page.scrollX=6;
  resetFrameScroll(page);
  assert.equal(right(0),806);
});

test("portrait and browser magnification retain their scroll position",()=>{
  const page={innerWidth:402,innerHeight:874,scrollX:4,scrollY:0,visualViewport:{scale:1},
    scrollTo(){assert.fail("unexpected scroll")}};
  resetFrameScroll(page);
  Object.assign(page,{innerWidth:744,innerHeight:340,visualViewport:{scale:2}});
  resetFrameScroll(page);
});

test("a visual shift after rotation is independent of page scrolling",()=>{
  const visualViewport={width:744,height:340,scale:1,offsetLeft:0};
  const page={visualViewport,innerWidth:744,innerHeight:340,scrollX:0};
  for(const x of [0,4,6,5.5,0]){
    visualViewport.offsetLeft=x;
    assert.equal(landscapeOffset(page),x);
    assert.equal(landscapeOffset(page),x);
  }
  visualViewport.offsetLeft=6;
  visualViewport.scale=2;
  assert.equal(landscapeOffset(page),0);
  Object.assign(visualViewport,{scale:1,width:402,height:790});
  assert.equal(landscapeOffset(page),0);
  assert.equal(landscapeOffset({}),0);
});
