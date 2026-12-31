import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { animateBlueprint, animationDefaults as defaults } from "../blueprint-animations.js";
import { applyModelTransform, transformDefaults } from "../blueprint-transforms.js";
import { BOMB_KEY } from "../bomb-blueprint.js";
import { HEALTH_KEY, SQUARE_KEY, TALL_KEY, COIN_CRATE_KEY } from "../pickup-blueprints.js";

function item(key){
  const group=new THREE.Group(),visual=new THREE.Group(),bounceGroup=new THREE.Group();
  visual.add(new THREE.Mesh(new THREE.BoxGeometry(2,3,1)));
  bounceGroup.add(visual);
  group.add(bounceGroup);
  Object.assign(group.userData,{placedModelKey:key,healthPickup:key===HEALTH_KEY,interactable:key===COIN_CRATE_KEY||key===SQUARE_KEY||key===TALL_KEY,visual,bounceGroup});
  applyModelTransform(group,{...transformDefaults,healthRotationX:30});
  return group;
}

test("floating pickup preserves saved tilt, ground reference and height through edits",()=>{
  const model=item(HEALTH_KEY),data=model.userData;
  const tilt=data.visual.quaternion.clone();
  animateBlueprint(data,defaults,1);
  assert.equal(data.bounceGroup.rotation.y,Math.PI/2);
  const lift=data.bounceGroup.position.y;
  assert.ok(lift>0&&lift<=defaults.healthBobHeight);
  applyModelTransform(model,{...transformDefaults,healthRotationX:30,healthSizeY:10});
  assert.ok(data.visual.quaternion.equals(tilt));
  assert.equal(data.bounceGroup.rotation.y,Math.PI/2);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(model).min.y-lift)<1e-6);
  assert.equal(model.position.y,0);
  animateBlueprint(data,{...defaults,healthAnimation:false},1);
  assert.equal(data.bounceGroup.rotation.y,0);
  assert.equal(data.bounceGroup.position.y,0);
  assert.ok(data.visual.quaternion.equals(tilt));
});

test("box types wait independently, stretch, compress and settle on the ground",()=>{
  const square=item(SQUARE_KEY),tall=item(TALL_KEY);
  const settings={...defaults,tallBounceDelay:1};
  for(const dt of [1.1,.2,.5]){
    for(const model of [square,tall]){
      animateBlueprint(model.userData,settings,dt);
      assert.ok(Math.abs(new THREE.Box3().setFromObject(model).min.y)<1e-6);
    }
    assert.equal(square.userData.bounceGroup.scale.y,1);
    const y=tall.userData.bounceGroup.scale.y;
    if(dt===1.1)assert.ok(y>1);
    else if(dt===.2)assert.ok(y<1);
    else assert.equal(y,1);
  }
  animateBlueprint(tall.userData,settings,.99);
  assert.equal(tall.userData.bounceGroup.scale.y,1);
  animateBlueprint(tall.userData,settings,.11);
  assert.ok(tall.userData.bounceGroup.scale.y>1);
});

test("disabling idle bounce restores the resting pose and keeps hit reactions",()=>{
  const data=item(SQUARE_KEY).userData;
  animateBlueprint(data,defaults,10.1);
  assert.ok(data.bounceGroup.scale.y>1);
  const disabled={...defaults,squareAnimation:false};
  animateBlueprint(data,disabled,0);
  assert.equal(data.bounceGroup.scale.y,1);
  data.bounceTime=0;
  animateBlueprint(data,disabled,.1);
  assert.ok(data.bounceGroup.scale.y>1);
  animateBlueprint(data,disabled,.8);
  assert.equal(data.bounceGroup.scale.y,1);
});

test("health float height and cycle are independent of spin",()=>{
  const data=item(HEALTH_KEY).userData;
  const settings={...defaults,healthBobPeriod:4,healthBobHeight:.4};
  animateBlueprint(data,settings,2);
  assert.equal(data.bounceGroup.position.y,.4);
  animateBlueprint(data,settings,2);
  assert.equal(data.bounceGroup.position.y,0);
  animateBlueprint(data,{...settings,healthBobHeight:0},1);
  assert.equal(data.bounceGroup.position.y,0);
  assert.equal(data.bounceGroup.rotation.y,Math.PI/2);
});

test("bomb spin and float match Health defaults but use independent controls",()=>{
  const bomb=item(BOMB_KEY),health=item(HEALTH_KEY);
  const pivot=bomb.userData.bounceGroup,other=health.userData.bounceGroup;
  for(const model of [bomb,health])animateBlueprint(model.userData,defaults,.5);
  assert.equal(pivot.rotation.y,other.rotation.y);
  assert.equal(pivot.position.y,other.position.y);
  const settings={...defaults,bombSpinSpeed:180,bombBobHeight:.6,bombBobPeriod:2};
  animateBlueprint(bomb.userData,{...settings,bombAnimation:false},0);
  assert.equal(pivot.rotation.y,0);
  assert.equal(pivot.position.y,0);
  animateBlueprint(bomb.userData,settings,1);
  assert.equal(pivot.rotation.y,Math.PI);
  assert.equal(pivot.position.y,.6);
  assert.equal(bomb.position.lengthSq(),0);
  assert.equal(other.rotation.y,Math.PI/4);
});

test("bomb float-only moves vertically without spinning",()=>{
  const data=item(BOMB_KEY).userData;
  animateBlueprint(data,{...defaults,bombFloatOnly:true,bombBobPeriod:4,bombBobHeight:.4},2);
  assert.equal(data.bounceGroup.rotation.y,0);
  assert.equal(data.bounceGroup.position.y,.4);
});

test("open coin box stays at its configured size through idle pulses and hits",()=>{
  const data=item(COIN_CRATE_KEY).userData;
  data.visual.scale.set(1.3,.9,1.5);
  data.idleTime=defaults.squareBounceDelay;
  for(let i=0;i<120;i++){
    if(i===30||i===50)data.bounceTime=0;
    animateBlueprint(data,defaults,1/60);
    assert.equal(data.bounceGroup.scale.y,1);
    assert.deepEqual(data.visual.scale.toArray(),[1.3,.9,1.5]);
  }
});
