import {readFileSync} from "node:fs";
import {behaviourDefaults} from "../soldier-logic.js";
import test from "node:test";
import assert from "node:assert/strict";
import {createQueue} from "../tools/lobby.mjs";
import {campaignMatch} from "../campaign-match.js";

for(const left of [0,1])test("Campaign continues when player "+(left+1)+" leaves",()=>{
  let now=10000;
  const queue=createQueue(()=>now);
  const ask=(i,action,move)=>queue({mode:"campaign",token:String(i).repeat(32),action,hero:i+1,move});
  ask(0,"queue");
  ask(1,"queue");
  for(let i=0;i<25;i++){now+=1000;ask(0,"queue");ask(1,"queue")}
  const room=ask(1,"queue");
  assert.equal(room.ready,true);
  const a=campaignMatch(room.players,room.seed),b=campaignMatch(room.players,room.seed);
  ask(0,"sync",[-150,100]);
  ask(1,"sync",[150,-100]);
  now+=2000;
  const both=ask(1,"sync");
  a.advance(both.tick,both.moves);
  assert.equal(a.units.length,2);
  assert.ok(a.units.every(u=>!u.bot&&u.members.length));
  ask(left,"leave");
  const remaining=1-left;
  now+=500;
  ask(remaining,"sync",[0,150]);
  now+=6000;
  const end=ask(remaining,"sync");
  a.advance(end.tick,end.moves);
  b.advance(end.tick,end.moves);
  assert.deepEqual(a.units,b.units);
  assert.equal(a.units[left].members.length,0);
  assert.equal(a.units[remaining].z,150);
  assert.equal(a.units.filter(u=>u.bot).length,0);
});
test("a solo Campaign queue has no extra hordes",()=>{
  const g=campaignMatch([1],5,{squareCount:2});
  g.advance(400,[]);
  assert.equal(g.units.length,1);
  assert.equal(g.items.filter(b=>b.box).length,2);
  assert.equal(g.items.filter(b=>b.kind==="refill").length,3);
});


const published=JSON.parse(readFileSync(new URL("../levels/current-level.json",import.meta.url))).settings;

test("the exported Campaign profile drives multiplayer steering at six poses per relay tick",()=>{
  for(const key of Object.keys(behaviourDefaults))assert.ok(Number.isFinite(published[key]),key);
  const play=orderSpeed=>{
    const g=campaignMatch([1],123,{...published,chSoldierCount:1,orderSpeed});
    g.advance(15,[[1,0,200,0]]);
    return g.units[0].members[0];
  };
  const slow=play(.5),fast=play(3);
  assert.ok(fast.x>slow.x+10);
  assert.equal(fast.motion.length,28);
  assert.ok(fast.motion.every(Number.isFinite));
  assert.ok(fast.motion[24]>fast.motion[0]);
});

test("the same published battle replays across different poll rates and both sides attack",()=>{
  const a=campaignMatch([1,2],51,published),b=campaignMatch([1,2],51,published);
  const commands=[[1,0,120,0],[1,1,-120,0]];
  const hits=[new Set(),new Set()];
  let paired=false;
  for(let tick=1;tick<=150;tick++){
    a.advance(tick,commands);
    if(tick%10===0)b.advance(tick,commands);
    for(const u of a.units)for(const s of u.members){
      if(s.hurt===tick)hits[u.i].add(tick);
      if(s.locked)paired=true;
    }
  }
  assert.ok(paired);
  assert.ok(hits.every(side=>side.size>1));
  assert.deepEqual(a.units,b.units);
  assert.deepEqual(a.coins,b.coins);
  assert.deepEqual(a.items,b.items);
});

test("assigned Campaign looters land repeated hits and release a destroyed box",()=>{
  const g=campaignMatch([1],5,{squareCount:1,lootDelayMin:0,lootDelayMax:0});
  const box=g.items[0],moves=[[2,0,box.x,box.z]];
  const hits=new Set();
  for(let t=1;t<=200;t++){
    g.advance(t,moves);
    if(box.hit===t)hits.add(t);
    if(!box.alive)break;
  }
  assert.ok(hits.size>1);
  assert.equal(box.hp,0);
  assert.ok(g.units[0].members.every(s=>!s.job));
});

for(const seat of [0,1]){
  test("idle defenders hold formation when a rival approaches and retreats, seat "+seat,()=>{
    const g=campaignMatch(seat?[2,1]:[1,2],8,{...published,bombCount:0});
    const defenders=g.units[seat],dir=seat?-1:1;
    const moves=[[1,1-seat,-20*dir,0],[31,1-seat,260*dir,0]];
    let engaged=false;
    for(let tick=1;tick<=130;tick++){
      g.advance(tick,moves);
      for(const s of defenders.members){
        const distance=Math.hypot(s.x-defenders.home.x,s.z-defenders.home.z)/10;
        assert.ok(distance<=published.chRoam+1.5,"pursued a retreating player at "+distance);
        if(s.locked)engaged=true;
        if(tick>=95){
          assert.ok(!s.locked);
          assert.ok(distance<=published.chRoam+.1);
        }
      }
    }
    assert.ok(engaged,"defenders should engage a nearby horde");
  });
}

test("separate idle spawns cannot start a duel through two roaming edges",()=>{
  const g=campaignMatch([1,2],10,{...published,bombCount:0});
  for(let tick=1;tick<=160;tick++){
    g.advance(tick,[]);
    for(const u of g.units)assert.ok(u.members.every(s=>!s.locked&&s.strike==null));
  }
});

for(const seat of [0,1])test("Campaign pickup radii, timing and ownership for seat "+seat,()=>{
  const g=campaignMatch([1,2],31,{...published,healAmount:8,shieldAmount:12,
    bombFuseEnabled:false,energyDuration:3,invincibleDuration:4,healthDelayMin:6,healthDelayMax:6});
  const u=g.units[seat],other=g.units[1-seat];
  for(const s of u.members)s.hp-=10;
  for(const kind of ["health","shield","speed","invincible","bomb"]){
    const b=g.items.find(b=>b.kind===kind);
    Object.assign(b,{alive:true,x:u.x,z:u.z,collectAt:kind==="bomb"?.1:0});
  }
  g.advance(1,[]);
  assert.equal(u.energyUntil,30);
  assert.equal(u.invincibleUntil,40);
  assert.equal(other.energyUntil,0);
  assert.equal(other.invincibleUntil,0);
  assert.ok(other.members.every(s=>s.shield===0));
  assert.ok(u.members.every(s=>s.shield===12&&s.hp===s.maxHp-2&&s.shieldAt===1&&s.healthAt===1));
  for(const b of g.items.filter(b=>["shield","health","invincible"].includes(b.kind)))assert.equal(b.due,61);
  g.advance(2,[]);
  assert.ok(g.bursts.some(b=>b.kind==="bomb"));
  assert.ok(u.members.every(s=>s.shield===12&&s.hp===s.maxHp-2));
});

test("movement checks small pickups between relay messages",()=>{
  const g=campaignMatch([1],4,{chSoldierCount:1,chSeekSpeed:3,orderSpeed:6,energyCount:1,energyRadius:.25});
  const u=g.units[0],moves=[[1,0,200,0]];
  g.advance(12,moves);
  const b=g.items[0];
  Object.assign(b,{alive:true,x:u.members[0].x+9,z:u.members[0].z});
  g.advance(13,moves);
  assert.ok(u.energyUntil>13);
  assert.equal(b.alive,false);
});

test("coin launch uses Campaign bounce height, rate, magnet and pickup range",()=>{
  const drop=height=>{
    const g=campaignMatch([1,1],17,{chSoldierCount:1,coinDropMin:1,coinDropMax:1,
      coinDropSpacing:0,coinBounceHeight:height,coinBounceRate:1,coinBounceCount:0,
      coinMagnetRange:0,coinPickupRange:2});
    g.units[0].members[0].hp=0;
    g.advance(1,[]);
    return g;
  };
  const a=drop(.2),b=drop(2);
  assert.ok(a.coins[0].y>0&&a.coins[0].y<b.coins[0].y);
  a.advance(9,[]);
  assert.equal(a.coins[0].flight,null);
  Object.assign(a.coins[0],{x:a.units[1].members[0].x,z:a.units[1].members[0].z});
  a.advance(10,[]);
  assert.equal(a.units[1].earned,1);
});

test("multiplayer peers agree on coin magnet speed, pickup range and value",()=>{
  const cfg={chSoldierCount:1,coinDropMin:1,coinDropMax:1,coinDropSpacing:0,
    coinBounceHeight:.1,coinBounceRate:3,coinBounceCount:0,
    coinMagnetRange:5,coinPickupRange:.5,coinMagnetSpeed:2,coinLifetime:5,coinValue:4};
  const peers=[campaignMatch([1,1],99,cfg),campaignMatch([1,1],99,cfg)];
  for(const g of peers){g.units[0].members[0].hp=0;g.advance(1,[]);g.advance(10,[]);
    assert.equal(g.coins[0].flight,null);
    const s=g.units[1].members[0];Object.assign(g.coins[0],{x:s.x+20,z:s.z});}
  for(const g of peers)g.advance(11,[]);
  assert.deepEqual(peers[0].coins,peers[1].coins);
  assert.equal(peers[0].units[1].earned,0);
  assert.ok(peers[0].coins.length===1);
  for(const g of peers){const s=g.units[1].members[0];Object.assign(g.coins[0],{x:s.x+1,z:s.z});g.advance(12,[])}
  assert.deepEqual(peers.map(g=>g.units[1].earned),[4,4]);
  assert.deepEqual(peers.map(g=>g.coins.length),[0,0]);
});

test("Quick Match fills ten seats within 25 seconds and bots move",()=>{
  for(let humans=1;humans<=10;humans++){
    let time=10000;
    const queue=createQueue(()=>time);
    const join=i=>queue({mode:"campaign",action:"queue",hero:1,token:i.toString(16).padStart(32,"0")});
    let room;
    for(let i=0;i<humans;i++)room=join(i);
    if(humans===10)assert.ok(room.ready);
    while(!room.ready&&time<35000){
      if(time<15000)assert.equal(room.ai,0);
      time+=250;
      for(let i=0;i<humans;i++)room=join(i);
    }
    assert.ok(room.ready);
    assert.equal(room.ai,10-humans);
    if(humans===1){
      const g=campaignMatch(room.players,room.seed,{},room.ai);
      assert.equal(new Set(g.units.map(u=>[u.x,u.z].join())).size,10);
      g.advance(20,[]);
      assert.ok(g.units.slice(1).every(u=>u.bot&&Math.hypot(u.x-u.home.x,u.z-u.home.z)>1));
    }
  }
});

test("two players replay a randomized arrow volley with matching damage",()=>{
  const cfg={chSoldierCount:2,chHealth:100,chDamage:1,chRoam:1,idleSpeed:.1,arrowSpeed:30,arrowArc:4,arrowSpread:0,arrowStagger:.2,arrowDamage:20};
  const games=[campaignMatch([1,1],123,cfg),campaignMatch([1,1],123,cfg)];
  const command=[[1,0,120,0,1,1]];
  for(const g of games)g.advance(1,command);
  assert.equal(games[0].arrows.length,2);
  assert.deepEqual(games[0].arrows,games[1].arrows);
  for(const g of games)g.advance(20,command);
  assert.deepEqual(games[0].units,games[1].units);
  assert.equal(games[0].arrows.length,0);
  assert.ok(games[0].units[1].hp<200,"arrows damage the targeted horde");
});

test("missed arrows stay at the landing point, expire and cause no damage",()=>{
  const game=campaignMatch([1,1],123,{chSoldierCount:2,chHealth:100,arrowSpeed:30,arrowStagger:0});
  const command=[[1,0,120,0,1,1]];
  game.advance(1,command);
  for(const arrow of game.arrows)arrow.to.x=40;
  const landed=new Map();
  while(game.arrows.length&&game.tick<20){
    game.advance(game.tick+1,command);
    for(const a of game.embeddedArrows)if(!landed.has(a.id))landed.set(a.id,game.tick);
  }
  assert.equal(game.arrows.length,0);
  assert.equal(game.embeddedArrows.length,2);
  assert.ok(game.embeddedArrows.every(a=>a.to.x===40));
  assert.equal(game.units[1].hp,200);
  for(const [id,tick] of landed){
    game.advance(tick+149,command);
    assert.ok(game.embeddedArrows.some(a=>a.id===id));
    game.advance(tick+150,command);
    assert.ok(!game.embeddedArrows.some(a=>a.id===id));
  }
  assert.equal(game.embeddedArrows.length,0);
});

test("ground shots keep their aim and direct melee uses the requested opponent",()=>{
  const cfg={chSoldierCount:3,arrowSpread:0,arrowStagger:0};
  const game=campaignMatch([1,1],123,cfg);
  const moves=[[1,0,30,100,2,0],[30,0,0,0,3,1],[31,0,120,0,4,0]];
  game.advance(1,moves);
  assert.equal(game.arrows.length,3);
  assert.ok(game.arrows.every(a=>a.to.x===3&&a.to.z===10));
  game.advance(29,moves);
  assert.equal(game.embeddedArrows.length,3);
  game.advance(30,moves);
  assert.equal(game.units[0].target,game.units[1]);
  game.advance(31,moves);
  assert.deepEqual(game.units[0].target,{x:120,z:0});
});

test("partial final volley stops at the individual arrow limit",()=>{
  const game=campaignMatch([1,1],123,{startingArrows:29,chSoldierCount:3,arrowStagger:0});
  const orders=Array.from({length:11},()=>[1,0,0,100,2,0]);
  game.advance(1,orders);
  assert.equal(game.units[0].volleys,0);
  assert.equal(game.units[1].volleys,29);
  assert.equal(game.arrows.length,29);
});

test("arrow pickups stay for full hordes and refill only the collecting player",()=>{
  const g=campaignMatch([1,1],123,{refillCount:1,refillRadius:6});
  const item=g.items.find(b=>b.kind==="refill");
  const u=g.units[0];
  Object.assign(item,{alive:true,x:u.x,z:u.z});
  g.advance(1,[]);
  assert.equal(item.alive,true);
  u.volleys=2;g.units[1].volleys=1;
  g.advance(2,[]);
  assert.equal(u.volleys,62);
  assert.equal(g.units[1].volleys,1);
  assert.equal(item.alive,false);
  assert.ok(item.due>=152&&item.due<=302);
  item.alive=true;u.volleys=99;
  g.advance(3,[]);
  assert.equal(u.volleys,120);
});

test("multiplayer bots spend their own arrows and replay identically",()=>{
  const run=()=>{const game=campaignMatch([1],1,{detection:12},3);game.advance(500,[]);return game.units.map(u=>u.volleys)};
  const counts=run();
  assert.deepEqual(counts,run());
  assert.equal(counts[0],120);
  assert.ok(counts.slice(1).every(n=>n<=10));
  assert.ok(counts.slice(1).some(n=>n<10));
});

test("empty bots prefer health and cap oversized arrow refills at their starting supply",()=>{
  for(const injured of [true,false]){
    const g=campaignMatch([1],3,{detection:12,refillCount:1,enStartingArrows:5,arrowsPerPickup:8,healthCount:1},1),u=g.units[1];
    assert.equal(u.volleys,5);
    u.volleys=0;
    for(const b of g.items)Object.assign(b,{alive:b.kind==="refill"||injured,x:u.x+(b.kind==="health"?-95:95),z:u.z});
    if(injured){
      u.members.forEach(s=>s.hp-=12);
      u.hp-=12*u.members.length;
    }
    g.advance(1,[]);
    assert.equal(u.target?.kind,injured?"health":"refill");
    g.advance(15,[]);
    assert.equal(u.volleys,injured?0:5);
  }
});

test("four waves spend eight arrows and keep the original target on both clients",()=>{
  const cfg={chSoldierCount:2,arrowWaves:4,arrowWaveDelay:1,arrowDamage:150,arrowSpread:0,arrowStagger:0,arrowSpeed:4};
  const games=[campaignMatch([1,1],123,cfg),campaignMatch([1,1],123,cfg)];
  const orders=[[1,0,-220,270,2],[3,0,-90,20,4]];
  for(const game of games){
    const ammo=game.units[0].volleys;
    game.advance(10,orders);
    assert.equal(game.arrows.length,2);
    game.advance(32,orders);
    assert.deepEqual(game.arrows.map(a=>a.born),[1,1,11,11,21,21,31,31]);
    assert.ok(game.arrows.every(a=>a.damage===150&&a.to.x===-22&&a.to.z===27));
    assert.equal(game.units[0].volleys,ammo-8);
  }
  assert.deepEqual(games[0].arrows,games[1].arrows);
});

test("leaving a match cancels remaining waves without removing arrows already in flight",()=>{
  const game=campaignMatch([1,1],123,{chSoldierCount:2,arrowWaves:4,arrowWaveDelay:.5,arrowSpeed:4});
  game.advance(17,[[1,0,-220,270,2],[3,0,null,null]]);
  assert.equal(game.arrows.length,2);
  assert.ok(game.arrows.every(a=>a.born===1));
});

test("EN supply limits shots across waves independently of player arrows",()=>{
  for(const limit of [0,3,11]){
    const g=campaignMatch([1],123,{enStartingArrows:limit,startingArrows:75,chSoldierCount:9,
      detection:40,enArrowWaves:3,enArrowWaveDelay:.1,arrowSpeed:4,refillCount:0},1);
    g.advance(6,[]);
    assert.equal(g.units[0].volleys,75);
    assert.equal(g.units[1].volleys,0);
    assert.equal(g.arrows.length,limit);
  }
});
