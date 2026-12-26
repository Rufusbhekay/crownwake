import test from "node:test";
import assert from "node:assert/strict";
import {Object3D,Vector3,PerspectiveCamera} from "../vendor/three.module.js";
import {arrowDefaults} from "../arrow-projectile.js";
import {createArrowTrails} from "../arrow-trail.js";

test("arrow ribbons start at the tail, keep constant width while fading, and clear on impact or toggle",()=>{
  const trails=createArrowTrails(2),arrow=new Object3D(),camera=new PerspectiveCamera(90,1,.1,100);
  camera.position.set(0,1,1);
  camera.updateMatrixWorld();
  const {geometry}=trails.mesh;
  const render=(active,visible=true)=>{
    trails.begin({...arrowDefaults,arrowTrailVisible:visible,arrowTrailLength:2},camera);
    if(active)trails.add(arrow,.5);
    trails.end();
  };
  render(true);
  arrow.position.y=3;
  render(true);
  assert.ok(trails.mesh.visible);
  const {position,color}=geometry.attributes;
  assert.equal(position.getY(0),2.5);
  assert.equal(position.getY(2),.5);
  assert.equal(color.getW(0),1);
  assert.equal(color.getW(2),0);
  arrow.position.y=4;
  render(true);
  for(const i of [0,2,4]){
    const width=Math.abs(position.getX(i)-position.getX(i+1));
    assert.ok(Math.abs(width-arrowDefaults.arrowTrailWidth)<1e-6);
  }
  assert.equal(color.getW(2),.5);
  render(true,false);
  assert.equal(trails.mesh.visible,false);
  render(true);
  assert.equal(geometry.drawRange.count,0);
  arrow.position.y=5;
  render(true);
  assert.ok(trails.mesh.visible);
  render(false);
  assert.equal(trails.mesh.visible,false);
});

test("trails retain the bottom-edge pixel width across the screen and through camera pull",()=>{
  for(const [w,h,zoom,offset] of [[1920,1080,1,.08],[390,844,1,0],[844,390,1.2,-.05]]){
    const camera=new PerspectiveCamera(37,w/h,.1,160);
    camera.position.set(11,18,18).multiplyScalar(1/.52);
    camera.lookAt(0,.4,0);
    camera.zoom=zoom;
    camera.setViewOffset(w,h,0,h*offset,w,h);
    camera.updateMatrixWorld();
    const screen=p=>p.project(camera).multiply(new Vector3(w/2,h/2,0));
    const ground=(x,y)=>{
      const dir=new Vector3(x,y,0).unproject(camera).sub(camera.position);
      return camera.position.clone().addScaledVector(dir,-camera.position.y/dir.y);
    };
    const bottom=ground(0,-1),right=new Vector3(1,0,0).applyQuaternion(camera.quaternion);
    const trails=createArrowTrails(1),arrow=new Object3D();
    const {position}=trails.mesh.geometry.attributes;
    const edge=i=>screen(new Vector3().fromBufferAttribute(position,i));
    for(const [x,y,pull,width] of [[-.8,.9,0,.07],[0,0,.7,.07],[.8,-.9,0,.07],[.6,.75,.4,.15]]){
      const expected=screen(bottom.clone()).distanceTo(screen(bottom.clone().addScaledVector(right,width)));
      const target=ground(x,y).lerp(camera.position,pull);
      for(let i=2;i>=0;i--){
        arrow.position.copy(target).addScaledVector(right,i*.45).lerp(camera.position,i*.004);
        trails.begin({...arrowDefaults,arrowTrailWidth:width,arrowTrailLength:16},camera);
        trails.add(arrow,0);
        trails.end();
      }
      for(const index of [0,2,4]){
        assert.ok(Math.abs(edge(index).distanceTo(edge(index+1))-expected)<.001);
      }
      // A horizontal screen path needs vertical edges, including near corners.
      assert.ok(Math.abs(edge(0).x-edge(1).x)<.001);
    }
  }
});
