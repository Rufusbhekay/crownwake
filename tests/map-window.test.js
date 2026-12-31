import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { TILE_SIZE, ITEM_MARGIN, mapBounds, insideMap, clampToMap, chooseHordeSpawn, bufferedFloorKeys, addVisibleFloor } from "../map-window.js";

test("CH stays centered on either side of tile boundaries for every map size",()=>{
  for(let size=3;size<=21;size++){
    for(const x of [-18.01,-18,-17.99,-.01,0,.01,9,17.99,18,18.01]){
      const center={x,z:-x/2};
      for(const margin of [0,ITEM_MARGIN,2.6,10.5]){
        const bounds=mapBounds(center,size,margin),reach=size*TILE_SIZE/2-margin;
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const edge={x:x+dx*reach,z:center.z+dz*reach};
          assert.ok(insideMap(edge,bounds));
          const outside={x:edge.x+dx*.01,z:edge.z+dz*.01};
          assert.ok(!insideMap(outside,bounds));
          assert.deepEqual(clampToMap(outside,bounds),edge);
        }
      }
    }
  }
});

test("every point in the playable window has at least one extra tile of ground",()=>{
  for(const x of [-45,-18.01,-.1,0,8.9,9,18.01,209]){
    const bounds=mapBounds({x,z:-2*x},9),keys=bufferedFloorKeys(bounds);
    for(const px of [bounds.minX,bounds.maxX])for(const pz of [bounds.minZ,bounds.maxZ]){
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        const tx=Math.floor(px/TILE_SIZE)+dx,tz=Math.floor(pz/TILE_SIZE)+dz;
        assert.ok(keys.has(tx+","+tz));
      }
    }
    assert.ok(keys.size<=144);
  }
});

test("zoom, aspect and camera offset can add ground without moving spawn bounds",()=>{
  const center=new THREE.Vector3(-27.1,.015,17.9),bounds=mapBounds(center,9);
  const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.01);
  for(const aspect of [9/16,16/9,21/9])for(const zoom of [.35,1,1.5])for(const offset of [-.3,0,.3]){
    const camera=new THREE.PerspectiveCamera(37,aspect,.1,160);
    camera.setViewOffset(aspect*1000,1000,0,offset*1000,aspect*1000,1000);
    camera.position.copy(center).add(new THREE.Vector3(11,18,18).multiplyScalar(1/zoom));
    camera.lookAt(center.x,.4,center.z);
    const keys=bufferedFloorKeys(bounds);
    addVisibleFloor(keys,camera);
    for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
      ray.setFromCamera({x:i/10,y:j/10},camera);
      const point=ray.ray.intersectPlane(plane,new THREE.Vector3());
      if(!point||point.clone().applyMatrix4(camera.matrixWorldInverse).z < -camera.far)continue;
      assert.ok(keys.has(Math.floor(point.x/TILE_SIZE)+","+Math.floor(point.z/TILE_SIZE)),
        "missing floor at "+[aspect,zoom,offset,i,j,point.x,point.z]);
    }
    assert.deepEqual(bounds,mapBounds(center,9));
  }
});

test("small windows use safe edge gaps without forcing a visible spawn",()=>{
  const center={x:-3,z:18.01},bounds=mapBounds(center,5,ITEM_MARGIN);
  const config={center,bounds,baseAngle:0,avoid:[],minimumDistance:28,minGap:21.2};
  const isVisible=p=>p.z<bounds.maxZ-.001;
  const first=chooseHordeSpawn({...config,isVisible});
  assert.ok(first&&insideMap(first,bounds)&&!isVisible(first));
  const next=chooseHordeSpawn({...config,isVisible,avoid:[first]});
  assert.ok(next&&insideMap(next,bounds)&&Math.hypot(next.x-first.x,next.z-first.z)>=config.minGap);
  assert.equal(chooseHordeSpawn({...config,isVisible:()=>true}),null);
  assert.equal(chooseHordeSpawn({...config,minimumDistance:60,isVisible:()=>false}),null);
});

test("the same EN spawn follows CH across tile seams without snapping",()=>{
  for(const x of [-18.01,-17.99,17.99,18.01]){
    const center={x,z:-x},bounds=mapBounds(center,9,ITEM_MARGIN);
    const spawn=chooseHordeSpawn({center,bounds,baseAngle:0,avoid:[],minimumDistance:28,minGap:21,isVisible:()=>false});
    assert.equal(spawn.x,x);
    assert.equal(spawn.z,center.z+28);
  }
});

test("moving CH gets hidden items on all four sides, with fallback when blocked",async()=>{
  const {chooseItemSpawn}=await import("../map-window.js");
  let seed=42;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const aspect of [9/16,16/9])for(let i=0;i<100;i++){
    const center=new THREE.Vector3(i*3,.01,-i*4),bounds=mapBounds(center,9,ITEM_MARGIN);
    const camera=new THREE.PerspectiveCamera(37,aspect,.1,160);
    camera.position.copy(center).add(new THREE.Vector3(11,18,18));
    camera.lookAt(center.x,.4,center.z);
    camera.updateMatrixWorld();
    const view=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const angle=Math.atan2(-11,18),occupied=[],sides=new Set();
    const hidden=p=>!view.intersectsSphere(new THREE.Sphere(new THREE.Vector3(p.x,.8,p.z),3.3));
    for(let j=0;j<4;j++){
      const point=chooseItemSpawn(center,bounds,angle,occupied,random,hidden);
      assert.ok(point&&hidden(point)&&insideMap(point,bounds)&&point.distanceTo(center)>=25);
      occupied.push(point);
      sides.add((4+Math.round((Math.atan2(point.z-center.z,point.x-center.x)-angle)*2/Math.PI))%4);
    }
    assert.equal(sides.size,4);
    assert.ok(chooseItemSpawn(center,bounds,angle,[],random,p=>p.x>center.x+50&&hidden(p)));
    assert.equal(chooseItemSpawn(center,bounds,angle,[],random,()=>false),null);
  }
});

import { edgeFocus, multiplayerBounds, clampBattlefield } from "../map-window.js";
test("camera stops near the viewport edges and tracks again in the middle",()=>{
  const right=new THREE.Vector3(18,0,-11).normalize(),down=new THREE.Vector3(11,0,18).normalize();
  for(const aspect of [1.9,.5])for(const x of [-1,0,1])for(const z of [-1,0,1]){
    const target=clampBattlefield(right.clone().multiplyScalar(x*120).addScaledVector(down,z*120),multiplayerBounds);
    const focus=p=>edgeFocus(p.clone(),multiplayerBounds,.53,aspect,.06);
    const camera=new THREE.PerspectiveCamera(37,aspect,.1,160);
    camera.setViewOffset(1000*aspect,1000,0,60,1000*aspect,1000);
    const f=focus(target);
    camera.position.copy(f).add(new THREE.Vector3(11,18,18).divideScalar(.53));
    camera.lookAt(f.x,.4,f.z);camera.updateMatrixWorld();
    const p=target.clone().project(camera);
    assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
    if(x)assert.ok(x*p.x>.89);
    if(z)assert.ok(-z*p.y>.82);
    const middle=target.clone().multiplyScalar(.1);
    assert.ok(focus(middle).distanceTo(middle)<1e-6);
    if(x&&!z)assert.ok(focus(target.clone().multiplyScalar(.97)).distanceTo(f)<1e-6);
  }
});

test("compact fields fit multiplayer spawns and Campaign pickups",async()=>{
  const {campaignMatch}=await import("../campaign-match.js");
  const {chooseItemSpawn}=await import("../map-window.js");
  for(const size of [3,4,5]){
    const game=campaignMatch([1,2,3,4],42,{mapSize:size,healthCount:4,squareCount:4});
    const origin={x:0,y:0,z:0};
    assert.deepEqual(game.bounds,mapBounds(origin,size));
    game.advance(1,[]);
    for(const p of [...game.units,...game.items])
      assert.ok(insideMap({x:p.x/10,z:p.z/10},game.bounds));
    const bounds=mapBounds(origin,size,ITEM_MARGIN);
    assert.ok(insideMap(chooseItemSpawn(origin,bounds,0,[],()=>.5,()=>true),bounds));
  }
});

test("rectangular maps preserve independent limits in Campaign and multiplayer",async()=>{
  const {campaignMatch}=await import("../campaign-match.js");
  for(const [w,d] of [[5,4],[5,3],[4,3],[6,5],[6,4],[6,3],[3,6],[21,3],[3,21]]){
    const bounds=mapBounds({x:0,z:0},w,0,d);
    assert.deepEqual(bounds,{minX:-9*w,maxX:9*w,minZ:-9*d,maxZ:9*d});
    assert.deepEqual(clampBattlefield({x:500,z:-500},bounds,1),{x:9*w-1,z:1-9*d});
    const g=campaignMatch([1,2,3,4],12,{mapSize:w,mapDepth:d,squareCount:8,healthCount:6});
    assert.deepEqual(g.bounds,bounds);
    g.advance(100,[]);
    for(const p of [...g.items,...g.units.flatMap(u=>u.members)])
      assert.ok(insideMap({x:p.x/10,z:p.z/10},bounds));
    for(const x of [bounds.minX,bounds.maxX])for(const z of [bounds.minZ,bounds.maxZ]){
      const corner=new THREE.Vector3(x,0,z);
      const focus=edgeFocus(corner.clone(),bounds,.8,1.8);
      const camera=new THREE.PerspectiveCamera(37,1.8,.1,160);
      camera.position.copy(focus).add(new THREE.Vector3(11,18,18).divideScalar(.8));
      camera.lookAt(focus.x,.4,focus.z);camera.updateMatrixWorld();
      const p=corner.project(camera);
      assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
    }
  }
});
