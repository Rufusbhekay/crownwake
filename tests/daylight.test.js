import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {daylightController} from "../daylight.js";

test("HDR daylight reuses its radiance map and leaves the background untouched",()=>{
  const scene=new THREE.Scene(),apply=daylightController(scene);
  const background=scene.background=new THREE.Color(0x77aaee);
  const settings={hdriEnabled:true,hdriIntensity:.2,hdriRotation:0};
  apply(settings);
  const map=scene.environment;
  assert.equal(map.mapping,THREE.EquirectangularReflectionMapping);
  assert.ok(map.image.data.some(n=>THREE.DataUtils.fromHalfFloat(n)>1));
  assert.equal(scene.environmentIntensity,.2);
  apply({...settings,hdriEnabled:false});
  assert.equal(scene.environment,null);
  apply({...settings,hdriRotation:90,hdriIntensity:1.25});
  assert.equal(scene.environment,map);
  assert.equal(scene.environmentRotation.y,Math.PI/2);
  assert.equal(scene.environmentIntensity,1.25);
  assert.equal(scene.background,background);
  assert.equal(background.getHex(),0x77aaee);
});
