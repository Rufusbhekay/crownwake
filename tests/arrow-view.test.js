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
      assert.deepEqual([p.visible,p.done],[base.visible,base.done]);
      assert.ok(Math.abs((p.x-shot.from.x)*p.dz-(p.z-shot.from.z)*p.dx)<1e-8);
      if(i===0||i===90)assert.deepEqual([p.x,p.z],[base.x,base.z]);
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
    // Check the same point on the arc independently of the selected speed curve.
    let lo=0,hi=1;
    for(let i=0;i<20;i++){
      const t=(lo+hi)/2;
      if((sample(t).z-shot.from.z)/(shot.to.z-shot.from.z)<.5)lo=t;else hi=t;
    }
    const mid=sample(hi),end=sample(1);
    const u=(mid.z-shot.from.z)/(shot.to.z-shot.from.z);
    const ground=new Vector3().lerpVectors(shot.from,shot.to,u);
    const drop=screenY(shot.from,camera)-screenY(shot.to,camera);
    assert.ok(screenY(mid,camera)-screenY(ground,camera)>.15*drop);
    assert.ok(-end.dy>1.8*sample(0).dy);
    const before=sample(hi-.0001),after=sample(hi+.0001);
    assert.ok(Math.abs((after.y-before.y)/(after.z-before.z)-mid.dy/mid.dz)<.0001);
  }
});
test("downscreen speed follows curve strength in projected distance",()=>{
  for(const zoom of [.35,1,1.5])for(const side of [-3,0,3])for(const curve of [0,1,2,3])for(const strength of [0,20,80,100]){
    const {camera,shot}=scene(zoom,side,8,6.5);
    Object.assign(shot,{arrowCurve:curve,arrowStrength:strength});
    timeArrow(shot,21.5);
    const distances=[0];
    let last;
    for(let i=0;i<=100;i++){
      const p=visibleArrowPoint(shot,shot.delay+shot.duration*i/100,camera);
      const pos=new Vector3(p.x,p.y,p.z).project(camera);
      pos.x*=camera.aspect;
      if(last)distances.push(distances[i-1]+Math.hypot(pos.x-last.x,pos.y-last.y));
      last=pos;
    }
    for(const j of [10,25,50,75,90]){
      const t=j/100;
      const target=curve===0?t:curve===3?t*t*(3-2*t):t*(2-t);
      assert.ok(Math.abs(distances[j]/distances[100]-(t+(target-t)*strength/100))<.002);
    }
  }
});
