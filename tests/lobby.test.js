import test from "node:test";
import assert from "node:assert/strict";
import {createQueue} from "../tools/lobby.mjs";
import {createArena} from "../match-sim.js";

function lobby(){
  let now=10000;
  const run=createQueue(()=>now);
  return {advance:ms=>now+=ms,request:(n,opts={})=>run({mode:"gem",action:"queue",token:String(n).padStart(32,"0"),hero:n,...opts})};
}

test("queues isolate modes, support cancel, and remove idle searches",()=>{
  const {advance,request}=lobby();
  request(1);request(3,{mode:"showdown"});
  assert.deepEqual(request(2).players,[1,2]);
  request(1,{action:"leave"});
  assert.deepEqual(request(2).players,[2]);
  advance(6000);
  assert.deepEqual(request(4).players,[4]);
  assert.equal(request(41),null);
});
for(const [mode,cap] of [["gem",6],["showdown",10]]){
  test(mode+" starts at capacity, shares commands and fills vacancies",()=>{
    const {request,advance}=lobby();
    for(let i=1;i<=cap;i++)assert.equal(request(i,{mode}).ready,i===cap);
    assert.equal(request(cap+1,{mode}).ready,false);
    const a=request(1,{mode,action:"sync",move:[10,25]});
    advance(400);
    const b=request(2,{mode,action:"sync"});
    assert.deepEqual(b.moves,[[1,0,10,25]]);
    assert.deepEqual(b.players,a.players);
    const first=createArena(mode,a.players),second=createArena(mode,b.players);
    first.advance(2,a.moves);first.advance(b.tick,a.moves);
    second.advance(b.tick,b.moves);
    assert.deepEqual(first.units,second.units);
    request(1,{mode,action:"leave"});
    assert.deepEqual(request(2,{mode,action:"sync",offset:1}).moves,[[5,0]]);
  });
  test(mode+" starts by 30 seconds with bots and finishes",()=>{
    const {request,advance}=lobby();
    for(let t=0;t<29;t++){assert.equal(request(1,{mode}).ready,false);advance(1000)}
    const result=request(1,{mode});
    assert.ok(result.ready);
    const game=createArena(mode,result.players);
    assert.equal(game.units.filter(u=>u.bot).length,cap-1);
    game.advance(game.limit,[]);
    assert.notEqual(game.winner,null);
  });
}
test("Gem Grab needs fifteen continuous seconds at ten gems",()=>{
  const game=createArena("gem",[1,2,3,4,5,6]);
  game.units[0].gems=10;
  game.advance(149,[]);assert.equal(game.winner,null);
  game.advance(150,[]);assert.equal(game.winner,0);
});

for(const cap of [2,4,7,10]){
  test("Campaign match respects "+cap+" total hordes",()=>{
    let now=10000;
    const queue=createQueue(()=>now,()=>cap);
    const ask=i=>queue({mode:"campaign",action:"queue",token:i.toString(16).padStart(32,"0"),hero:1});
    let reply=ask(1);
    for(let t=0;t<100&&!reply.ready;t++){now+=250;reply=ask(1)}
    assert.equal(reply.ready,true);
    assert.equal(reply.cap,cap);
    assert.equal(reply.players.length+reply.ai,cap);
    assert.ok(now<=35000);
  });
  test("Campaign starts when "+cap+" human players join",()=>{
    const queue=createQueue(()=>10000,()=>cap);
    let reply;
    for(let i=1;i<=cap;i++)reply=queue({mode:"campaign",action:"queue",token:i.toString(16).padStart(32,"0"),hero:1});
    assert.equal(reply.ready,true);
    assert.equal(reply.players.length,cap);
    assert.equal(reply.ai,0);
  });
}

test("the first player sets the room capacity and later players join that room",()=>{
  let now=10000;
  const q=createQueue(()=>now,()=>10);
  const ask=(i,capacity)=>q({mode:"campaign",action:"queue",token:i.toString(16).padStart(32,"0"),hero:1,capacity});
  const a=ask(1,4),b=ask(2,8);
  assert.equal(a.cap,4);assert.equal(b.cap,4);
  assert.deepEqual(b.players,[1,1]);
  let end=b;
  for(let i=0;i<100&&!end.ready;i++){now+=250;ask(1,4);end=ask(2,8)}
  assert.equal(end.cap,4);assert.equal(end.players.length+end.ai,4);
});
