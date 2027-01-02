import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {straightGrate,squareGrateDefaults} from "../square-grate.js";
import {grateJoints,fittedLineOffsets} from "../grate-joints.js";
import {floorCutouts} from "../grate-floor.js";
import {applyModelTransform,DROP_GRATE_KEY,FIXED_GRATE_KEY} from "../blueprint-transforms.js";
import {hingedGrate} from "../hinged-grate.js";
const defaults={...squareGrateDefaults,grateSize:1,grateDepth:1};
const eps=2e-5;
function make(key,cells,x=0,z=0,angle=0,settings=defaults,openings=key===DROP_GRATE_KEY?1:0){
 const model=new THREE.Group(),pivot=new THREE.Group(),visual=new THREE.Group();
 model.add(pivot);pivot.add(visual);model.position.set(x,.015,z);
 const {scene,updateGrate,tintGrate}=straightGrate(settings,key===DROP_GRATE_KEY,key===FIXED_GRATE_KEY);
 visual.add(scene);const d=model.userData;
 Object.assign(d,{placedModelKey:key,visual,adjustment:{cells,boxSnap:true,openings,
  rotation:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle).toArray()},
  updateGrate,tintGrate,hinge:hingedGrate(model,scene,true)});
 applyModelTransform(model,settings);
 const [dx,dz]=d.grateExtension;
 return {model,d,scene,x,z,rotation:angle,hx:3.6+dx,hz:3.6+dz,latticeSpacing:d.preferredLatticePitch,latticeBar:d.preferredLatticeBar,moving:d.openingCount>0}
}
function join(panels){
 grateJoints(panels).forEach((j,i)=>{
  const p=panels[i];
  Object.assign(p.d,{seamlessGrate:true,joinedSides:j.sides,joinedContacts:j.contacts});
  Object.assign(p.d,p.d.updateGrate.setJoint({...j,seamless:true,isolated:!j.sides.some(Boolean)}));
  p.model.updateMatrixWorld(true);
 });
}
test("fitted lattice divides every authored exterior interval into complete, near-uniform cells",()=>{
 for(const pitch of [.12,.25,.47]){
  const limits=[-13.05,-6.23,-2.17,2.17,6.23,13.05];
  const lines=fittedLineOffsets(limits,pitch);
  for(const edge of limits)assert.ok(lines.some(v=>Math.abs(v-edge)<eps));
  for(let i=1;i<lines.length;i++)assert.ok(lines[i]-lines[i-1]>.8*pitch&&lines[i]-lines[i-1]<1.2*pitch);
 }
});
test("open moving grate has a continuous square cut, no stationary pieces intrude",()=>{
 for(const cell of [1,1.7,3.5])for(const gap of [0,.09,.45]){
  const p=make(DROP_GRATE_KEY,[40,16],0,0,0,{...defaults,grateCellSize:cell,grateGap:gap});
  join([p]);
  const leaf=p.scene.dropLeaves[0],cx=leaf.position.x,cz=leaf.userData.centerZ,half=p.d.grateBoxSpan/2;
  const grid=p.scene.getObjectByName("SquareGrid"),a=grid.geometry.attributes.position;
  for(let i=0;i<a.count;i+=36){
   const xs=[],zs=[];for(let j=i;j<i+36;j++){xs.push(a.getX(j));zs.push(a.getZ(j))}
   const overlapX=Math.min(cx+half,Math.max(...xs))-Math.max(cx-half,Math.min(...xs));
   const overlapZ=Math.min(cz+half,Math.max(...zs))-Math.max(cz-half,Math.min(...zs));
   assert.ok(overlapX<eps||overlapZ<eps,"fixed grid protrudes inside moving opening");
  }
  // Sample along the four stationary edges with the moving leaf removed.
  assert.equal(leaf.cutRim.visible,false);
  p.d.hinge.pose(1);
  const rim=leaf.cutRim;
  assert.equal(rim.visible,true);
  p.scene.remove(leaf);p.scene.updateMatrixWorld(true);
  for(const sign of [-1,1])for(let i=1;i<20;i++){
   const q=-half+2*half*i/20;
   for(const [x,z] of [[cx+q,cz+sign*(half+.001)],[cx+sign*(half+.001),cz+q]]){
    const hits=new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(rim);
    assert.ok(hits.length,"cut edge interrupted");
   }
  }
  assert.equal(new THREE.Raycaster(new THREE.Vector3(cx,1,cz),new THREE.Vector3(0,-1,0)).intersectObject(grid).length,0);
 }
});
test("floor follows the straight grate edge with a tiny continuous overlap across streamed tiles",()=>{
 for(const angle of [0,Math.PI/5,Math.PI/2]){
  const p=make(FIXED_GRATE_KEY,[24,8],0,0,angle);join([p]);
  const base=new THREE.PlaneGeometry(6,6).rotateX(-Math.PI/2);
  const tiles=[];for(let x=-9;x<=9;x+=6)for(let z=-9;z<=9;z+=6){
   const tile=new THREE.Mesh(base);tile.position.set(x,.01,z);tile.updateMatrixWorld();tiles.push(tile)
  }
  floorCutouts(base,tiles).sync([p.model]);
  const point=(x,z)=>p.d.visual.localToWorld(new THREE.Vector3(x,0,z));
  const hit=(x,z)=>{const v=point(x,z);return new THREE.Raycaster(new THREE.Vector3(v.x,1,v.z),new THREE.Vector3(0,-1,0)).intersectObjects(tiles).length>0};
  for(const sign of [-1,1])for(let i=1;i<30;i++){
   const x=-p.hx+2*p.hx*i/30,z=-p.hz+2*p.hz*i/30;
   assert.ok(hit(x,sign*(p.hz+.002)));assert.ok(!hit(x,sign*(p.hz-.04)));
   assert.ok(hit(sign*(p.hx+.002),z));assert.ok(!hit(sign*(p.hx-.04),z));
  }
 }
});

test("closed seamless hatch has the same visible top lattice as an uninterrupted panel",()=>{
 for(const cell of [1,1.7,3.5])for(const gap of [0,.15]){
  const settings={...defaults,grateCellSize:cell,grateGap:gap};
  const p=make(DROP_GRATE_KEY,[40,16],0,0,0,settings),ref=make(DROP_GRATE_KEY,[40,16],0,0,0,settings,0);
  join([p]);join([ref]);
  const leaf=p.scene.dropLeaves[0],rim=leaf.cutRim;
  assert.equal(rim.visible,false);
  function boxes(scene){
   const list=[];
   for(const mesh of scene.children){
    if(!mesh.visible||mesh.name==="SquareFrame")continue;
    const a=mesh.geometry.attributes.position,detail=mesh.geometry.attributes.grateDetailWidth;
    for(let k=0;k<a.count;k+=36){
     const xs=[],zs=[],ys=[];
     for(let i=k;i<k+36;i++){
      xs.push(a.getX(i)+mesh.position.x);zs.push(a.getZ(i)+mesh.position.z);ys.push(a.getY(i)+mesh.position.y);
     }
     list.push({x:[Math.min(...xs),Math.max(...xs)],z:[Math.min(...zs),Math.max(...zs)],y:Math.max(...ys),detail:detail.getX(k)});
    }
   }
   return list;
  }
  const actual=boxes(p.scene),expected=boxes(ref.scene);
  // Every rectangle in the closed visible lattice must be a complementary
  // piece of a reference rib, with identical top height and filter width.
  const inside=(a,b)=>a.x[0]>=b.x[0]-eps&&a.x[1]<=b.x[1]+eps&&a.z[0]>=b.z[0]-eps&&a.z[1]<=b.z[1]+eps&&Math.abs(a.y-b.y)<eps&&Math.abs(a.detail-b.detail)<eps;
  assert.ok(actual.every(a=>expected.some(b=>inside(a,b))),"closed hatch introduces extra or mismatched ribs");
  const area=b=>(b.x[1]-b.x[0])*(b.z[1]-b.z[0]);
  assert.ok(Math.abs(actual.reduce((n,b)=>n+area(b),0)-expected.reduce((n,b)=>n+area(b),0))<.0002,"closed hatch loses lattice area");
  p.d.hinge.pose(1);assert.equal(rim.visible,true);
  p.d.hinge.pose(0);assert.equal(rim.visible,false);
 }
});
