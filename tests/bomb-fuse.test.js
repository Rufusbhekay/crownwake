import test from "node:test";
import assert from "node:assert/strict";
import {crossesBombShell,triggerBomb,bombDefaults,BOMB_KEY} from "../bomb-blueprint.js";
import {campaignMatch} from "../campaign-match.js";
const actor=x=>({position:{x,z:0},userData:{alive:true,hp:50}});
for(const hz of [10,60])test("fuse resolves once against occupants at impact at "+hz+" Hz",()=>{
  const bomb=actor(0),a=actor(1),b=actor(9),hits=[];
  bomb.userData.placedModelKey=BOMB_KEY;
  const step=()=>triggerBomb(bomb,[a,b],bombDefaults,(_,s)=>hits.push(s),1/hz);
  assert.equal(step(),false);
  a.position.x=9;
  for(let i=1;i<3.5*hz;i++)assert.equal(step(),false);
  b.position.x=1;
  assert.equal(step(),true);
  assert.equal(step(),false);
  assert.deepEqual(hits,[b]);
});
test("campaign advances a burning bomb through a single explosion",()=>{
 const game=campaignMatch([1,2],123,{bombCount:0,bombRadius:6,bombFuseDuration:3.5});
 const u=game.units[0];
 const bomb={kind:"bomb",placedModelKey:BOMB_KEY,id:9999,x:u.x,z:u.z,alive:true,collectAt:0};
 game.items.push(bomb);
 game.advance(1,[]);
 assert.ok(bomb.fuseLeft>3);
 game.advance(35,[]);
 assert.ok(bomb.alive);
 game.advance(36,[]);
 assert.equal(bomb.alive,false);
 assert.equal(game.bursts.filter(b=>b.kind==="bomb").length,1);
});

test("only a shell hit bypasses a burning fuse and damages once",()=>{
  const bomb={position:{x:0,z:0},userData:{placedModelKey:BOMB_KEY,alive:true,fuseLeft:2,fuseDuration:3.5}};
  const unit={position:{x:4,z:0},userData:{alive:true,hp:100}};
  const hits=[];
  const land=x=>triggerBomb(bomb,[unit],{...bombDefaults,bombRadius:3,bombBlastRadius:5},
    (_,target,damage)=>hits.push([target,damage]),0,{x,z:0});
  assert.equal(land(3.001),false);
  assert.equal(bomb.userData.fuseLeft,2);
  assert.equal(land(3),false);
  assert.equal(bomb.userData.fuseLeft,2);
  assert.equal(land(0.5),true);
  assert.equal(bomb.userData.fuseLeft,undefined);
  assert.equal(land(0),false);
  assert.deepEqual(hits,[[unit,bombDefaults.bombDamage]]);
});

test("arrow crosses the side between samples but clears the shell overhead",()=>{
  const model={position:{x:0,y:0,z:0},userData:{}};
  const shot={from:{x:-2,y:1,z:.8},to:{x:2,y:1,z:.8},delay:0,duration:1,arc:0};
  assert.equal(crossesBombShell(model,bombDefaults,shot,1,1),true);
  assert.equal(crossesBombShell(model,{bombSizeZ:3},shot,1,1),false);
  shot.arc=4;
  assert.equal(crossesBombShell(model,bombDefaults,shot,.55,.1),false);
});

for(const offset of [0,30,31])test("campaign arrow lands "+offset/10+" units from an idle bomb",()=>{
  const game=campaignMatch([1,1],123,{chSoldierCount:1,arrowSpread:0,arrowStagger:0,bombRadius:3,bombBlastRadius:5});
  const bomb={kind:"bomb",placedModelKey:BOMB_KEY,id:9999,x:30+offset,z:100,alive:true,collectAt:0};
  game.items.push(bomb);
  const moves=[[1,0,30,100,2,0]];
  game.advance(1,moves);
  const shot=game.arrows[0];
  const end=shot.born+Math.ceil((shot.delay+shot.duration)*10);
  game.advance(end-1,moves);
  assert.equal(bomb.alive,offset!==0);
  if(!offset)assert.ok(!game.arrows.includes(shot));
  game.advance(end,moves);
  assert.equal(bomb.alive,offset!==0);
  assert.equal(game.embeddedArrows.length,offset!==0?1:0);
  assert.equal(game.bursts.filter(b=>b.kind==="bomb").length,offset!==0?0:1);
  if(offset===30){
    assert.ok(bomb.fuseLeft>3.4);
    game.advance(end+34,moves);
    assert.ok(bomb.alive);
    game.advance(end+35,moves);
    assert.equal(bomb.alive,false);
  }else assert.equal(bomb.fuseLeft,undefined);
});

test("scaled shell, fuse off and repeated nearby arrows",()=>{
  const b={position:{x:0,z:0},userData:{alive:true,placedModelKey:BOMB_KEY}};
  const cfg={...bombDefaults,bombSizeX:2.4,bombSizeZ:2.4};
  const land=x=>triggerBomb(b,[],cfg,()=>{},0,{x,z:0});
  assert.equal(land(.41),false);
  assert.equal(b.userData.fuseLeft,3.5);
  triggerBomb(b,[],cfg,()=>{},1);
  assert.equal(land(2),false);
  assert.equal(b.userData.fuseLeft,2.5);
  assert.equal(land(.39),true);
  b.userData.alive=true;
  cfg.bombFuseEnabled=false;
  assert.equal(land(2),true);
});

test("dynamite burns along the imported curve without trimming other instances",async()=>{
  const {readFileSync}=await import("node:fs");
  const {GLTFLoader}=await import("../vendor/loaders/GLTFLoader.js");
  const {updateFuse}=await import("../bomb-fuse.js");
  const glb=readFileSync(new URL("../Models/Bombs/Horde_Dynamite_V2.glb",import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),"");
  const {Box3,Vector3}=await import("../vendor/three.module.js");
  const size=new Box3().setFromObject(scene.getObjectByName("Horde_Dynamite_V2"),true).getSize(new Vector3());
  assert.ok(size.y/size.x>2.1&&size.y/size.x<2.35,"long, slim body excluding the fuse");
  const other=scene.getObjectByName("GEO-Fuse");
  const data={visual:scene.clone(),fuseDuration:3.5,fuseLeft:1.75};
  const cord=data.visual.getObjectByName("GEO-Fuse");
  const path=cord.userData.burnPath;
  assert.equal(cord.geometry,other.geometry);
  updateFuse(data,bombDefaults,false);
  const {sparks}=data.fuseVisual;
  assert.notEqual(cord.geometry,other.geometry);
  const mid=(path.length/3-1)/2*3;
  assert.deepEqual(sparks.position.toArray(),path.slice(mid,mid+3));
  const original=other.geometry.attributes.position.array;
  assert.notDeepEqual(cord.geometry.attributes.position.array,original);
  data.fuseLeft=0;
  updateFuse(data,bombDefaults,true);
  assert.equal(cord.visible,false);
  assert.equal(sparks.visible,false);
  assert.deepEqual(sparks.position.toArray(),path.slice(0,3));
  data.fuseLeft=null;
  updateFuse(data,bombDefaults,false);
  assert.equal(cord.visible,true);
  assert.deepEqual(cord.geometry.attributes.position.array,original);
  assert.equal(sparks.visible,false);
});
