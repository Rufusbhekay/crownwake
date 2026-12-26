import test from "node:test";
import assert from "node:assert/strict";
import {Object3D,Vector3} from "../vendor/three.module.js";
import {arrowDefaults} from "../arrow-projectile.js";
import {createArrowTrails} from "../arrow-trail.js";

test("arrow ribbons start at the tail, keep constant width while fading, and clear on impact or toggle",()=>{
  const trails=createArrowTrails(2),arrow=new Object3D(),view=new Vector3(0,0,1);
  const {geometry}=trails.mesh;
  const render=(active,visible=true)=>{
    trails.begin({...arrowDefaults,arrowTrailVisible:visible,arrowTrailLength:2});
    if(active)trails.add(arrow,view,.5);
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
