import test from "node:test";
import assert from "node:assert/strict";
import {arrowPoint} from "../arrow-projectile.js";

for(const arc of [0,5,15])test("arrow accelerates along the path with arc height "+arc,()=>{
  const shot={from:{x:0,y:.7,z:0},to:{x:6,y:.45,z:8},arc,delay:.25,duration:2};
  assert.equal(arrowPoint(shot,0).visible,false);
  let last=arrowPoint(shot,.25),previous=0;
  for(let interval=0;interval<10;interval++){
    let distance=0;
    for(let i=1;i<=20;i++){
      const p=arrowPoint(shot,.25+(interval*20+i)/100);
      distance+=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);
      last=p;
    }
    assert.ok(distance>previous);
    previous=distance;
  }
  assert.equal(last.done,true);
  assert.deepEqual([last.x,last.y,last.z],[6,.45,8]);
  assert.deepEqual(arrowPoint(shot,Infinity),last);
});

test("flight curves vary speed without moving the impact point or time",()=>{
  const shot={from:{x:0,y:1,z:0},to:{x:10,y:1,z:0},delay:0,duration:1,arc:0};
  for(const [arrowCurve,quarter] of [2.5,.625,4.375,1.5625].entries()){
    const a={...shot,arrowCurve,arrowStrength:100};
    assert.equal(arrowPoint(a,.25).x,quarter);
    assert.equal(arrowPoint({...a,arrowStrength:0},.25).x,2.5);
    assert.equal(arrowPoint(a,.99).done,false);
    assert.equal(arrowPoint(a,1).done,true);
    assert.equal(arrowPoint(a,1).x,10);
  }
});

import {timeArrow} from "../arrow-projectile.js";
test("flight duration follows arc length with a 600ms minimum",()=>{
  const fire=(x,arc,speed)=>timeArrow({from:{x:0,y:0,z:0},to:{x,y:0,z:0},arc,delay:0},speed);
  assert.equal(fire(1,0,18).duration,.6);
  assert.equal(fire(36,0,18).duration,2);
  assert.equal(fire(0,5,10).duration,1);
  for(const x of [3,12,36]){
    const shot=fire(x,5,10);
    let p=shot.from,length=0;
    for(let i=1;i<=500;i++){
      const q=arrowPoint(shot,shot.duration*i/500);
      length+=Math.hypot(q.x-p.x,q.y-p.y);
      p=q;
    }
    assert.ok(Math.abs(length/shot.duration-10)<.01);
  }
});

import {impactWobble,arrowDefaults} from "../arrow-projectile.js";
test("impact oscillates, damps and stops at the configured duration",()=>{
  const angle=t=>impactWobble(t,0,arrowDefaults);
  assert.equal(angle(0),0);
  assert.ok(angle(1/48)>0 && angle(3/48)<0);
  assert.ok(angle(5/48)<angle(1/48));
  assert.equal(angle(.45),0);
  assert.equal(impactWobble(.02,0,{...arrowDefaults,arrowWobbleDuration:0}),0);
  assert.equal(impactWobble(.02,0,{...arrowDefaults,arrowWobbleAngle:0}),0);
});

test("no-fire circle follows the horde and leaves former corners playable",async()=>{
  const {blockedArrowTile}=await import("../arrow-projectile.js");
  for(const size of [2,4,undefined,8,10,12])for(const origin of [{x:0,z:0},{x:-4.8,z:3.2}]){
    const radius=(size??6)*1.8/2;
    const at=(x,z)=>blockedArrowTile({x:origin.x+x*radius,z:origin.z+z*radius},origin,1.8,size);
    assert.ok(at(0,0));
    for(const sign of [-1,1]){
      assert.ok(at(.7*sign,.7));
      assert.ok(!at(.8*sign,.8));
      assert.ok(at(0,.999*sign));
      assert.ok(!at(1.001*sign,0));
    }
  }
  assert.ok(blockedArrowTile({x:3,z:4},{x:0,z:0},1,10));
});

test("long shots gain height in every direction while retaining the editor arc at close range",()=>{
  for(const [x,z,height] of [[5,0,5],[6,8,5],[-20,0,7.5],[0,-30,10]]){
    const shot=timeArrow({from:{x:0,y:1,z:0},to:{x,y:1,z},arc:5,delay:0,arrowCurve:0},12);
    assert.equal(shot.arc,height);
    assert.ok(Math.abs(arrowPoint(shot,shot.duration/2).y-1-height)<1e-6);
    assert.equal(timeArrow(shot,15).arc,height);
    const end=arrowPoint(shot,Infinity);
    assert.deepEqual([end.x,end.y,end.z],[x,1,z]);
  }
});

import {recordEnemyVolley,planEnemyVolley} from "../arrow-projectile.js";
test("EN holds fire inside the grid and outside detection, prefers groups and respects cooldown",()=>{
  const state={volleys:5},origin={x:0,z:0};
  const plan=(t,xs)=>planEnemyVolley(state,t,origin,xs.map(x=>({x,z:.8})),12,1.8,6);
  for(const t of [0,2,4])assert.equal(plan(t,[3,5,14]),null);
  const group=[6,9.8,9.9];
  const shot=plan(5,group);
  assert.ok(shot.x>9);
  recordEnemyVolley(state,shot,5);
  assert.equal(plan(6,group),null);
  assert.equal(plan(12,group),null);
  state.volleys=0;
  assert.equal(plan(20,group),null);
});
import {setArrowBuried} from "../arrow-view.js";
test("ground impacts conceal the entire head and replay restores it in flight",()=>{
  const head={visible:true};
  const arrow={getObjectByName:name=>name==="Arrow_Head_Pivot"?head:null};
  setArrowBuried(arrow,true);
  assert.equal(head.visible,false);
  setArrowBuried(arrow,false);
  assert.equal(head.visible,true);
});

test("EN fires immediately once per opposing horde at safe range",()=>{
  const state={volleys:3};
  const aim=(t,group,x=9)=>planEnemyVolley(state,t,{x:0,z:0},[{group,x,z:0}],12,1.8);
  assert.equal(aim(0,1,4),null);
  const first=aim(.2,1);
  assert.ok(first);
  recordEnemyVolley(state,first,.2);
  assert.equal(aim(1,2),null);
  assert.equal(aim(9,1),null);
  assert.ok(aim(9,2));
});

test("extra bow range only applies to distant EN rivals, with melee taking priority",()=>{
  const aim=(enemyHorde,xs,bonus)=>planEnemyVolley({volleys:1},0,{x:0,z:0},xs.map(x=>({x,z:.5,group:1,enemyHorde})),12,1,6,bonus);
  assert.ok(aim(true,[13.5]));
  assert.equal(aim(false,[13.5]),null);
  assert.equal(aim(true,[13.5],0),null);
  assert.equal(aim(true,[14]),null);
  assert.equal(aim(true,[2,13.5]),null);
});
