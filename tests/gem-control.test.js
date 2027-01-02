import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {nearestLandedGem,createGemControl,createSoloGemControl,GEM_MODE,GEM_RULES,gemArenaLayout} from "../gem-control.js";
import {campaignMatch} from "../campaign-match.js";
import {createQueue} from "../tools/lobby.mjs";

function fixture(limit=3000,grates=[]){
 const units=[{i:0,x:-150,z:0,hp:10,members:[{hp:10,x:-150,z:0}]},{i:1,x:150,z:0,hp:10,members:[{hp:10,x:150,z:0}]}];
 const game={units,bounds:{minX:-45,maxX:45,minZ:-45,maxZ:45},tick:0,limit,drops:[],items:[]};
 const update=createGemControl(game,123,grates),advance=n=>{while(game.tick<n&&game.gemControl.winner===null){game.tick++;update()}};
 return {game,advance,units};
}
test("gems spawn from the centre within the radius and never in an opening grate",()=>{
 const {game,advance}=fixture(3000,[{x:0,z:0,hx:2,hz:2,c:1,s:0}]);
 advance(1720);assert.equal(game.drops.length,GEM_RULES.maxLoose);
 for(const g of game.drops){
   assert.ok(Math.hypot(g.x,g.z)<=GEM_RULES.spawnRadius*10);
   assert.ok(Math.abs(g.x)>24||Math.abs(g.z)>24);
   assert.equal(g.fromX,0);assert.equal(g.fromZ,0);
 }
 assert.equal(new Set(game.drops.map(g=>g.id)).size,game.drops.length);
});
test("a soldier picks up one gem; eliminated hordes return held gems to the arena",()=>{
 const {game,advance,units}=fixture();advance(50);
 const g=game.drops[0];Object.assign(units[0].members[0],{x:g.x,z:g.z});
 advance(58);assert.equal(units[0].gems,1);assert.equal(game.drops.length,0);
 units[0].gems=5;units[0].hp=0;units[0].members=[];
 advance(59);assert.equal(units[0].gems,0);assert.equal(game.drops.length,5);
});
test("a tied or overtaken leader must restart the fifteen-second countdown",()=>{
 const {game,advance,units}=fixture();units[0].gems=10;
 advance(100);assert.equal(game.gemControl.hold,100);assert.equal(game.gemControl.winner,null);
 units[1].gems=10;advance(101);assert.equal(game.gemControl.hold,0);
 units[1].gems=11;advance(250);assert.equal(game.gemControl.winner,null);
 advance(251);assert.equal(game.gemControl.winner,1);
});
test("at the match time limit the highest unique positive gem score wins, ties draw",()=>{
 for(const [scores,winner] of [[[3,2],0],[[3,3],-1],[[0,0],-1]]){
  const {game,advance,units}=fixture(30);units.forEach((u,i)=>u.gems=scores[i]);advance(30);assert.equal(game.gemControl.winner,winner);
 }
});
test("two campaign Gem Rush peers replay identical published map, gem state and collections",()=>{
 const published=JSON.parse(readFileSync(new URL("../levels/current-level.json",import.meta.url))).settings;
 const a=campaignMatch([1,2],321,published,1,[],[],GEM_MODE),b=campaignMatch([1,2],321,published,1,[],[],GEM_MODE);
 const commands=[[1,0,0,0],[1,1,10,10]];
 a.advance(65,commands);for(let t=5;t<=65;t+=5)b.advance(t,commands);
 assert.deepEqual(a.units,b.units);assert.deepEqual(a.gemControl,b.gemControl);assert.deepEqual(a.drops,b.drops);
 const normal=campaignMatch([1,2],321,published);normal.advance(20,[]);assert.equal(normal.gemControl,undefined);assert.equal(normal.drops.length,0);
});
test("Gem Rush and Campaign queues remain isolated, with normal campaign capacity and command timing",()=>{
 let now=10000;const q=createQueue(()=>now,()=>2);
 const ask=(n,mode,action="queue",move)=>q({mode,action,move,hero:1,token:String(n).repeat(32)});
 ask(1,GEM_MODE);assert.equal(ask(2,"campaign").players.length,1);
 assert.equal(ask(3,GEM_MODE).ready,true);
 assert.equal(ask(1,GEM_MODE,"sync",[100,100,4,0]).moves[0][0],3);
 now+=400;assert.equal(ask(3,GEM_MODE,"sync").moves.length,1);
 assert.equal(ask(2,"campaign").players.length,1);
});

test("Gem Rush inserts the true central hatch in a copy of a normal published map",()=>{
 const records=[{key:"builtin:coin-v3",x:5,z:2}],original=structuredClone(records);
 const a=gemArenaLayout(records,{grateSize:.65,grateBoxSize:8}),b=gemArenaLayout(records,{grateSize:.65,grateBoxSize:8});
 assert.deepEqual(records,original);assert.deepEqual(a,b);assert.equal(a.source.key,"builtin:drop-grate");
 assert.equal(a.source.adjustment.openings,0);assert.equal(a.grates.length,1);
 assert.equal(a.grates[0].x,0);assert.equal(a.grates[0].z,0);
 const reused=gemArenaLayout(a.placements,{grateSize:.65,grateBoxSize:8});
 assert.equal(reused.placements.length,a.placements.length);
});

test("Crossroads retains its complete central grid and dedicated square opening across Career and Gem Rush",async()=>{
 const {withCentralGemShaft}=await import("../gem-control.js");
 const {straightGrate,squareGrateDefaults}=await import("../square-grate.js");
 const {grateJoints}=await import("../grate-joints.js");
 const {levelGrateFootprints}=await import("../crossroads.js");
 const {dropCellCounts,readAdjustment}=await import("../blueprint-transforms.js");
 const {careerPropLayout}=await import("../career-preview.js");
 const THREE=await import("../vendor/three.module.js");
 const legacy=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
 const copy=withCentralGemShaft(legacy),settings={grateSize:1,grateDepth:1,...squareGrateDefaults,...copy.settings};
 const layout=gemArenaLayout(copy.models,settings);
 assert.equal(layout.placements.length,legacy.models.length);
 assert.deepEqual(layout.placements.map(m=>[m.x,m.z]),legacy.models.map(m=>[m.x,m.z]));
 assert.deepEqual(withCentralGemShaft(copy),copy,"migration must be idempotent");
 assert.equal(layout.source.adjustment.openings,0);
 const side=layout.placements.filter(m=>m.key==="builtin:drop-grate"&&!m.adjustment?.gemShaft);
 assert.equal(side.length,1);
 assert.equal(side[0].adjustment.openings,1);
 assert.ok(Math.hypot(side[0].x,side[0].z)>=12);
 const originalSide=legacy.models.find(m=>m.x===side[0].x&&m.z===side[0].z);
 assert.deepEqual(side[0].adjustment.cells,originalSide.adjustment.cells);
 const sideGeometry=straightGrate(settings,true);
 assert.equal(sideGeometry.updateGrate(settings,dropCellCounts(settings,side[0].adjustment),1,1202,[1,1,1],true).openingCount,1);
 assert.equal(sideGeometry.scene.dropLeaves.length,1);
 assert.equal(layout.placements.filter(m=>m.adjustment?.gemShaft).length,1);
 assert.equal(legacy.models.some(m=>m.adjustment?.gemShaft),false);
 assert.equal(readAdjustment(layout.source.adjustment).gemShaft,true);
 const original=legacy.models.find(m=>m.x===layout.source.x&&m.z===layout.source.z&&m.key===layout.source.key);
 assert.deepEqual(layout.source.adjustment.cells,original.adjustment.cells);
 const cells=dropCellCounts(settings,layout.source.adjustment),grate=straightGrate(settings,true);
 const size=grate.updateGrate(settings,cells,6,1202,[1,1,1],true,true);
 assert.ok(size.gemShaftHalf>0&&size.gemShaftHalf<=size.grateBoxSpan/2);
 assert.equal(size.openingCount,0,"legacy opening count cannot create doors around shaft");
 assert.equal(grate.scene.dropLeaves.length,0);
 assert.equal(size.maxOpenings,0);
 assert.equal(layout.grates.find(g=>g.gemShaftHalf).gemShaftHalf,size.gemShaftHalf);
 const assertVoid=()=>{
   grate.scene.updateMatrixWorld(true);
   for(const mesh of grate.scene.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite),"all vertices must be finite");
   for(const x of [-.8,-.4,0,.4,.8])for(const z of [-.8,-.4,0,.4,.8]){
     const ray=new THREE.Raycaster(new THREE.Vector3(x*size.gemShaftHalf,4,z*size.gemShaftHalf),new THREE.Vector3(0,-1,0));
     assert.equal(ray.intersectObjects(grate.scene.children,true).length,0,"shaft must contain no bars or trapdoor");
   }
 };
 assertVoid();
 const footprints=levelGrateFootprints(layout.placements,settings);
 const joints=grateJoints(footprints.map(g=>({...g,rotation:Math.atan2(g.s,g.c)})));
 const index=footprints.findIndex(g=>g.gemShaftHalf);
 assert.ok(index>=0);
 grate.updateGrate.setJoint(joints[index].sides.some(Boolean)?joints[index]:null);
 assertVoid();
 const prop=careerPropLayout(copy);assert.equal(prop.grates.filter(g=>g.shaftHalf>0).length,1);
 const {game,advance}=fixture(3000,layout.grates);advance(1720);
 assert.ok(game.drops.length>0,"a large centre grate must not suppress gem spawning");
 assert.ok(game.drops.every(g=>g.fromX===Math.round(layout.source.x*10)&&g.fromZ===Math.round(layout.source.z*10)));
 const peers=[0,1].map(()=>campaignMatch([1,2],321,settings,0,layout.grates,layout.placements,GEM_MODE));
 peers[0].advance(100,[]);
 for(let t=10;t<=100;t+=10)peers[1].advance(t,[]);
 assert.ok(peers[0].drops.length>0);
 assert.deepEqual(peers[0].drops,peers[1].drops);

});

test("first gem releases only after five seconds, then waits for the next full charge",()=>{
 const {game,advance}=fixture();
 advance(49);assert.equal(game.drops.length,0);
 advance(50);assert.equal(game.drops.length,1);assert.equal(game.gemControl.lastSpawn,50);
 advance(119);assert.equal(game.drops.length,1);
 advance(120);assert.equal(game.drops.length,2);assert.equal(game.gemControl.lastSpawn,120);
});

test("solo emitter automatically spawns a real shaft gem, collects after landing and respects configurable timing/cap",async()=>{
 const {gemDefaults,gemFlightTicks,gemBeamProgress}=await import("../gem-pickup.js");
 const settings={...gemDefaults,gemSpawnInitialDelay:1,gemBeamChargeTime:2,gemSpawnInterval:3,gemSpawnJitter:2,gemMaxLoose:1};
 const solo=createSoloGemControl(settings,()=>.5),origin={x:20,z:-30};
 const allowed=p=>Math.hypot(p.x-origin.x,p.z-origin.z)>25;
 assert.equal(gemBeamProgress(solo.state,0,settings),0);
 solo.update(2.9,settings,origin,allowed);assert.equal(solo.drops.length,0);
 solo.update(.1,settings,origin,allowed);assert.equal(solo.drops.length,1);
 const drop=solo.drops[0];
 assert.equal(drop.fromX,20);assert.equal(drop.fromZ,-30);assert.equal(drop.fromShaft,true);
 assert.ok(Math.hypot(drop.x-origin.x,drop.z-origin.z)<=settings.gemSpawnRadius*10);
 assert.equal(solo.state.nextSpawn,90);assert.equal(solo.state.lastSpawn,30);
 solo.update(.1,settings,origin,allowed,[drop]);assert.equal(solo.collected,0);
 solo.update(gemFlightTicks(settings)/10,settings,origin,allowed,[drop]);assert.equal(solo.collected,1);assert.equal(solo.drops.length,0);
 solo.update((90-solo.tick)/10,settings,origin,allowed);assert.equal(solo.drops.length,1);
 solo.update(10,settings,origin,allowed);assert.equal(solo.drops.length,1);
 const off=createSoloGemControl({...settings,gemMaxLoose:0},()=>.5);
 off.update(10,{...settings,gemMaxLoose:0},origin,allowed);assert.equal(off.drops.length,0);
});
test("multiplayer spawn timing settings are deterministic and used before the first charge",()=>{
 const settings={gemSpawnInitialDelay:1,gemBeamChargeTime:2,gemSpawnInterval:3,gemSpawnJitter:2,gemMaxLoose:2};
 const a=campaignMatch([1,2],321,settings,0,[],[],GEM_MODE),b=campaignMatch([1,2],321,settings,0,[],[],GEM_MODE);
 a.advance(29,[]);assert.equal(a.drops.length,0);
 a.advance(30,[]);assert.equal(a.drops.length,1);
 a.advance(175,[]);for(let t=5;t<=175;t+=5)b.advance(t,[]);
 assert.deepEqual(a.gemControl,b.gemControl);assert.deepEqual(a.drops,b.drops);assert.ok(a.drops.length<=2);
});

test("multiplayer rejects a destination inside the gem opening and routes moving soldiers around it",()=>{
 const grates=[{x:0,z:0,hx:5,hz:5,gemShaftHalf:1.1,c:1,s:0}];
 const cfg={chRoam:1.5,orderSpeed:5,chSoldierCount:3,roundSeconds:120};
 const rejected=campaignMatch([1],791,cfg,0,grates,[],GEM_MODE);
 const idle=campaignMatch([1],791,cfg,0,grates,[],GEM_MODE);
 rejected.advance(20,[[1,0,0,0,4]]);idle.advance(20,[]);
 assert.deepEqual(rejected.units,idle.units);
 const moving=campaignMatch([1],791,cfg,0,grates,[],GEM_MODE);
 const command=[[1,0,120,0,4]];
 let travelled=false;
 for(let tick=1;tick<=150;tick++){
   moving.advance(tick,command);
   for(const s of moving.units[0].members){
     const motion=s.motion;if(!motion)continue;
     for(let k=0;k<motion.length;k+=4)assert.ok(Math.abs(motion[k])>1.1||Math.abs(motion[k+1])>1.1,"soldier must stay out of the shaft");
     if(s.x>60)travelled=true;
   }
 }
 assert.ok(travelled,"the squad can traverse the map around the shaft");
});

test("gem HUD uses the same compact row as coins and no duplicate score",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const stats=html.match(/<div id="game-stats"[\s\S]*?<\/div>/)[0];
 assert.match(stats,/data-stat="coin"[\s\S]*?coin-count[\s\S]*?<span data-stat="gem" id="gem-stat" hidden>[\s\S]*?<strong id="gem-rush-count">/);
 assert.equal((html.match(/id="gem-rush-count"/g)||[]).length,1);
 const icons=readFileSync(new URL("../editor-icons.js",import.meta.url),"utf8");
 assert.match(icons,/gem:'<path/);
});

test("EN detects landed gems at the radius boundary and skips unavailable drops",()=>{
 const settings={gemFlightTime:.5},center={x:10,z:10};
 const edge={alive:true,born:0,x:40,z:50},near={...edge,x:11,z:11};
 const drops=[edge,{...near,alive:false},{...near,born:1}];
 assert.equal(nearestLandedGem(drops,5,settings,center,49),null);
 assert.equal(nearestLandedGem(drops,5,settings,center,50),edge);
 drops.push(near);
 assert.equal(nearestLandedGem(drops,5,settings,center,50),near);
 assert.equal(nearestLandedGem(drops,5,settings,center,50,g=>g!==near),edge);
});

test("solo gems go once to the nearest soldier and EN scores stay off the CH HUD",()=>{
 const cfg={gemMaxLoose:0,gemFlightTime:.5,gemPickupRadius:1},solo=createSoloGemControl(cfg);
 const a={},b={},gem={x:0,z:0,born:0,alive:true};
 solo.drops.push(gem);
 const advance=dt=>solo.update(dt,cfg,gem,()=>true,[{x:8,z:0},{x:6,z:0,horde:a},{x:2,z:0,horde:b}]);
 advance(.4);assert.equal(gem.alive,true);
 advance(.1);advance(.1);
 assert.equal(gem.alive,false);assert.equal(solo.drops.length,0);
 assert.equal(b.gems,1);assert.equal(a.gems,undefined);assert.equal(solo.collected,0);
 solo.drops.push({...gem,alive:true,x:9});
 advance(.1);assert.equal(solo.collected,1);assert.equal(b.gems,1);
});
