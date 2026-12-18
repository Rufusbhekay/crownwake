import test from 'node:test';
import assert from 'node:assert/strict';
import {chargeImpact} from '../charge.js';
test('charge hits the first CH in its path and stops at obstacles',()=>{
 const start={x:0,z:0},end={x:10,z:0},a={},b={};
 const targets=[{x:7,z:0,actor:b},{x:3,z:0,actor:a}];
 assert.equal(chargeImpact(start,end,targets,[],.5).actor,a);
 const wall={minX:1,maxX:2,minZ:-1,maxZ:1};
 assert.equal(chargeImpact(start,end,targets,[wall],.5).blocked,true);
 assert.equal(chargeImpact(start,end,[{x:5,z:2,actor:a}],[],.5).actor,null);
});
