import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {floorCutouts} from "../grate-floor.js";
import {OCTAGON_KEY,GRATE_KEY,applyModelTransform} from "../blueprint-transforms.js";

function fixture(){
  const base=new THREE.PlaneGeometry(18,18).rotateX(-Math.PI/2);
  const tiles=[[-9,-9],[-9,9],[9,-9],[9,9]].map(([x,z])=>{
    const tile=new THREE.Mesh(base);
    tile.position.set(x,.01,z);
    tile.updateMatrixWorld();
    return tile;
  });
  const cuts=floorCutouts(base,tiles);
  const sample=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObjects(tiles)[0];
  const update=models=>{cuts.invalidate();cuts.sync(models)};
  return {base,tiles,cuts,update,sample};
}
function grate(x,z,size=1,angle=0,key=GRATE_KEY){
  const model=new THREE.Group(),pivot=new THREE.Group(),visual=new THREE.Group();
  model.position.set(x,.015,z);
  model.userData={placedModelKey:key,visual,adjustment:{
    rotation:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle).toArray()
  }};
  model.add(pivot);pivot.add(visual);visual.add(new THREE.Mesh(new THREE.BoxGeometry(7.2,.32,7.2)));
  applyModelTransform(model,{grateSize:size,grateDepth:1,octagonSize:size,octagonDepth:1});
  return model;
}

test("octagonal floor cut leaves the four clipped corners intact when swapping shapes",()=>{
  const {update,sample}=fixture();
  update([grate(0,0)]);
  assert.ok(!sample(3.1,3.1));
  update([grate(0,0,1,0,OCTAGON_KEY)]);
  for(const x of [-1,1])for(const z of [-1,1]){
    assert.ok(sample(x*3.1,z*3.1));
    assert.ok(!sample(x*3.1,z*2.3));
  }
});

test("a rotated grate cuts every floor tile it straddles and preserves the grid UVs",()=>{
  const {base,tiles,update,sample}=fixture(),g=grate(-.45,.21,1,Math.PI/5);
  const uv=sample(5,6).uv;
  update([g]);
  assert.ok(tiles.every(t=>t.geometry!==base));
  assert.ok(uv.distanceTo(sample(5,6).uv)<1e-6);
  for(let i=0;i<24;i++)for(let j=0;j<24;j++){
    const p=g.userData.visual.localToWorld(new THREE.Vector3((i-11.5)*6.856/24,0,(j-11.5)*6.856/24));
    assert.equal(sample(p.x,p.z),undefined);
  }
  const corner=g.userData.visual.localToWorld(new THREE.Vector3(3.59,0,3.59));
  assert.ok(sample(corner.x,corner.z));
});

test("overlaps, dragging, tile reuse and deleting grates restore the right floor",()=>{
  const {base,tiles,cuts,update,sample}=fixture();
  const a=grate(4,5),b=grate(8,5);
  update([a,b]);
  assert.equal(tiles.filter(t=>t.geometry!==base).length,1);
  assert.ok(!sample(2,5)&&!sample(6,5)&&!sample(10,5));
  const geo=tiles[3].geometry;
  update([a,b]);assert.equal(tiles[3].geometry,geo);
  a.position.x=-6;
  update([a,b]);
  assert.ok(sample(2,5)&&!sample(-6,5)&&!sample(6,5));
  cuts.release(tiles[3]);assert.equal(tiles[3].geometry,base);
  update([a]);assert.ok(sample(6,5));
  update([]);assert.ok(tiles.every(t=>t.geometry===base));
});

test("a grate can cover an entire streamed tile, then shrink to one cell",()=>{
  const {update,sample}=fixture();
  const g=grate(9,9,4);
  update([g]);assert.ok(!sample(1,1)&&!sample(17,17));
  applyModelTransform(g,{grateSize:.25,grateDepth:.5});
  update([g]);assert.ok(sample(8,8)&&!sample(9,9)&&sample(10,10));
});

test("the floor meets the square rim directly without an exterior channel",()=>{
  const {update,sample}=fixture();
  update([grate(0,0)]);
  for(const x of [3.61,3.65,3.8]){
    assert.ok(Math.abs(sample(x,.5).point.y-.01)<1e-6);
  }
  assert.ok(!sample(3.4,.5));
  update([]);
  assert.ok(sample(3.4,.5));
});

test("the octagonal recess supports the rim below the bevel and clears when removed",()=>{
  const {tiles,update,sample}=fixture();
  update([grate(0,0,1,0,OCTAGON_KEY)]);
  const bevel=sample(3.8,.5),seat=sample(3.65,.5);
  assert.ok(bevel.point.y<.01&&bevel.point.y>-.04);
  assert.ok(seat.point.y<-.29);
  assert.ok(!sample(3.2,.5));
  const wall=new THREE.Raycaster(new THREE.Vector3(0,-.5,.5),new THREE.Vector3(1,0,0));
  assert.ok(wall.intersectObjects(tiles).length);
  update([]);
  assert.ok(tiles.every(tile=>!tile.children.length));
  assert.ok(Math.abs(sample(3.65,.5).point.y-.01)<1e-6);
});
