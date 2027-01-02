import test from "node:test";
import assert from "node:assert/strict";
import {spawn,spawnSync} from "node:child_process";
import {mkdtemp,mkdir,copyFile,writeFile,readFile,rm} from "node:fs/promises";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {grateLayout,useLocalLevel,loadRelease,newReleaseAvailable,resolveSharedHud,withSharedHud} from "../settings-management.js";

test("global grate updates retain cell counts, anchoring and the rest of the published level",()=>{
  const grate={key:"builtin:gunmetal-grate",x:1,z:2},box={key:"builtin:crate",x:4,z:5};
  const base={models:[grate,box],scene:{player:{x:3,z:9},sun:4}};
  const straight={...grate,key:"builtin:straight-grate"};
  assert.deepEqual(grateLayout(base,[straight]).models,[straight,box]);
  const stretched={...grate,x:3,adjustment:{cells:[42,17],rotation:[0,0,0,1]}};
  const result=grateLayout(base,[stretched]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),{models:[stretched,box],scene:base.scene});
  assert.deepEqual(base.models,[grate,box]);
  assert.equal(grateLayout(result,[stretched]),undefined);
  // A new reference changes how future global size updates resolve, even
  // though the centre, scale and box count are currently identical.
  const referenced={...stretched,adjustment:{...stretched.adjustment,cellReferenceSize:1.4,boxSnap:true}};
  assert.deepEqual(grateLayout(result,[referenced]).models,[referenced,box]);

  assert.deepEqual(grateLayout(result,[]).models,[box]);
  assert.deepEqual(grateLayout(base,[grate,stretched]).models,[grate,box,stretched]);
});

test("a published revision takes precedence over browser saves except in draft mode",()=>{
  assert.equal(useLocalLevel({version:0},null),true);
  assert.equal(useLocalLevel({version:0},"published"),false);
  assert.equal(useLocalLevel({version:2,level:null},null),false);
  assert.equal(useLocalLevel({version:3},"draft"),true);
});

test("publishing requires the private key, preserves layouts and supports rollback",
  {skip:spawnSync("php",["-v"]).status!==0},async t=>{
  const dir=await mkdtemp(join(tmpdir(),"horde-release-"));
  const site=join(dir,"public_html");
  await mkdir(join(site,"levels"),{recursive:true});
  for(const name of ["published-settings.php","quick-match.php","api-guard.php","player-wallet.php"])await copyFile(new URL("../"+name,import.meta.url),join(site,name));
  const settings={grateSize:1,arrowSpeed:18,arrowDamage:10,arrowArc:5,arrowStrength:80,multiplayerHordeCount:5};
  const scene={player:{x:0,z:0},enemies:[],sun:1,sky:2};
  const initial={format:"crownwake-level",version:1,settings,scene,models:[]};
  await writeFile(join(site,"levels/current-level.json"),JSON.stringify(initial));
  const server=spawn("php",["-S","127.0.0.1:0","-t",site],{env:{...process.env,TMPDIR:dir},stdio:["ignore","ignore","pipe"]});
  t.after(async()=>{server.kill();await rm(dir,{recursive:true,force:true})});
  const [status]=await once(server.stderr,"data");
  const base=status.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+"/";
  const url=base+"published-settings.php";
  const get=async()=>await (await fetch(url)).json();
  assert.deepEqual(await get(),{version:0,updated:null,level:null,canRestore:false,history:[],hudRevision:0,globalHud:[]});
  const key=(await readFile(join(dir,"horde-private/admin-key.txt"),"utf8")).trim();
  assert.equal((await fetch(base+"horde-private/admin-key.txt")).status,404);
  const send=(body,secret=key)=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json","X-Horde-Key":secret},body:JSON.stringify(body)});
  const revoke={action:"revokeSessions"};
  assert.equal((await send(revoke,"wrong")).status,403);
  const generation=()=>readFile(join(dir,"horde-private/session-generation"),"utf8");
  await assert.rejects(generation(),{code:"ENOENT"});


  const payload={action:"publish",version:0,settings:{...settings,arrowSpeed:27}};

  assert.equal((await send({...payload,settings:{...settings,arrowSpeed:999}})).status,422);
  assert.equal((await send(payload)).status,200);
  assert.equal((await send(payload)).status,409);
  const current=await get();
  assert.deepEqual(current.level,{...initial,settings:payload.settings});
  assert.equal(current.canRestore,true);
  assert.deepEqual(current.history,[0]);
  assert.equal(JSON.stringify(current).includes(key),false);
  const nativeFetch=globalThis.fetch;
  t.mock.method(globalThis,"fetch",(path,opts)=>nativeFetch(new URL(path,base),opts));
  assert.equal((await loadRelease(x=>x)).level.settings.arrowSpeed,27);
  assert.equal(await newReleaseAvailable(0),true);
  assert.equal(await newReleaseAvailable(1),false);
  const wallet=(action,cookie="",extra={})=>fetch(base+"player-wallet.php",{method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify({action,...extra})});
  const first=await wallet("open");
  assert.equal(first.status,200);
  const header=first.headers.get("set-cookie");
  for(const flag of ["HttpOnly","Secure","SameSite=Strict"])assert.ok(header.toLowerCase().includes(flag.toLowerCase()));
  const cookie=header.split(";")[0];
  assert.deepEqual(await first.json(),{coins:0,choice:1,owned:[1,2]});
  assert.equal((await wallet("choose",cookie,{hero:3,coins:500})).status,403);
  assert.equal((await (await wallet("choose",cookie,{hero:2})).json()).choice,2);
  const queue=revision=>fetch(base+"quick-match.php",{method:"POST",headers:{"Content-Type":"application/json",cookie},
    body:JSON.stringify({mode:"campaign",action:"queue",token:"a".repeat(32),hero:1,capacity:9,releaseVersion:revision})});
  assert.equal((await queue(0)).status,409);
  assert.equal((await (await queue(1)).json()).cap,5);
  await fetch(base+"quick-match.php",{method:"POST",headers:{"Content-Type":"application/json",cookie},
    body:JSON.stringify({mode:"campaign",action:"leave",token:"a".repeat(32),hero:1,releaseVersion:1})});
  assert.equal((await send({action:"restore",version:1})).status,200);
  assert.equal((await get()).level,null);
  const layout={scene:{...scene,sun:3},models:[{key:"builtin:coin-v3",x:3,z:4}]};
  assert.equal((await send({...payload,version:2,layout})).status,200);
  assert.deepEqual((await get()).level.models,layout.models);
  assert.equal((await send({...payload,version:3,settings})).status,200);
  assert.equal((await get()).level.scene.sun,3);
  assert.equal((await send({action:"restore",version:4,restoreVersion:3})).status,200);
  assert.equal((await get()).level.settings.arrowSpeed,27);
  const log=await readFile(join(dir,"horde-private/settings-audit.jsonl"),"utf8");
  assert.equal(log.includes(key),false);
  assert.deepEqual(log.trim().split("\n").map(line=>JSON.parse(line).event),["denied","publish","restore","publish","publish","restore"]);
  const request=(data,headers={})=>fetch(base+"quick-match.php",{method:"POST",headers:{"Content-Type":"application/json",cookie,...headers},body:JSON.stringify(data)});
  const ticket={mode:"campaign",action:"queue",token:"b".repeat(32),hero:1,releaseVersion:5};
  assert.equal((await request(ticket,{Origin:"https://other.invalid"})).status,403);
  assert.equal((await request({...ticket,extra:"x".repeat(512)})).status,413);
  assert.equal((await request({...ticket,offset:-1})).status,400);
  assert.equal((await request(ticket,{cookie:""})).status,401);
  assert.equal((await request({...ticket,hero:3})).status,403);
  assert.equal((await request(ticket)).status,200);
  const other=(await wallet("open")).headers.get("set-cookie").split(";")[0];
  assert.equal((await request(ticket,{cookie:other})).status,403);
  assert.equal((await request({...ticket,token:"c".repeat(32)})).status,423);
  assert.equal((await request({...ticket,hero:2})).status,409);
  assert.equal((await request({...ticket,action:"sync"})).status,400);
  for(let i=0;i<4;i++)assert.equal((await send(payload,"wrong")).status,403);
  assert.equal((await send(payload,"wrong")).status,429);
  assert.deepEqual((await get()).history,[4,3,2]);
  assert.equal((await get()).version,5);
  // Seed a local test wallet one coin short of the first paid unit.
  const player=createHash("sha256").update(cookie.split("=")[1]).digest("hex");
  const file=join(dir,"horde-private","players",player+".json");
  const profile=JSON.parse(await readFile(file,"utf8"));
  await writeFile(file,JSON.stringify({...profile,coins:49}));
  const second={...ticket,token:"c".repeat(32)};
  await request(second,{cookie:other});
  for(const ch of ["d","e","f"]){
    const guest=(await wallet("open")).headers.get("set-cookie").split(";")[0];
    assert.equal((await request({...ticket,token:ch.repeat(32)},{cookie:guest})).status,200);
  }
  const sync=async(t,c)=>(await request({...t,action:"sync"},{cookie:c})).json();
  assert.equal((await sync(ticket,cookie)).earned,0);
  await sync(second,other);
  let reply;
  for(let i=0;i<11;i++){
    await new Promise(resolve=>setTimeout(resolve,950));
    await sync(second,other);
    reply=await sync(ticket,cookie);
  }
  assert.equal(reply.earned,1);
  assert.equal(reply.balance,50);
  assert.equal((await sync(ticket,cookie)).earned,1);
  const purchase=()=>wallet("choose",cookie,{hero:3});
  await Promise.all([purchase(),purchase()]);
  const result=await (await wallet("open",cookie)).json();
  assert.deepEqual(result,{coins:0,owned:[1,2,3],choice:3});
  assert.equal((await (await wallet("open",other)).json()).coins,1);
  assert.deepEqual(await (await send(revoke)).json(),{revoked:true});
  const firstGeneration=await generation();
  assert.equal((await send(revoke)).status,200);
  assert.notEqual(await generation(),firstGeneration);
  assert.deepEqual((await get()).history,[4,3,2]);
  assert.equal((await get()).version,5);
});

test("publishing reconnects after a failed startup without applying or posting changes",async t=>{
  const {wireSettings}=await import("../settings-management.js");
  const elements=new Map(),events={};
  function el(id){
    if(!elements.has(id))elements.set(id,{append(){},classList:{toggle(){}},addEventListener(){}});
    return elements.get(id);
  }
  const requests=[];
  let ok=false;
  const globals={document:{createElement:()=>({}),getElementById:el,addEventListener(){}},window:{addEventListener(k,fn){events[k]=fn}},
    location:{protocol:"http:"},fetch:async(url,opts)=>{
      requests.push(opts.method??"GET");
      return ok?Response.json({version:5,level:{settings:{speed:7}},canRestore:true}):Response.json({}, {status:503});
    }};
  for(const [key,value] of Object.entries(globals)){
    const old=globalThis[key];globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old});
  }
  const release=await loadRelease(x=>x);
  assert.equal(release.offline,true);
  wireSettings({release,validate:x=>x,snapshot(){assert.fail("No publish on retry")}});
  assert.equal(el("settings-publish").disabled,true);
  assert.match(el("settings-connection").textContent,/503/);
  await el("settings-retry").onclick();
  assert.equal(el("settings-publish").disabled,true);
  ok=true;
  await events.online();
  assert.equal(el("settings-publish").disabled,false);
  assert.equal(el("settings-retry").hidden,true);
  assert.equal(el("settings-version").textContent,"Version 5");
  assert.deepEqual(requests,["GET","GET","GET"]);
});
test("legacy PHP empty adjustments load while malformed adjustments are rejected",async()=>{
  const {validateLevel}=await import("../level-json.js");
  const parse=adjustment=>validateLevel({format:"crownwake-level",version:1,settings:{speed:5},
    models:[{key:"builtin:drop-grate",x:0,z:0,adjustment}],scene:{player:{x:0,z:0},enemies:[],sky:1,sun:1}},
    new Set(["builtin:drop-grate"]),x=>x);
  assert.equal(parse([]).models[0].adjustment,undefined);
  assert.throws(()=>parse([1]),/rotation or scale/);
});

test("grate-only publishing detects an opening count or shuffle change",()=>{
  const grate={key:"builtin:drop-grate",x:1,z:2,adjustment:{cells:[48,40],openings:3,openingSeed:6}};
  for(const change of [{openings:4},{openingSeed:7}]){
    const next={...grate,adjustment:{...grate.adjustment,...change}};
    assert.deepEqual(grateLayout({models:[grate]},[next]).models,[next]);
  }
});

test("incompatible settings permit an explicit repair with the original revision and layout",async t=>{
  const {wireSettings}=await import("../settings-management.js");
  const {validateLevel}=await import("../level-json.js");
  const level={format:"crownwake-level",version:1,settings:{speed:"old"},
    models:[{key:"builtin:crate",x:4,z:3}],scene:{player:{x:1,z:1},enemies:[],sun:1,sky:2}};
  const validate=data=>validateLevel(data,new Set(["builtin:crate"]),s=>({speed:Number(s.speed)}));
  const elements=new Map(),requests=[];
  function el(id){
    if(!elements.has(id))elements.set(id,{append(){},classList:{toggle(){}},addEventListener(){},showModal(){this.open=true},close(){}});
    return elements.get(id);
  }
  const globals={document:{createElement:()=>({}),getElementById:el,addEventListener(){}},window:{addEventListener(){}},
    location:{protocol:"http:"},fetch:async(url,opts)=>{
      requests.push(opts);
      return Response.json({version:9,level});
    }};
  for(const [name,value] of Object.entries(globals)){
    const old=globalThis[name];globalThis[name]=value;
    t.after(()=>{if(old===undefined)delete globalThis[name];else globalThis[name]=old});
  }
  const release=await loadRelease(validate);
  assert.equal(release.level,null);
  assert.equal(useLocalLevel(release,null),true);
  wireSettings({release,validate,snapshot:()=>({...level,settings:{speed:4},models:[]})});
  assert.equal(el("settings-load").disabled,true);
  assert.equal(el("settings-publish").disabled,false);
  el("settings-grates").checked=true;
  await el("settings-publish").onclick();
  assert.equal(el("settings-confirm").open,true);
  assert.equal(requests.length,1);
  el("settings-admin-key").value="test-key";
  await el("settings-form").onsubmit({preventDefault(){}});
  assert.equal(requests[1].headers["X-Horde-Key"],"test-key");
  assert.deepEqual(JSON.parse(requests[1].body),{version:9,action:"publish",settings:{speed:4}});
});

test("history sends the chosen revision separately from the live revision",async t=>{
  const {wireSettings}=await import("../settings-management.js");
  const nodes={},options=[];
  const el=id=>nodes[id]??={classList:{toggle(){}},addEventListener(){},append(o){options.push(o)},showModal(){},close(){}};
  const requests=[];
  const globals={document:{createElement:()=>({}),getElementById:el,addEventListener(){}},
    window:{addEventListener(){}},location:{protocol:"http:"},fetch:async(url,opts)=>{
      requests.push(JSON.parse(opts.body));
      return Response.json({version:49,level:null,history:[48,47,46],canRestore:true});
    }};
  for(const [name,value] of Object.entries(globals)){
    const old=globalThis[name];globalThis[name]=value;
    t.after(()=>{if(old===undefined)delete globalThis[name];else globalThis[name]=old});
  }
  wireSettings({release:{version:48,history:[47,46,45],canRestore:true}});
  assert.deepEqual(options.map(o=>o.value),["47","46","45"]);
  el("settings-history").value="46";
  await el("settings-restore").onclick();
  assert.match(el("settings-question").textContent,/Version 46/);
  assert.equal(requests.length,0);
  el("settings-admin-key").value="test-key";
  await el("settings-form").onsubmit({preventDefault(){}});
  assert.deepEqual(requests,[{action:"restore",version:48,restoreVersion:46}]);
  assert.equal(el("settings-version").textContent,"Version 49");
});

test("Crossroads publishes, caches and restores separately from Level 1",
  {skip:spawnSync("php",["-v"]).status!==0},async t=>{
  const dir=await mkdtemp(join(tmpdir(),"horde-two-"));
  const site=join(dir,"public_html");
  await mkdir(join(site,"levels"),{recursive:true});
  for(const name of ["published-settings.php","api-guard.php"])
    await copyFile(new URL("../"+name,import.meta.url),join(site,name));
  const settings={grateSize:2,arrowSpeed:18,arrowDamage:10,arrowArc:5,arrowStrength:80,multiplayerHordeCount:5};
  const scene={player:{x:0,z:0},enemies:[],sun:1,sky:2};
  await writeFile(join(site,"levels/current-level.json"),JSON.stringify({format:"crownwake-level",version:1,settings,scene,models:[]}));
  const server=spawn("php",["-S","127.0.0.1:0","-t",site],{stdio:["ignore","ignore","pipe"]});
  t.after(async()=>{server.kill();await rm(dir,{recursive:true,force:true})});
  const [status]=await once(server.stderr,"data");
  const url=status.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+"/published-settings.php";
  const initial=await (await fetch(url)).json();
  const key=(await readFile(join(dir,"horde-private/admin-key.txt"),"utf8")).trim();
  const post=body=>fetch(url+"?level=2",{method:"POST",headers:{"Content-Type":"application/json","X-Horde-Key":key},body:JSON.stringify(body)});
  const layout={scene:{...scene,sun:3},models:[{key:"builtin:drop-grate",x:4,z:6,adjustment:{openings:3}}]};
  const payload={levelId:2,version:0,action:"publish",settings};
  assert.equal((await post({...payload,levelId:1,layout})).status,409);
  assert.equal((await post(payload)).status,422);
  assert.equal((await post({...payload,layout})).status,200);
  assert.equal((await post({...payload,layout})).status,409);
  const update=await (await post({...payload,version:1,settings:{...settings,grateSize:4}})).json();
  assert.equal(update.level.settings.grateSize,4);
  assert.deepEqual(update.level.models,layout.models);
  assert.deepEqual(update.level.scene,layout.scene);
  const rollback=await (await post({levelId:2,action:"restore",version:2,restoreVersion:1})).json();
  assert.equal(rollback.level.settings.grateSize,2);
  assert.deepEqual(rollback.history,[2,1,0]);
  assert.deepEqual(await (await fetch(url)).json(),initial);
  const nativeFetch=globalThis.fetch,cache=new Map();
  const oldStorage=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)}});
  t.after(()=>{if(oldStorage)Object.defineProperty(globalThis,"localStorage",oldStorage);else delete globalThis.localStorage});
  let offline=false;
  t.mock.method(globalThis,"fetch",(path,opts)=>offline?Promise.reject(new TypeError()):nativeFetch(new URL(path,url),opts));
  assert.equal((await loadRelease(x=>x,undefined,2)).version,3);
  assert.equal((await loadRelease(x=>x)).version,0);
  offline=true;
  assert.equal((await loadRelease(x=>x,undefined,2)).version,3);
  assert.equal((await loadRelease(x=>x)).version,0);
  offline=false;
  // Publish only HUD changes from Level 1; the Level 2 placement and local
  // gameplay settings must stay intact. Then change the same controls from 2.
  const primaryPost=body=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json","X-Horde-Key":key},body:JSON.stringify(body)});
  const hud={inventoryOverheadSize:80,inventoryPaneBlur:16,inventoryPaneOpacity:67,hordeHudSize:1.2,showEnemyHordeHud:false};
  const a=await primaryPost({action:"publish",version:0,hudRevision:0,settings:{...settings,...hud}});
  assert.equal(a.status,200);
  const shared=await (await fetch(url+"?level=2")).json();
  assert.equal(shared.hudRevision,1);
  assert.deepEqual(shared.globalHud,hud);
  assert.equal(shared.level.settings.inventoryOverheadSize,80);
  assert.equal(shared.level.settings.inventoryPaneBlur,16);
  assert.deepEqual(shared.level.models,layout.models);
  assert.equal(shared.level.settings.grateSize,2);
  assert.equal(await newReleaseAvailable(1,0),true);
  assert.equal(await newReleaseAvailable(3,1,2),false);
  const b=await post({...payload,version:3,hudRevision:1,settings:{...settings,...hud,inventoryPaneBlur:5,inventoryOverheadSize:70}});
  assert.equal(b.status,200);
  assert.equal((await (await fetch(url)).json()).level.settings.inventoryPaneBlur,5);
  assert.equal((await (await fetch(url)).json()).level.settings.inventoryOverheadSize,70);
  assert.equal((await primaryPost({action:"publish",version:1,hudRevision:1,settings:{...settings,...hud}})).status,409);
  const restored=await (await post({action:"restore",levelId:2,version:4,hudRevision:2,restoreVersion:3})).json();
  assert.equal(restored.level.settings.inventoryPaneBlur,5);
  assert.equal(restored.hudRevision,2);
});


test("global HUD overlay selects the newest publish, preserves maps and accepts zero and false",()=>{
  const legacy={inventoryPaneOpacity:90,inventoryOverheadSize:65,inventoryPaneBlur:2,mapSize:9};
  const published=resolveSharedHud([
    {hudRevision:3,globalHud:{inventoryPaneOpacity:23,inventoryOverheadSize:70}},
    {hudRevision:4,globalHud:{inventoryPaneOpacity:0,inventoryOverheadSize:50,inventoryOverheadPaneBlur:0,inventoryOverheadPaneColour:0x112233,inventoryOverheadIcon:70,inventoryOverheadShade:0,showEnemyHordeHud:false,hordeHudOffset:-8,mapSize:99}}
  ],legacy);
  const original={settings:{mapSize:7,inventoryPaneOpacity:48,inventoryOverheadSize:20,showEnemyHordeHud:true},models:[{x:3,z:5}],scene:{player:{x:2,z:1}}};
  const level=withSharedHud(original,published);
  assert.deepEqual(level.settings,{mapSize:7,inventoryPaneOpacity:0,inventoryOverheadSize:50,showEnemyHordeHud:false,inventoryPaneBlur:2,hordeHudOffset:-8,inventoryOverheadPaneBlur:0,inventoryOverheadPaneColour:0x112233,inventoryOverheadIcon:70,inventoryOverheadShade:0});
  assert.equal(original.settings.inventoryOverheadSize,20);
  assert.equal(level.models,original.models);
  assert.equal(level.scene,original.scene);
  assert.equal(withSharedHud(null,published),null);
});
