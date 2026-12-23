import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {createLungeTrails,speedBoostActive} from '../lunge-trail.js';
import {applySpeedPickup,pickupEffectOwner} from '../pickup-blueprints.js';

function actor(color){const object=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.3,1.22,.3),new THREE.MeshStandardMaterial({color}));body.userData.characterVisual=true;body.position.y=.61;object.add(body);object.userData={alive:true,damageMaterials:[{baseColor:new THREE.Color(color)}],lunging:false};return object}
function setup(capacity=48){const scene=new THREE.Group(),camera=new THREE.PerspectiveCamera();camera.position.set(2,3,4);camera.lookAt(0,0,0);camera.updateMatrixWorld();return {scene,camera,trails:createLungeTrails(scene,{capacity}),options:{isLunging:a=>a.userData.lunging}}}
test('CH and EN mesh trails follow only lunges and fade after motion stops',()=>{
 const {scene,camera,trails,options}=setup(),ch=actor(0x3355aa),en=actor(0xba2535);
 trails.update([ch,en],camera,.016,options);ch.position.x+=1;en.position.x-=1;
 trails.update([ch,en],camera,.016,options);assert.equal(scene.children.length,0);
 ch.userData.lunging=en.userData.lunging=true;ch.position.x+=1;en.position.x-=1;
 trails.update([ch,en],camera,.016,options);assert.equal(scene.children.length,2);
 assert.ok(scene.children.every(m=>m.visible&&m.material.uniforms.weights.value[0]>0));
 assert.equal(scene.children[0].material.uniforms.primary.value.getHex(),0x3355aa);
 assert.equal(scene.children[1].material.uniforms.primary.value.getHex(),0xba2535);
 const alpha=scene.children[0].material.uniforms.weights.value[0];
 ch.userData.lunging=en.userData.lunging=false;trails.update([ch,en],camera,.05,options);
 assert.ok(scene.children[0].material.uniforms.weights.value[0]<alpha);
 trails.update([ch,en],camera,.1,options);assert.ok(scene.children.every(m=>!m.visible));
 trails.dispose();assert.equal(scene.children.length,0);
});
test('trail pool is bounded, reused, and hidden for reduced motion or pause',()=>{
 const {scene,camera,trails,options}=setup(1),a=actor(0xffaa00),b=actor(0x00aaff);
 a.userData.lunging=b.userData.lunging=true;trails.update([a,b],camera,.016,options);
 a.position.x++;b.position.x++;trails.update([a,b],camera,.016,options);
 assert.equal(scene.children.length,1);assert.equal(scene.children.filter(m=>m.visible).length,1);
 trails.update([a,b],camera,.016,{...options,reducedMotion:true});assert.equal(scene.children[0].visible,false);
 a.position.x++;trails.update([a,b],camera,.016,options);assert.equal(scene.children.length,1);assert.equal(scene.children[0].visible,true);
 trails.update([a,b],camera,.016,{...options,enabled:false});assert.equal(scene.children[0].visible,false);
 trails.dispose();
});
test('speed pickup enables trails only for the boosted team or enemy horde until expiry',()=>{
 const {scene,camera,trails}=setup(),ch=actor(0x3355aa),en=actor(0xba2535),other=actor(0x22aa33);
 const playerEffects={energyUntil:0};ch.userData.faction='player';en.userData.faction=other.userData.faction='enemy';
 en.userData.horde={};other.userData.horde={};let now=5;
 const options={isLunging:a=>speedBoostActive(pickupEffectOwner(a,playerEffects),now,1.5)};
 assert.equal(applySpeedPickup(ch,playerEffects,now,3),true);assert.equal(applySpeedPickup(en,playerEffects,now,2),true);
 trails.update([ch,en,other],camera,.016,options);ch.position.x++;en.position.x++;other.position.x++;
 trails.update([ch,en,other],camera,.016,options);assert.equal(scene.children.filter(m=>m.visible).length,2);
 assert.equal(speedBoostActive(pickupEffectOwner(other,playerEffects),now,1.5),false);
 now=7;assert.equal(speedBoostActive(pickupEffectOwner(en,playerEffects),now,1.5),false);
 assert.equal(speedBoostActive(pickupEffectOwner(ch,playerEffects),now,1.5),true);
 now=8;assert.equal(speedBoostActive(pickupEffectOwner(ch,playerEffects),now,1.5),false);
 assert.equal(speedBoostActive(playerEffects,6,1),false);
 ch.position.x++;en.position.x++;trails.update([ch,en,other],camera,.1,options);
 trails.update([ch,en,other],camera,.1,options);assert.ok(scene.children.every(m=>!m.visible));
 trails.dispose();
});
test('body samples stay on the travelled path through turns and preserve the gradient',()=>{
 const {scene,camera,trails,options}=setup(),a=actor(0x1188cc);
 const body=a.children[0];
 body.material.userData.chSecondaryUniform={value:new THREE.Color(0x445566)};
 a.userData.lunging=true;
 a.scale.setScalar(1.5);
 a.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));
 trails.update([a],camera,.016,options);
 a.position.x=1;
 trails.update([a],camera,.05,options);
 a.position.z=1;
 trails.update([a],camera,.05,options);
 const [mesh]=scene.children;
 assert.equal(scene.children.length,1);
 assert.ok(mesh.isInstancedMesh&&mesh.geometry===body.geometry);
 assert.equal(mesh.material.uniforms.secondary.value.getHex(),0x445566);
 assert.ok(mesh.count>=14&&mesh.count<=20);
 const pose=new THREE.Matrix4(),weights=mesh.material.uniforms.weights.value;
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,pose);
   const [x,y,z]=pose.elements.slice(12,15);
   assert.ok(z===0||x===1);
   assert.ok(Math.abs(y-.915)<.001);
   if(i)assert.ok(weights[i]>weights[i-1]);
 }
 assert.ok(pose.elements[14]>.8);
 trails.update([a],camera,.08,options);
 assert.ok(mesh.count<10);
 trails.update([a],camera,.08,options);
 assert.equal(mesh.visible,false);
});
test('sustained boost remains bounded at different frame rates and death clears history',()=>{
 for(const fps of [30,60,120]){
   const {scene,camera,trails,options}=setup(),a=actor(0xaa2211);
   a.userData.lunging=true;
   for(let i=0;i<fps;i++){a.position.x+=6/fps;trails.update([a],camera,1/fps,options)}
   const [mesh]=scene.children;
   assert.ok(mesh.count>=19&&mesh.count<=20);
   a.userData.alive=false;
   trails.update([a],camera,1/fps,options);
   assert.equal(mesh.visible,false);
 }
});

test('independent CH and EN length, opacity, fade and trigger switches update live',()=>{
 const {scene,camera,trails}=setup(),ch=actor(0xffaaaa),en=actor(0x334455);
 const team={enabled:true,lunge:true,boost:false,lifetime:.08,opacity:.3,fade:1};
 const enemy={enabled:true,lunge:false,boost:true,lifetime:.3,opacity:.12,fade:2};
 const options={settingsFor:a=>a===ch?team:enemy,isLunging:a=>a===en,isBoosted:a=>a===ch};
 const step=()=>{ch.position.x+=.1;en.position.z+=.1;trails.update([ch,en],camera,.02,options)};
 step();step();assert.equal(scene.children.length,0);
 options.isLunging=a=>a===ch;options.isBoosted=a=>a===en;
 step();
 const [a,b]=scene.children;
 assert.ok(Math.abs(a.material.uniforms.weights.value[0]-.3*.75)<1e-6);
 assert.ok(Math.abs(b.material.uniforms.weights.value[0]-.12*(1-.02/.3)**2)<1e-6);
 team.lunge=enemy.boost=false;
 for(let i=0;i<5;i++)step();
 assert.equal(a.visible,false);assert.equal(b.visible,true);
 enemy.enabled=false;step();assert.equal(b.visible,false);
});

test('trail follows the current body effect and live gradient colours',()=>{
 const {scene,camera,trails,options}=setup(),a=actor(0x445566),body=a.children[0];
 body.material.userData.chPrimaryUniform={value:new THREE.Color(0x445566)};
 body.material.userData.chSecondaryUniform={value:new THREE.Color(0x223344)};
 a.userData.lunging=true;trails.update([a],camera,.016,options);
 a.position.x=.2;trails.update([a],camera,.016,options);
 const uniforms=scene.children[0].material.uniforms;
 body.material.color.setHex(0x0099ff);
 body.material.userData.chSecondaryUniform.value.setHex(0x00ff88);
 a.position.x=.4;trails.update([a],camera,.016,options);
 assert.equal(uniforms.effect.value.getHex(),0x0099ff);
 assert.equal(uniforms.secondary.value.getHex(),0x00ff88);
});

test('trails mask the soldier body without adding visible geometry and release the mask',()=>{
 const {scene,camera,trails,options}=setup(),a=actor(0x3355aa),body=a.children[0];
 a.userData.lunging=true;trails.update([a],camera,.016,options);
 a.position.x=.2;trails.update([a],camera,.016,options);
 const mask=body.children.find(child=>child.userData.trailDepthMask);
 assert.ok(mask);assert.equal(mask.material.colorWrite,false);assert.equal(mask.material.depthWrite,false);assert.equal(mask.material.stencilWrite,true);assert.equal(mask.material.stencilZPass,THREE.ReplaceStencilOp);assert.equal(scene.children[0].material.stencilFunc,THREE.NotEqualStencilFunc);
 trails.update([a],camera,.016,{...options,enabled:false});
 assert.equal(body.children.includes(mask),false);
 trails.dispose();
});
