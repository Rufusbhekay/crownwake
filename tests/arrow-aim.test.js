import test from "node:test";
import assert from "node:assert/strict";
import {Scene,PerspectiveCamera,Vector3} from "../vendor/three.module.js";
import {previewVolley,createAimPreview} from "../arrow-aim.js";
import {arrowDefaults} from "../arrow-projectile.js";
import {planVolley} from "../arrow-volley.js";

const soldiers=[0,3].map(x=>({position:new Vector3(x,0,0),userData:{alive:true}}));
const center=new Vector3(),target=new Vector3(24,0,3);
const cfg={...arrowDefaults,arrowSpread:2,arrowAimColor:0xffffff,arrowAimWidth:.065,
  arrowAimRingOpacity:90,arrowAimRingWidth:.07,arrowAimSize:100,
  arrowAimOpacity:85,arrowAimRing:true,arrowAimTrail:true};

test("hover follows the real centre shot and spread without consuming a volley",()=>{
  assert.equal(previewVolley(soldiers,center,center,cfg,1.8),null);
  const {shot,disk}=previewVolley(soldiers,center,target,cfg,1.8);
  const real=planVolley([{x:0,y:.7,z:0}],[target],cfg,()=>0,1.8)[0].shot;
  assert.deepEqual(shot,real);
  assert.deepEqual(disk,{x:24,z:3,radius:2});
});
test("aim ribbon ends at the circle and can be hidden independently",()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(37,1.8,.1,150);
  camera.position.set(11,18,18);camera.lookAt(center);
  const preview=createAimPreview(scene),data=previewVolley(soldiers,center,target,cfg,1.8);
  preview.draw(data,camera,cfg,1);
  assert.equal(preview.ring.scale.x,4);
  const pos=preview.trail.geometry.attributes.position;
  const end=new Vector3().fromBufferAttribute(pos,pos.count-1).add(new Vector3().fromBufferAttribute(pos,pos.count-2)).multiplyScalar(.5);
  assert.ok(end.distanceTo(target)<.00001);
  preview.draw(data,camera,{...cfg,arrowAimSize:150,arrowAimTrail:false},2);
  assert.equal(preview.ring.scale.x,6);
  assert.equal(preview.trail.visible,false);
  assert.equal(data.disk.radius,2);
  preview.draw({...data,disk:{...data.disk,radius:.1}},camera,cfg);
  assert.equal(preview.ring.scale.x,2.9);
  assert.equal(preview.ring.material.uniforms.ringOpacity.value,.9);
  preview.confirm(1);
  assert.equal(preview.trail.material.uniforms.tint.value.getHex(),0xff3025);
  assert.equal(preview.holdFlash(1.1,true),true);
  assert.equal(preview.holdFlash(1.18,true),false);
  assert.equal(preview.trail.visible,false);
  assert.equal(preview.ring.visible,false);
});

test("aim centre fade is visual-only and independent from ring thickness and opacity",()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(37,1.8,.1,150);
  camera.position.set(11,18,18);camera.lookAt(center);
  const preview=createAimPreview(scene),data=previewVolley(soldiers,center,target,cfg,1.8);
  for(const fade of [0,65,100,200,300]){
    const settings={...cfg,arrowAimRingFade:fade};
    preview.draw(data,camera,settings);
    assert.equal(preview.ring.material.uniforms.centerFade.value,fade/100);
    assert.equal(preview.ring.material.uniforms.rim.value,cfg.arrowAimRingWidth/2);
    assert.equal(preview.ring.material.uniforms.ringOpacity.value,.9);
    assert.equal(preview.ring.scale.x,4);
    assert.deepEqual(previewVolley(soldiers,center,target,settings,1.8),data);
  }
});

test("aim grid spacing and subpixel thickness are independent of the circle",()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(37,1.8,.1,150);
  camera.position.set(11,18,18);camera.lookAt(center);
  const preview=createAimPreview(scene),data=previewVolley(soldiers,center,target,cfg,1.8);
  for(const size of [.25,1,3]){
    preview.draw(data,camera,{...cfg,arrowAimGridSize:size,arrowAimGridWidth:.025,arrowAimGridVisible:true});
    assert.equal(preview.ring.material.uniforms.gridSize.value,size);
    assert.equal(preview.ring.material.uniforms.gridWidth.value,.025);
    assert.equal(preview.ring.scale.x,4);
  }
  preview.draw(data,camera,{...cfg,arrowAimGridVisible:false});
  assert.equal(preview.ring.material.uniforms.gridWidth.value,0);
});
