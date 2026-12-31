import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createVisionCones} from "../vision-cones.js";

test("cones follow idle turns, hide with soldiers and share one mesh per side",()=>{
  const scene=new THREE.Group(),update=createVisionCones(scene,"ch");
  const s=new THREE.Group();
  s.position.set(3,0,-4);
  s.userData.alive=true;
  const settings={chVisionEnabled:true,chVisionLength:3,chVisionWidth:90,chVisionColor:0xffffff,chVisionFade:2,chVisionEdge:.05,chVisionOpacity:20};
  update([s],settings);
  const [mesh]=scene.children;
  const pose=mesh.geometry.attributes.pose;
  assert.deepEqual(Array.from(pose.array.slice(0,4)),[3,-4,0,1]);
  s.rotation.y=Math.PI/2;
  update([s],settings);
  assert.equal(pose.getZ(0),1);
  assert.ok(Math.abs(pose.getW(0))<1e-6);
  assert.equal(mesh.material.uniforms.halfAngle.value,Math.PI/4);
  update([s],{...settings,chVisionGap:25});
  assert.equal(pose.getX(0),3.75);
  assert.equal(pose.getY(0),-4);
  assert.equal(mesh.material.uniforms.reach.value,3);
  s.rotation.y=0;
  update([s],{...settings,chVisionGap:25});
  assert.equal(pose.getX(0),3);
  assert.equal(pose.getY(0),-3.25);
  update([s],{...settings,chVisionGap:10});
  assert.ok(Math.abs(pose.getY(0)+3.7)<1e-6);
  assert.equal(mesh.material.uniforms.reach.value,3);
  assert.equal(mesh.material.uniforms.halfAngle.value,Math.PI/4);
  assert.equal(mesh.material.uniforms.fadePower.value,2);
  update([s],{...settings,chVisionGap:-90});
  assert.ok(Math.abs(pose.getY(0)+6.7)<1e-6);
  assert.equal(mesh.material.uniforms.reach.value,3);
  s.visible=false;
  update([s],settings);
  assert.equal(mesh.visible,false);
  s.visible=true;s.userData.alive=false;
  update([s],settings);
  assert.equal(mesh.geometry.instanceCount,0);
  s.userData.alive=true;
  update(Array(120).fill(s),settings);
  assert.equal(mesh.geometry.instanceCount,120);
  assert.equal(scene.children.length,1);
  update([],settings);
  assert.equal(mesh.visible,false);
  update([s],{...settings,chVisionEnabled:false});
  assert.equal(mesh.visible,false);
});

test("CH and EN cones track animated visual sway and preserve signed offset and reach",()=>{
  const scene=new THREE.Group(),s=new THREE.Group(),body=new THREE.Group();
  s.position.set(4,.015,-3);s.userData.alive=true;s.add(body);scene.add(s);
  body.userData.characterVisual=true;
  const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,`expected ${expected}, got ${actual}`);
  for(const side of ["ch","en"]){
    const update=createVisionCones(scene,side),mesh=scene.children.at(-1),prefix=side+"Vision";
    const settings=Object.fromEntries(Object.entries({Enabled:true,Length:4,Width:90,Color:0xffffff,Fade:2,Edge:.05,Opacity:20,Gap:25}).map(([k,v])=>[prefix+k,v]));
    for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/3]){
      s.rotation.y=yaw;
      for(const sway of [-.9,0,.9]){
        // The child alone sways, lifts and lunges while logical actor stays put.
        body.position.set(sway,.3,.4);
        for(const gap of [-90,0,25]){
          settings[prefix+"Gap"]=gap;update([s],settings);
          const pose=mesh.geometry.attributes.pose,dx=Math.sin(yaw),dz=Math.cos(yaw),reach=4*gap/100;
          near(pose.getX(0),4+sway*dz+(.4+reach)*dx);
          near(pose.getY(0),-3-sway*dx+(.4+reach)*dz);
          near(pose.getZ(0),dx);near(pose.getW(0),dz);
          assert.equal(mesh.material.uniforms.reach.value,4);
          assert.deepEqual(s.position.toArray(),[4,.015,-3]);
        }
      }
    }
    // The idle visual returns to center without changing the actor or cone angle.
    body.position.set(0,0,0);s.rotation.y=0;settings[prefix+"Gap"]=0;
    update([s],settings);
    near(mesh.geometry.attributes.pose.getX(0),4);
    near(mesh.geometry.attributes.pose.getY(0),-3);
  }
});
