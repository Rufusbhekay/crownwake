import test from "node:test";
import assert from "node:assert/strict";
import {arrowCounter,planVolley,createVolleyQueue,createPerfectVolley} from "../arrow-volley.js";
import {arrowDefaults,timeArrow} from "../arrow-projectile.js";
import {campaignMatch} from "../campaign-match.js";
const pos=x=>({x,y:.7,z:0}),aim={x:0,y:.45,z:0};
const plan=(xs,spread=0)=>planVolley(xs.map(pos),[aim],{...arrowDefaults,arrowSpread:spread},()=>.5);
test("reassign close soldiers evenly without losing arrows or overlapping releases",()=>{
 const shots=plan([0,5.4,5.41,-6,1]);
 assert.deepEqual(shots.map(a=>a.index),[2,3,2,3,2]);
 for(let i=2;i<shots.length;i++)assert.ok(shots[i].shot.delay>shots[i-2].shot.delay);
 assert.ok(shots.every(a=>a.shot.damage===arrowDefaults.arrowDamage));
 assert.deepEqual(plan([-1,3]),[]);
 assert.equal(plan([-5.41],3)[0].shot.to.x,0);
});
test("short flights ease into the original arc and timing at seven tiles",()=>{
 const [near,mid,far]=plan([5.41,9,13]).map(a=>a.shot);
 assert.ok(near.arc<mid.arc&&mid.arc<far.arc);
 assert.ok(near.duration<mid.duration&&mid.duration<far.duration);
 const original=timeArrow({from:pos(13),to:aim,arc:arrowDefaults.arrowArc},arrowDefaults.arrowSpeed);
 assert.equal(far.arc,original.arc);
 assert.equal(far.duration,original.duration);
});
test("network ground command preserves ammunition when blocked and reassigns a mixed volley",()=>{
 const g=campaignMatch([1,2],123,{chSoldierCount:2,arrowSpread:0});
 const u=g.units[0],ammo=u.volleys;
 const moves=[[1,0,-120,0,2],[2,0,-170,0,2]];
 g.advance(1,moves);
 assert.equal(u.volleys,ammo);
 assert.equal(g.arrows.length,0);
 g.advance(2,moves);
 assert.equal(u.volleys,ammo-2);
 assert.equal(g.arrows.length,2);
 assert.deepEqual(g.arrows[0].from,g.arrows[1].from);
});

test("scattered shooters use the selected tile and configured ring in every direction",()=>{
 const target={x:11,y:.45,z:-7};
 for(const diameter of [2,4,6,8,10,12]){
   const r=diameter/2;
   const origins=[[0,0],[r,0],[0,-r],[.6*r,.6*r],[-r-.01,0],[.8*r,.8*r]]
     .map(([x,z])=>({x:x+target.x,y:.7,z:z+target.z}));
   const shots=planVolley(origins,[target],{...arrowDefaults,arrowNoFireSize:diameter,arrowSpread:3},()=>.25,1);
   assert.deepEqual(shots.map(s=>s.index),[4,5,4,5,4,5]);
   for(const {shot:{from,to}} of shots)assert.ok(Math.hypot(from.x-to.x,from.z-to.z)>r);
 }
});

test("separate CH and EN wave counts, delays and damage stop when no shooter remains",()=>{
  const q=createVolleyQueue(),hits=[];
  const cfg={arrowWaves:2,arrowWaveDelay:.5,arrowDamage:100,enArrowWaves:4,enArrowWaveDelay:1,enArrowDamage:150};
  let alive=true;
  for(const bot of [false,true])assert.ok(q.fire(cfg,bot,damage=>alive&&hits.push(damage)));
  q.advance(.5);assert.deepEqual(hits,[100,150,100]);
  q.advance(.5);assert.deepEqual(hits,[100,150,100,150]);
  alive=false;q.advance(1);alive=true;q.advance(1);
  assert.equal(hits.length,4);
});

test("speed 23 gives close fast starts more flight time without delaying release",()=>{
  const fire=(tiles,opts={})=>planVolley([pos(tiles*1.8)],[aim],{
    ...arrowDefaults,arrowSpeed:23,arrowCurve:2,arrowStrength:80,arrowSpread:0,...opts
  },()=>.5)[0].shot;
  const close=fire(3.01),linear=fire(3.01,{arrowCurve:0});
  assert.ok(close.duration>.45&&close.duration<.48);
  assert.ok(close.duration>linear.duration);
  assert.equal(close.delay,linear.delay);
  assert.equal(close.arrowStrength,80);
  assert.equal(close.arrowCurve,2);
  assert.deepEqual(close.to,aim);
  let last=0;
  for(let i=301;i<=800;i++){
    const shot=fire(i/100);
    assert.ok(shot.duration>=last&&(!last||shot.duration-last<.01));
    last=shot.duration;
  }
  for(const [tiles,speed] of [[3.01,4],[7,23],[10,23],[8,50]]){
    const shot=fire(tiles,{arrowSpeed:speed});
    assert.equal(shot.duration,timeArrow({from:shot.from,to:aim,arc:shot.baseArc},speed).duration);
  }
});

test("EN warns for 500 ms and CH confirms for 200 ms before stagger, including repeat shooters",()=>{
  const fire=enemy=>planVolley([pos(12),pos(1),pos(2)],[aim],arrowDefaults,()=>.5,1.8,enemy);
  const ch=fire(false),en=fire(true);
  assert.equal(en.length,3);
  for(const [i,{shot}] of en.entries()){
    const player=ch[i].shot;
    assert.ok(Math.abs(shot.delay-player.delay-(.5-.2))<1e-9);
    assert.deepEqual(shot.to,player.to);
    assert.equal(shot.duration,player.duration);
  }
});

test("HUD holds one second, counts down red and counts refills up green",()=>{
  const show=arrowCounter();
  assert.equal(show(120,0,1.5),120);
  assert.equal(show(100,1,1.5),120);assert.equal(show.direction,-1);
  assert.equal(show(100,2,1.5),120);
  assert.equal(show(100,2.375,1.5),119);
  assert.equal(show(100,2.75,1.5),115);
  assert.equal(show(100,3.125,1.5),109);
  assert.equal(show(100,3.5,1.5),100);assert.equal(show.direction,0);
  assert.equal(show(95,3.75,0),95);
  assert.equal(show(80,4,1.5),95);
  assert.equal(show(120,4.1,1.5),80);assert.equal(show.direction,1);
  const middle=show(120,4.6,1.5);assert.ok(middle>80&&middle<120);
  assert.equal(show(120,5.5,1.5),120);assert.equal(show.direction,0);
});

test("overlapping waves keep their own delays and settle at zero",()=>{
  const show=arrowCounter();
  assert.equal(show(40,0,2),40);
  assert.equal(show(20,1,2),40);
  assert.equal(show(0,2,2),40);
  assert.equal(show(0,3,2),35);
  assert.equal(show(0,4,2),15);
  assert.equal(show(0,5,2),0);
  assert.equal(show(20,6,2),0);assert.equal(show.direction,1);
  assert.equal(show(0,7,2),20);assert.equal(show.direction,-1);
  assert.equal(show(0,7.1,0),0);
});

test("a perfect volley refunds only its actual spent arrows once",()=>{
  const [a,b,c,d]=Array.from({length:4},()=>({}));
  const wave=createPerfectVolley(7,[[a,b],[c,d]]);
  assert.equal(wave.recordKill(a,false),0);
  assert.equal(wave.recordKill(a,false),0);
  assert.equal(wave.recordKill(b,true),7);
  assert.equal(wave.recordKill(c,false),0);
  assert.equal(wave.recordKill(d,true),0);
  const incomplete=createPerfectVolley(6,[[a,b]]);
  assert.equal(incomplete.recordKill(a,true),0,"other damage killed the missing member");
  const reinforced=createPerfectVolley(6,[[a]]);
  assert.equal(reinforced.recordKill(a,false),0,"a newly recruited member still lives");
  assert.equal(reinforced.recordKill(b,true),0);
});
test("perfect reward and ordinary pickups both count up but retain distinct reward state",()=>{
  const show=arrowCounter();
  assert.equal(show(120,0,1.5,0),120);
  assert.equal(show(110,1,1.5,0),120);
  assert.equal(show(120,1.5,1.5,10),110);
  assert.equal(show.refunding,true);
  const middle=show(120,1.9,1.5,10);
  assert.ok(middle>110&&middle<120);
  assert.equal(show(120,3,1.5,10),120);
  assert.equal(show.refunding,false);
  assert.equal(show(150,4,1.5,10),120);
  assert.equal(show.refunding,false);assert.equal(show.direction,1);
  assert.equal(show(150,5.4,1.5,10),150);assert.equal(show.direction,0);
});
test("a full horde arrow defeat refunds the actual multiplayer volley on every client",()=>{
  const cfg={chSoldierCount:2,chHealth:12,chDamage:1,chRoam:1,arrowDamage:30,arrowSpread:0,arrowStagger:0,arrowWaves:1,startingArrows:9};
  const run=(miss=false)=>{
    const g=campaignMatch([1,1],123,cfg);
    const [shooter,target]=g.units;
    target.members[0].x=100;target.members[0].z=-30;
    target.members[1].x=140;target.members[1].z=30;
    const order=[[1,0,120,0,1,1]];
    g.advance(1,order);
    assert.equal(shooter.volleys,7);
    assert.equal(g.arrows.length,2);
    g.arrows.forEach((a,i)=>{
      const s=target.members[i];
      a.to.x=miss&&i===1?40:s.x/10;a.to.z=s.z/10;
      a.delay=0;a.duration=.01;
    });
    g.advance(2,order);
    return {left:shooter.volleys,refund:shooter.perfectRefundTotal??0,remaining:target.members.length};
  };
  assert.deepEqual(run(),{left:9,refund:2,remaining:0});
  assert.deepEqual(run(),run());
  assert.deepEqual(run(true),{left:7,refund:0,remaining:1});
});
