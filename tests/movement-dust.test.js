import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {createDust} from "../movement-dust.js";
test("steady movement emits pooled dust, sharp turns and stops let it fade",()=>{
  const scene=new THREE.Group(),dust=createDust(scene),mesh=scene.children[0];
  const b={dustEnabled:true,dustDelay:.4,dustSize:.18,dustAngle:25,dustRate:20,dustLife:.18,dustOpacity:15,dustLimit:10,floorColor:0x888888};
  const units=Array.from({length:12},()=>{const u=new THREE.Group();u.userData.alive=true;return u});
  function run(n,x,z){
    for(let i=0;i<n;i++){
      for(const u of units){u.position.x+=x;u.position.z+=z}
      dust.update(units,1/60,b,true);
    }
    return mesh.geometry.instanceCount;
  }
  assert.equal(run(22,.08,0),0);
  assert.equal(run(24,.08,0),10);
  assert.equal(run(16,0,.08),0);
  assert.equal(run(30,0,.08),10);
  assert.equal(run(20,0,0),0);
  dust.update([],0,b,false);
  assert.equal(run(45,.08,0),10);
  b.dustEnabled=false;
  assert.equal(run(1,.08,0),0);
  dust.dispose();
});
