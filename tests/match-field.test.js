import test from "node:test";
import assert from "node:assert/strict";
import {createArena} from "../match-sim.js";

const arena=()=>createArena("gem",[1,1,1,1,1,1]);
test("three soldiers charge repeatedly and ground orders cancel looting",()=>{
  const game=arena(),u=game.units[0],box=game.items[0];
  const moves=[[1,0,box.x,box.z],[15,0,45,45]];
  game.advance(12,moves);
  assert.equal(u.members.filter(s=>s.job).length,3);
  assert.ok(box.hp<=134);
  game.advance(15,moves);
  assert.ok(u.members.every(s=>!s.job));
  const hp=box.hp;
  game.advance(55,moves);
  assert.equal(box.hp,hp);
  assert.ok(u.members.every(s=>s.z<70));
});
test("loot adds friendly soldiers with individual health",()=>{
  const game=createArena("gem",[1,2,3,4,5,6]);
  game.advance(55,[[1,0,0,84]]);
  assert.equal(game.items[0].alive,false);
  assert.ok(game.units[0].members.length>9);
  assert.ok(game.units[0].members.every(s=>s.hp===64));
});
function place(game,kind,p){
  const b=game.items.find(b=>b.kind===kind);
  b.x=p.x;b.z=p.z;
}
test("health, shields and speed stay with the collecting team",()=>{
  const g=arena(),[a,b]=g.units;
  for(const u of [a,b])for(const s of u.members)s.hp=15;
  for(const k of ["health","shield","speed"])place(g,k,a);
  g.advance(1,[]);
  assert.ok(a.members.every(s=>s.shield===64&&s.hp===64));
  assert.ok(b.members.every(s=>s.shield===0&&s.hp===15));
  assert.equal(a.energyUntil,251);assert.equal(b.energyUntil,0);
  place(g,"bomb",a);
  g.advance(2,[]);
  assert.ok(a.members.every(s=>s.shield===64));
  g.advance(37,[]);
  assert.ok(a.members.every(s=>s.shield===35&&s.hp===64));
  assert.ok(g.bursts.some(b=>b.kind==="bomb"));
});
test("protected soldiers keep attacking and drops credit only the collector",()=>{
  const g=arena(),[a,b]=g.units;
  place(g,"invincible",a);
  b.z=106;
  for(const s of b.members){s.z+=231;s.hp=1;s.carried=1}
  g.advance(45,[]);
  assert.equal(a.hp,a.max);
  assert.ok(a.earned>0);
  assert.equal(b.earned,0);
});
test("speed boosts movement and melee cadence",()=>{
  const g=arena(),[a,b]=g.units;
  a.energyUntil=40;
  g.advance(1,[[1,0,0,45],[1,1,0,-45]]);
  assert.ok(a.z<-b.z);
  for(const u of [a,b]){u.target=null;u.z=0;for(const s of u.members)s.z=0}
  g.advance(2,[[1,0,0,45],[1,1,0,-45]]);
  assert.ok(a.members[0].next<b.members[0].next);
});
for(const mode of ["gem","showdown"])test(mode+" replays identically across polling speeds",()=>{
  const a=createArena(mode,[1,2],233),b=createArena(mode,[1,2],233);
  const commands=[[1,0,0,84],[1,1,0,-84],[60,0,0,0],[62,1,0,0],[190,1]];
  a.advance(600,commands);
  for(let t=3;t<=600;t+=3)b.advance(t,commands.filter(c=>c[0]<=t));
  for(const key of ["units","items","drops","coins","winner","tick"])assert.deepEqual(a[key],b[key]);
});
