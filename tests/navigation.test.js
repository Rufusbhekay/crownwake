import test from 'node:test';
import assert from 'node:assert/strict';
import { expandedObstacle, findObstaclePath, pointInsideObstacle, segmentHitsObstacle } from '../navigation.js';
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
