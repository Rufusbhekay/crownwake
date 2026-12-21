import test from "node:test";
import assert from "node:assert/strict";
import {PerspectiveCamera, Vector3} from "../vendor/three.module.js";
import {renderCamera} from "../battlefield-view.js";

for(const [width,height,left,right] of [[744,340,62,0],[744,340,0,62],[750,402,62,62],[874,402,0,0],[402,874,0,0]]){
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
