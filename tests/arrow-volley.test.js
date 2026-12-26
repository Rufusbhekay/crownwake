import test from "node:test";
import assert from "node:assert/strict";
import {planVolley} from "../arrow-volley.js";
import {arrowDefaults,timeArrow} from "../arrow-projectile.js";
import {campaignMatch} from "../campaign-match.js";
const pos=x=>({x,y:.7,z:0}),aim={x:0,y:.45,z:0};
const plan=(xs,spread=0)=>planVolley(xs.map(pos),[aim],{...arrowDefaults,arrowSpread:spread},()=>.5);
test("reassign close soldiers evenly without losing arrows or overlapping releases",()=>{
 const shots=plan([0,3.59,3.6,-6,1]);
 assert.deepEqual(shots.map(a=>a.index),[2,3,2,3,2]);
 for(let i=2;i<shots.length;i++)assert.ok(shots[i].shot.delay>shots[i-2].shot.delay);
 assert.ok(shots.every(a=>a.shot.damage===arrowDefaults.arrowDamage));
 assert.deepEqual(plan([-1,3]),[]);
 assert.equal(plan([-3.6],3)[0].shot.to.x,0);
});
test("short flights ease into the original arc and timing at seven tiles",()=>{
 const [near,mid,far]=plan([3.6,9,13]).map(a=>a.shot);
 assert.ok(near.arc<mid.arc&&mid.arc<far.arc);
 assert.ok(near.duration<mid.duration&&mid.duration<far.duration);
 const original=timeArrow({from:pos(13),to:aim,arc:arrowDefaults.arrowArc},arrowDefaults.arrowSpeed);
 assert.equal(far.arc,original.arc);
 assert.equal(far.duration,original.duration);
});
test("network ground command preserves ammunition when blocked and reassigns a mixed volley",()=>{
 const g=campaignMatch([1,2],123,{chSoldierCount:2,arrowSpread:0});
 const u=g.units[0],ammo=u.volleys;
 const moves=[[1,0,-120,0,2],[2,0,-155,0,2]];
 g.advance(1,moves);
 assert.equal(u.volleys,ammo);
 assert.equal(g.arrows.length,0);
 g.advance(2,moves);
 assert.equal(u.volleys,ammo-1);
 assert.equal(g.arrows.length,2);
 assert.deepEqual(g.arrows[0].from,g.arrows[1].from);
});
