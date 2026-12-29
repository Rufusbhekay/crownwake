import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {hingedGrate} from "../hinged-grate.js";
import {soldierLogic} from "../soldier-logic.js";
import {findObstaclePath} from "../navigation.js";
import {readFileSync} from "node:fs";

function fixture(downward=false){
  const bytes=readFileSync(new URL("../Models/Floors/Horde_Hinged_Grate.glb",import.meta.url));
  const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const m=new THREE.Group();
  for(const node of gltf.nodes){
    const part=new THREE.Group();part.name=node.name;
    if(node.translation)part.position.fromArray(node.translation);
    m.add(part);
  }
  const hinge=hingedGrate(m,m,downward);
  const sim=soldierLogic({placedModels:[m],followers:[],enemyUnits:[]});
  return {m,hinge,sim};
}
test("hinged grate blocks both side openings but leaves the bridge navigable",()=>{
  const {m,hinge,sim}=fixture();
  assert.equal(hinge.step(1,[],[],true),false);
  assert.equal(hinge.step(3,[],[],true),true);
  assert.ok(m.getObjectByName("GateLeft").rotation.x>1);
  const boxes=sim.placedObstacleBounds();
  assert.equal(boxes.length,2);
  const route=x=>findObstaclePath({x,z:3},{x,z:-3},boxes,.32);
  assert.equal(route(0).length,1);
  assert.ok(route(2.17).length>1);
  assert.ok(route(-2.17).length>1);
  assert.equal(hinge.step(4,[],[],true),true);
  assert.equal(sim.placedObstacleBounds().length,0);
});
test("occupied leaf waits for either faction, transformed barriers reset when disabled",()=>{
  const {m,hinge,sim}=fixture();
  m.position.x=10;m.rotation.y=Math.PI/2;m.scale.setScalar(2);
  const s={visible:true,position:{x:10,z:4.34},userData:{alive:true,collisionHalf:{x:.2,z:.2}}};
  assert.equal(hinge.step(3,[s],[],true),false);
  assert.equal(hinge.step(.4,[],[s],true),false);
  assert.equal(hinge.step(.5,[],[],true),true);
  assert.ok(sim.placedObstacleBounds()[0].minZ>2);
  hinge.step(0,[],[],false);
  assert.equal(sim.placedObstacleBounds().length,0);
});

test("drop panels open under both armies without blocking the path",()=>{
  const {m,hinge,sim}=fixture(true);
  m.position.set(11,0,7);
  m.rotation.y=.74;
  m.scale.set(2,1,.65);
  const unit=(x,z)=>({userData:{alive:true},position:m.localToWorld(new THREE.Vector3(x,0,z))});
  const ch=unit(-2.17,0),en=unit(2.17,.7),bridge=unit(0,0),frame=unit(-2,1.2);
  const fallen=[];
  const step=(dt,enabled=true)=>hinge.step(dt,[ch,bridge],[en,frame],enabled,s=>{
    fallen.push(s);s.userData.alive=false;
  });
  hinge.step(20,[],[],true,()=>assert.fail());
  assert.equal(fallen.length,0);
  assert.equal(Math.abs(m.getObjectByName("GateLeft").rotation.x),0);
  step(2);
  assert.deepEqual(fallen,[ch,en]);
  assert.ok(m.getObjectByName("GateLeft").rotation.x< -1);
  assert.equal(sim.placedObstacleBounds().length,0);
  bridge.position.copy(ch.position);
  step(.1);
  assert.deepEqual(fallen,[ch,en,bridge]);
  frame.position.copy(en.position);
  step(.1,false);
  assert.equal(fallen.length,3);
  assert.equal(Math.abs(m.getObjectByName("GateRight").rotation.x),0);
});

test("only occupied leaves spring open, catch both factions and rearm",()=>{
  const {m,hinge}=fixture(true);
  const left=m.getObjectByName("GateLeft"),right=m.getObjectByName("GateRight");
  const unit=leaf=>({position:{x:leaf.position.x,z:0},userData:{alive:true}});
  const victims=[];
  const step=(dt,ch=[],en=[])=>hinge.step(dt,ch,en,true,s=>{victims.push(s);s.userData.alive=false});
  step(4);
  assert.ok(!left.rotation.x&&!right.rotation.x);
  step(.2,[unit(left)],[unit(left)]);
  assert.equal(victims.length,2);
  assert.ok(left.rotation.x< -1&&!right.rotation.x);
  step(1.6);
  assert.ok(left.rotation.x<0);
  step(.5);
  assert.ok(!left.rotation.x&&!right.rotation.x);
  step(.2,[],[unit(right)]);
  assert.equal(victims.length,3);
  assert.ok(!left.rotation.x&&right.rotation.x< -1);
});

test("open drop panel dangles independently, then blends into the normal close",()=>{
  const {m,hinge}=fixture(true),leaf=m.getObjectByName("GateLeft");
  const unit={position:{x:leaf.position.x,z:0},userData:{alive:true}};
  const step=(dt,units=[])=>{
    hinge.step(dt,units,[],true,()=>{});
    assert.ok(!m.getObjectByName("GateRight").rotation.x);
    return leaf.rotation.x;
  };
  const stop=step(.16,[unit]);
  const first=step(.28,[unit]);
  assert.ok(first>stop+.08);
  assert.ok(Math.abs(step(.28)-stop)<1e-8);
  const second=step(.28);
  assert.ok(second>stop&&second<first);
  assert.equal(leaf.userData.openFraction,1);
  assert.ok(Math.abs(step(1.5-2*.28)-stop)<1e-8);
  assert.ok(step(.2)>stop);
  assert.equal(step(.6),0);
  assert.equal(step(.16,[unit]),stop);
});

test("opening speed scales only the downward movement",()=>{
  for(const speed of [.25,1,4]){
    const {m,hinge}=fixture(true),leaf=m.getObjectByName("GateLeft");
    const unit={position:{x:leaf.position.x,z:0},userData:{alive:true}};
    hinge.step(.08/speed,[unit],[],true,()=>{},speed);
    assert.equal(leaf.userData.openFraction,.5);
    hinge.step(.08/speed,[],[],true,()=>{},speed);
    assert.equal(leaf.userData.openFraction,1);
  }
});

test("trigger padding opens a rotated panel before contact without extending the fall area",()=>{
  const {m,hinge}=fixture(true),leaf=m.getObjectByName("GateLeft");
  m.rotation.y=.71;m.scale.set(2,1,.5);
  const unit=z=>({position:m.localToWorld(new THREE.Vector3(leaf.position.x,0,z)),userData:{alive:true}});
  const near=unit(2),far=unit(3),inside=unit(0),fallen=[];
  const run=(dt,ch,en,distance)=>hinge.step(dt,ch,en,true,s=>fallen.push(s),1,distance);
  run(.2,[near],[],0);
  assert.equal(leaf.userData.openFraction,0);
  run(.2,[],[far],.9);
  assert.equal(leaf.userData.openFraction,0);
  run(.2,[near],[],.9);
  assert.equal(leaf.userData.openFraction,1);
  assert.deepEqual(fallen,[]);
  run(.05,[near],[inside],.9);
  assert.deepEqual(fallen,[inside]);
  run(2,[],[],.9);
  assert.equal(leaf.userData.openFraction,0);
  hinge.previewBounds(.9,(scene,x,z,w,h,pad)=>{
    assert.ok(Math.abs(pad.x-.45)<1e-6&&Math.abs(pad.z-1.8)<1e-6);
  });
});

test("drop panel rebounds after impact without opening the fall area",()=>{
  for(const fps of [30,60,120]){
    const {m,hinge}=fixture(true);
    const leaf=m.getObjectByName("GateLeft"),other=m.getObjectByName("GateRight");
    const run=dt=>hinge.step(dt,[],[],true);
    const unit={position:{x:leaf.position.x,z:0},userData:{alive:true}};
    hinge.step(.2,[unit],[],true,()=>{});
    run(1.95);
    const angles=[];
    for(let i=0;i<fps*.35;i++){
      run(1/fps);
      assert.equal(leaf.userData.openFraction,0);
      assert.ok(!other.rotation.x);
      angles.push(leaf.rotation.x);
    }
    assert.ok(angles[0]>0&&Math.min(...angles)<0);
    assert.ok(Math.abs(angles[0])>Math.abs(angles[Math.round(fps*.15)]));
    assert.equal(angles.at(-1),0);
  }
});
test("timed grate settles after the first cycle and resets immediately",()=>{
  const {m,hinge}=fixture();
  const leaf=m.getObjectByName("GateLeft");
  hinge.step(.03,[],[],true);
  assert.equal(leaf.rotation.x,0);
  hinge.step(7.8,[],[],true);
  hinge.step(.2,[],[],true);
  assert.ok(leaf.rotation.x<0);
  assert.equal(m.userData.barriers,null);
  hinge.step(0,[],[],false);
  assert.equal(leaf.rotation.x,0);
});

test("slam controls vary the pose without extending the fall window",()=>{
  function sample(settings,elapsed){
    const {m,hinge}=fixture(true),leaf=m.getObjectByName("GateLeft");
    leaf.userData.trapTime=1.95;
    leaf.userData.openFraction=1;
    hinge.step(elapsed,[],[],true,null,1,0,settings);
    if(elapsed>=1.95)assert.equal(leaf.userData.openFraction,0);
    return leaf.rotation.x;
  }
  assert.equal(sample({grateSlamStrength:0},2),0);
  assert.equal(sample({grateSlamAngle:0},2),0);
  assert.ok(sample({grateSlamStrength:0},1.8)>sample({},1.8));
  assert.equal(sample({grateSlamAngle:8},2),2*sample({},2));
  assert.equal(sample({grateSlamDuration:.1},2.08),0);
  assert.ok(sample({grateSlamCycles:4},2)<0);
  assert.ok(sample({grateSlamDuration:.8},2.3)<0);
});
