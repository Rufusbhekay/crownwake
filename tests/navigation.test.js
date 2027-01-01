import test from 'node:test';
import assert from 'node:assert/strict';
import { expandedObstacle, findObstaclePath, pointInsideObstacle, segmentHitsObstacle, gemShaftNavigation, gemShaftBlocks, stopAtGemShaft } from '../navigation.js';
const box={minX:-1,maxX:1,minZ:-1,maxZ:1}, clear=.3;
function checkRoute(start,goal,boxes){
  const route=findObstaclePath(start,goal,boxes,clear);assert.ok(route.length);
  let from=start;for(const to of route){for(const obstacle of boxes)assert.equal(segmentHitsObstacle(from,to,expandedObstacle(obstacle,clear)),false);from=to}
  assert.deepEqual(route.at(-1),goal);return route;
}
test('straight paths stay direct and blocked paths go around the box',()=>{
  assert.equal(checkRoute({x:-3,z:3},{x:3,z:3},[box]).length,1);
  assert.ok(checkRoute({x:-3,z:0},{x:3,z:0},[box]).length>1);
});
test('routes around multiple boxes and handles targets inside a box',()=>{
  const boxes=[box,{minX:2,maxX:4,minZ:-2,maxZ:2}];
  checkRoute({x:-4,z:0},{x:6,z:0},boxes);
  const route=findObstaclePath({x:-4,z:0},{x:0,z:0},[box],clear);
  assert.ok(route.length);assert.equal(pointInsideObstacle(route.at(-1),expandedObstacle(box,clear)),false);
});
test('a soldier inside an obstacle receives an escape point',()=>{
  const route=findObstaclePath({x:0,z:0},{x:4,z:0},[box],clear);
  assert.equal(route.length,1);assert.equal(pointInsideObstacle(route[0],expandedObstacle(box,clear)),false);
});

test("only permanent gem opening blocks destination; rotated square reserves its footprint",()=>{
 const shaft=gemShaftNavigation({x:3,z:4},1,Math.SQRT1_2,Math.SQRT1_2);
 assert.equal(gemShaftBlocks({x:3,z:4},[shaft]),true);
 assert.equal(gemShaftBlocks({x:4.4,z:4},[shaft]),true);
 assert.equal(gemShaftBlocks({x:4.6,z:4},[shaft]),false);
 assert.equal(gemShaftNavigation({x:0,z:0},0),null);
});
test("swept soldier footprint cannot tunnel across a gem hole even with a fast movement or knockback",()=>{
 const shaft=gemShaftNavigation({x:0,z:0},1);
 const half={x:.3,z:.2};
 const stop=stopAtGemShaft({x:-5,z:0},{x:5,z:0},shaft,half);
 assert.ok(stop.x<-1.3);assert.equal(stop.z,0);
 assert.equal(stopAtGemShaft({x:-5,z:2},{x:5,z:2},shaft,half),null);
 const escape=stopAtGemShaft({x:0,z:0},{x:.1,z:.1},shaft,half);
 assert.ok(Math.abs(escape.x)>1.3||Math.abs(escape.z)>1.2);
});
test("the shared soldier simulator routes around and clamps an actual permanent shaft in solo",async()=>{
 const {soldierLogic}=await import("../soldier-logic.js");
 const {Vector3}=await import("../vendor/three.module.js");
 const shaft=gemShaftNavigation({x:0,z:0},1);
 const unit={visible:true,position:new Vector3(-4,0,0),userData:{alive:true,collisionHalf:{x:.3,z:.2},velocity:new Vector3(10,0,0)}};
 const sim=soldierLogic({followers:[unit],enemyUnits:[],placedModels:[{userData:{gemShaftObstacle:shaft}}]});
 assert.deepEqual(sim.placedObstacleBounds(),[box]);
 sim.beginShaftStep();unit.position.x=4;sim.collide(new Map());
 assert.ok(unit.position.x<-1.3);assert.equal(unit.userData.velocity.length(),0);
});

import {soldierLogic} from "../soldier-logic.js";

import {Vector3} from "../vendor/three.module.js";
function walk(kind,side,n,dt){
 const shaft={userData:{gemShaftObstacle:gemShaftNavigation({x:0,z:0},1.4)}};
 const box={position:{x:kind==="pair"?2.85:0,z:0},userData:{obstacle:{halfX:1,halfZ:1}}};
 const units=Array.from({length:n},(_,i)=>({id:i,visible:true,position:new Vector3(side*((kind==="box"?1.3:1.73)+.64*Math.floor(i/3)+(kind==="pair"&&side>0?2.45:0)),0,(i%3-1)*.45),rotation:{y:0},userData:{faction:side<0?"player":"enemy",orderPending:true,alive:true,collisionHalf:{x:.3,z:.2},velocity:new Vector3()}}));
 const ctx={followers:side<0?units:[],enemyUnits:side>0?units:[],GROUND_Y:0,placedModels:kind==="pair"?[shaft,box]:kind==="box"?[box]:[shaft],soldierSettings:{chSeekSpeed:1,enSeekSpeed:1},totalTime:0};
 const sim=soldierLogic(ctx);
 for(;ctx.totalTime<10;ctx.totalTime+=dt){
 sim.beginShaftStep();
 for(const [i,u] of units.entries())sim.moveSoldier(u,units,new Vector3(-side*(6+Math.floor(i/3)),0,(i%3-1)*.75),2.65,dt);
 sim.collide(new Map());
 for(const u of units){
   const {x,z}=u.position;
   if(kind!=="box")assert.ok(Math.abs(x)>=1.7||Math.abs(z)>=1.6,"entered shaft");
   if(kind!=="shaft")assert.ok(Math.abs(x-box.position.x)>=1.29999||Math.abs(z)>=1.19999,"entered box");
 }
 }
 return units.filter(u=>-side*u.position.x<5).length;
}
for(const kind of ["shaft","box","pair"])test("crowded soldiers reroute at contact around "+kind,()=>{
  for(const side of [-1,1])for(const count of [1,9]){
    assert.equal(walk(kind,side,count,1/60),0);
  }
});
