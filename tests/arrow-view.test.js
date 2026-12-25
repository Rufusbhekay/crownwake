import test from "node:test";
import assert from "node:assert/strict";
import {PerspectiveCamera,Vector3} from "../vendor/three.module.js";
import {timeArrow,arrowPoint} from "../arrow-projectile.js";
import {visibleArrowPoint} from "../arrow-view.js";

const forward=new Vector3(11,0,18).normalize(),right=new Vector3(18,0,-11).normalize();
function scene(zoom,side,range,arc){
  const camera=new PerspectiveCamera(37,402/874,.1,160);
  camera.position.set(11,18,18).divideScalar(zoom);
  camera.lookAt(0,.4,0);
  camera.updateMatrixWorld();
  const from=new Vector3(-1,.7,1);
  const to=from.clone().addScaledVector(forward,range).addScaledVector(right,side);
  to.y=.45;
  return {camera,shot:timeArrow({from,to,arc,delay:.25},18)};
}
function screenY(p,camera){return new Vector3(p.x,p.y,p.z).project(camera).y}
test("downscreen arrows point and travel down from release through impact",()=>{
  for(const zoom of [.35,1,1.5])for(const side of [-3,0,3])for(const arc of [0,5,15])for(const offset of [0,.015]){
    const {camera,shot}=scene(zoom,side,8,arc);
    const original=structuredClone(shot);
    let previous=Infinity;
    for(let i=0;i<=90;i++){
      const elapsed=shot.delay+i*shot.duration/90;
      const p=visibleArrowPoint(shot,elapsed,camera,offset);
      const base=arrowPoint(shot,elapsed);
      const y=screenY(p,camera);
      assert.ok(y<previous);
      assert.ok(screenY({x:p.x+p.dx*.001,y:p.y+p.dy*.001,z:p.z+p.dz*.001},camera)<y);
      assert.deepEqual([p.x,p.z,p.visible,p.done],[base.x,base.z,base.visible,base.done]);
      if(i===0||i===90)assert.ok(Math.abs(p.y-base.y-offset)<1e-9);
      previous=y;
    }
    assert.deepEqual(structuredClone(shot),original);
  }
});
test("upward volleys retain the original arc and stagger",()=>{
  const {camera,shot}=scene(1,1,-10,5);
  for(const elapsed of [0,.25,.5,1,Infinity])assert.deepEqual(visibleArrowPoint(shot,elapsed,camera),arrowPoint(shot,elapsed));
});
test("downward shots keep a raised middle and dive into the target",()=>{
  for(const side of [-3,0,3]){
    const {camera,shot}=scene(1,side,8,5);
    const sample=t=>visibleArrowPoint(shot,shot.delay+t*shot.duration,camera);
    const mid=sample(.5),end=sample(1);
    const u=(mid.z-shot.from.z)/(shot.to.z-shot.from.z);
    const ground=new Vector3().lerpVectors(shot.from,shot.to,u);
    const drop=screenY(shot.from,camera)-screenY(shot.to,camera);
    assert.ok(screenY(mid,camera)-screenY(ground,camera)>.15*drop);
    assert.ok(-end.dy>1.8*sample(0).dy);
    const before=sample(.4999),after=sample(.5001);
    assert.ok(Math.abs((after.y-before.y)/(after.z-before.z)-mid.dy/mid.dz)<.0001);
  }
});
