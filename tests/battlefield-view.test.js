import test from "node:test";
import assert from "node:assert/strict";
import {PerspectiveCamera, Vector3} from "../vendor/three.module.js";
import {renderCamera,landscapeFrame,edgeMargin,resetFrameScroll,frameSettler} from "../battlefield-view.js";

for(const [width,height,left,right] of [[806,340,4,4],[667,320,4,4],[1024,768,4,4],[806,340,0,0],[744,340,62,0],[744,340,0,62],[750,402,62,62],[874,402,0,0],[402,874,0,0]]){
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

test("landscape spans the exposed area on either side of the toolbar",()=>{
  for(const [w,h,l,r,span,expected] of [
    [744,340,62,0,874,806],[744,340,0,62,874,806],
    [750,402,62,62,874,874],[736,332,54,0,844,790],
    [874,402,62,62,874,874],[932,430,59,59,932,932],
    [640,360,0,0,640,640],[1024,768,0,0,1024,1024],
    [720,480,24,0,1366,720],[402,874,0,0,874,402]
  ]){
    const frame=landscapeFrame(w,h,{width:w,height:h,scale:1},l,r,span);
    assert.deepEqual(frame,{width:expected,height:h,left:expected>w?l:0});
  }
});
test("toolbar and delayed rotation measurements follow the visible window",()=>{
  const measure=visual=>landscapeFrame(744,402,visual,62,0,874);
  assert.deepEqual(measure({width:402,height:874,scale:1}),{width:806,height:402,left:62});
  assert.deepEqual(measure({width:805.75,height:339.8,scale:1}),{width:806,height:340,left:62});
  assert.deepEqual(measure({width:372,height:201,scale:2}),{width:744,height:402,left:0});
});
test("corner clearance accommodates wide and tall badges on short lines",()=>{
  assert.equal(edgeMargin(340,5,28),17);
  assert.equal(edgeMargin(744,72,18),39);
  assert.equal(edgeMargin(90,160,12),45);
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

test("a 180 degree toolbar flip keeps both landscape edges in the document",()=>{
  const page={innerWidth:744,innerHeight:340,scrollX:0,scrollY:0,visualViewport:{width:744,height:340,scale:1},
    scrollTo(x){this.scrollX=x}};
  for(const left of [62,0,62,0]){
    const frame=landscapeFrame(744,340,page.visualViewport,left,62-left,874);
    resetFrameScroll(page,frame.left);
    assert.equal(page.scrollX,left);
    assert.equal(frame.width-page.scrollX,744+62-left);
    assert.equal(page.scrollX+10,left+10);
  }
});

test("four quarter turns recover when the final scroll is clamped until after rotation",()=>{
  let now=0,left=62;
  const jobs=new Map();
  function schedule(fn,delay){
    const handle=Symbol();
    jobs.set(handle,{at:now+delay,fn});
    return handle;
  }
  const page={innerWidth:744,innerHeight:340,scrollX:62,scrollY:0,
    requestAnimationFrame:fn=>schedule(fn,16),cancelAnimationFrame:id=>jobs.delete(id),
    setTimeout:schedule,clearTimeout:id=>jobs.delete(id),
    scrollTo(x){this.scrollX=now<1600?Math.min(35,x):x}};
  const settle=frameSettler(page,()=>resetFrameScroll(page,left));
  function advance(to){
    while(jobs.size){
      const [id,{at,fn}]=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];
      if(at>to)break;
      jobs.delete(id);
      now=at;
      fn();
    }
    now=to;
  }
  for(const side of ["portrait","right","portrait","left"]){
    left=side==="left"?62:0;
    const portrait=side==="portrait";
    page.innerWidth=portrait?402:744;
    page.innerHeight=portrait?790:340;
    if(portrait)page.scrollX=0;
    settle();
    advance(now+100);
    assert.equal(jobs.size,1);
  }
  advance(1500);
  assert.equal(page.scrollX,35);
  advance(2400);
  assert.equal(page.scrollX,62);
  assert.equal(jobs.size,0);
});
