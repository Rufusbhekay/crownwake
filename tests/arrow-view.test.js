import test from "node:test";
import assert from "node:assert/strict";
import {PerspectiveCamera,Vector3} from "../vendor/three.module.js";
import {timeArrow,arrowPoint} from "../arrow-projectile.js";
import {visibleArrowPoint,arrowSizeFactor,weaponLandingAnchor} from "../arrow-view.js";

test("Shared cosmetic landing depth preserves the old pose at 100% and interpolates both head shapes",()=>{
  for(const [base,tip] of [[.235,.445],[-.126,.445],[-.252,.89]]){
    const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
    near(weaponLandingAnchor(base,tip,0),tip);
    near(weaponLandingAnchor(base,tip,50),(base+tip)/2);
    near(weaponLandingAnchor(base,tip,100),base);
    near(weaponLandingAnchor(base,tip,150),base-(tip-base)/2);
    near(weaponLandingAnchor(base,tip,-100),tip);
    near(weaponLandingAnchor(base,tip,Infinity),base);
  }
});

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
      // Maintain the ground heading throughout the rise and dive.
      assert.ok(Math.abs((p.x-shot.from.x)*p.dz-(p.z-shot.from.z)*p.dx)<1e-8);
      const along=new Vector3(p.x,p.y,p.z).sub(shot.from).dot(forward);
      assert.ok(along>=-1e-8&&along<=8+1e-8);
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
      if(new Vector3().copy(sample(t)).sub(shot.from).dot(forward)<4)lo=t;else hi=t;
    }
    const mid=sample(hi),end=sample(1);
    const u=new Vector3().copy(mid).sub(shot.from).dot(forward)/8;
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
test("short and long downward shots gain visible depth without shifting their aim",()=>{
  for(const range of [4,8,16])for(const side of [-1,0,1]){
    const {camera,shot}=scene(1,side,range,6.5);
    shot.arrowStrength=20;
    const sample=t=>visibleArrowPoint(shot,shot.delay+t*shot.duration,camera);
    const p=sample(.5);
    const path=new Vector3(p.x,p.y,p.z);
    const mesh=path.clone().lerp(camera.position,p.pull);
    assert.ok(mesh.y>5);
    assert.ok(camera.position.distanceTo(path)/camera.position.distanceTo(mesh)>1.8);
    assert.ok(Math.abs(screenY(path,camera)-screenY(mesh,camera))<1e-10);
    assert.ok(screenY(mesh,camera)>screenY(new Vector3(p.shadowX,0,p.shadowZ),camera));
    for(const t of [0,1]){
      assert.equal(sample(t).pull,undefined);
      assert.equal(sample(t).shadowX,undefined);
    }
    shot.arc=0;
    assert.equal(sample(.5).pull,undefined);
  }
});
test("bottom-centre shots keep their shaft and path aligned at both ranges",()=>{
  for(const range of [4,12]){
    const {camera,shot}=scene(1,0,range,6.5);
    shot.from.set(0,.7,0);
    shot.to.copy(forward).multiplyScalar(range);
    shot.to.y=.45;
    shot.arrowStrength=20;
    timeArrow(shot,21.5);
    const sample=t=>new Vector3().copy(visibleArrowPoint(shot,shot.delay+shot.duration*t,camera)).project(camera);
    for(let i=0;i<=100;i++){
      const p=visibleArrowPoint(shot,shot.delay+shot.duration*i/100,camera);
      assert.ok(Math.abs(sample(i/100).x)<1e-8);
      assert.ok(Math.abs(p.dx*right.x+p.dz*right.z)<1e-8);
      if(i)assert.ok(sample(i/100).y<sample((i-1)/100).y);
    }
  }
});
test("downward peak has 2.5 times the previous depth gain",()=>{
  for(const range of [4,8,12]){
    const {camera,shot}=scene(1,0,range,6.5);
    shot.arrowCurve=0;
    const peak=visibleArrowPoint(shot,shot.delay+shot.duration/2,camera);
    const previousGain=2*.32/(1-.32);
    assert.ok(Math.abs(1/(1-peak.pull)-1-2.5*previousGain)<1e-8);
    assert.ok(peak.pull>visibleArrowPoint(shot,shot.delay+.8*shot.duration,camera).pull);
  }
});
test("size lock holds projected shaft length through both arcs and camera pull",()=>{
  for(const range of [-12,-4,4,12])for(const zoom of [.35,1,1.5])for(const offset of [0,.015]){
    const {camera,shot}=scene(zoom,0,range,6.5);
    const axis=new Vector3(0,1,0).applyQuaternion(camera.quaternion);
    let launchLength;
    for(let i=0;i<=100;i++){
      const p=visibleArrowPoint(shot,shot.delay+shot.duration*i/100,camera,offset);
      const pos=new Vector3().copy(p).lerp(camera.position,p.pull??0);
      const factor=arrowSizeFactor(pos,new Vector3(0,.4,0),camera);
      const length=screenY(pos.clone().addScaledVector(axis,factor),camera)-screenY(pos,camera);
      launchLength??=length;
      assert.ok(Math.abs(length-launchLength)<1e-9);
    }
  }
});
test("staggered shooters at threefold depth differences share the same projected size",()=>{
  const {camera}=scene(1,0,8,5);
  const focus=new Vector3(0,.4,0);
  const up=new Vector3(0,1,0).applyQuaternion(camera.quaternion);
  for(const pan of [0,4,-3]){
    camera.position.x+=pan;
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    up.set(0,1,0).applyQuaternion(camera.quaternion);
    const expected=screenY(focus.clone().add(up),camera)-screenY(focus,camera);
    for(const depth of [.25,.75,1,1.5]){
      const pos=camera.position.clone().lerp(focus,depth);
      const scale=arrowSizeFactor(pos,focus,camera);
      const length=screenY(pos.clone().addScaledVector(up,scale),camera)-screenY(pos,camera);
      assert.ok(Math.abs(length-expected)<1e-9);
    }
  }
});
test("close upward shots crest gently and land on schedule",()=>{
  for(const zoom of [.35,1,1.5])for(const range of [2,4,6])for(const side of [-2,0,2]){
    const {camera,shot}=scene(zoom,side,-range,6.5);
    const end=screenY(shot.to,camera),rise=end-screenY(shot.from,camera);
    let peak=-Infinity,previous=0;
    for(let i=0;i<=100;i++){
      const p=visibleArrowPoint(shot,shot.delay+shot.duration*i/100,camera);
      const progress=new Vector3().copy(p).sub(shot.from).dot(forward)/-range;
      assert.ok(progress>=previous-1e-8);
      previous=progress;
      peak=Math.max(peak,screenY(p,camera));
      if(i===50)assert.ok(p.y>shot.from.y);
      if(i===100)assert.ok(new Vector3().copy(p).distanceTo(shot.to)<1e-8);
    }
    assert.ok(peak-end<rise*.3,JSON.stringify({zoom,range,side,ratio:(peak-end)/rise}));
  }
});
