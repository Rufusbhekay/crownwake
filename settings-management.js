import {DECAL} from "./floor-decals.js?v=26ad2d77d974";
import {isGrate} from "./blueprint-transforms.js?v=b14bad12584b";

const endpoint=id=>id===2?"./published-settings.php?level=2":"./published-settings.php";
const editorKey="crownwake.openSettings";
const cacheKey=id=>"crownwake.publishedLevel"+(id===2?".2":"");

export function reopenSettings(source){
  sessionStorage.setItem(editorKey,source);
  location.reload();
}
export function editorSource(){
  try{
    const source=sessionStorage.getItem(editorKey);
    sessionStorage.removeItem(editorKey);
    if(source==="draft"||source==="published")return source;
  }catch{}
  return null;
}
export function useLocalLevel(release,source){
  return source==="draft" || !!release.repair || (source!=="published" && !release.version);
}
const sharedHudKeys=new Set(["hordeHudSize","hordeHudOffset","showEnemyHordeHud","arrowHudSize","daggerArrowHudSize",
  "chHealthBarSize","enHealthBarSize","chHealthBarOffset","enHealthBarOffset","squareHealthBarSize","tallHealthBarSize",
  "chHealthColor","enHealthColor","enHealthColorVersion","chShieldColor","enShieldColor","healthDelayColor","homeHeader","homeSide"]);
export function sharedHudSettings(settings){
  return Object.fromEntries(Object.entries(settings??{}).filter(([key,value])=>
    (key.startsWith("inventory")||sharedHudKeys.has(key))&&(typeof value==="boolean"||Number.isFinite(value))));
}
// Both GETs can race a publish. Use the most recent shared revision, even
// when the selected map itself has not been published or is cached offline.
export function resolveSharedHud(releases,legacy){
  const newest=releases.filter(r=>Number.isSafeInteger(r?.hudRevision)&&r.hudRevision>0)
    .sort((a,b)=>b.hudRevision-a.hudRevision)[0];
  return {...sharedHudSettings(legacy),...sharedHudSettings(newest?.globalHud)};
}
export function withSharedHud(level,hud){
  return level?{...level,settings:{...level.settings,...sharedHudSettings(hud)}}:level;
}
function readRelease(data,validate){
  if(!Number.isSafeInteger(data?.version)||data.version<0)throw Error("Cannot read settings version.");
  return {...data,level:data.level===null?null:validate(data.level)};
}
async function request(url,options={}){
  const res=await fetch(url,{cache:"no-store",redirect:"error",...options});
  if(res.status===401)throw Error("Sign-in expired. Save locally, then sign in again.");
  if(res.status>=500)throw Error("Settings server unavailable ("+res.status+"). Try again shortly.");
  if(!res.headers.get("content-type")?.includes("application/json"))throw Error("Publishing requires the live game server.");
  const data=await res.json();
  if(!res.ok)throw Error(data.error||"Could not reach the settings server.");
  return data;
}
function remember(release,levelId){
  try{
    if(release.version||release.hudRevision)localStorage.setItem(cacheKey(levelId),JSON.stringify(release));
    else localStorage.removeItem(cacheKey(levelId));
  }catch{}
  return release;
}
export async function loadRelease(validate,signal,levelId=1){
  let data;
  try{
    data=await request(endpoint(levelId),{signal});
    if((data.levelId??1)!==levelId)throw Error("This server does not support this level yet.");
    return remember(readRelease(data,validate),levelId);
  }
  catch(error){
    // A reachable release with obsolete values still has a valid revision.
    // Never play or cache it. Validate its layout with the replacement settings before review.
    if(error.code==="INVALID_SETTINGS"&&data?.level&&Number.isSafeInteger(data.version)&&data.version>0)
      return {version:data.version,level:null,repair:data.level,updated:data.updated,canRestore:data.canRestore,history:data.history};
    const reason=signal?.aborted?"The settings server took too long to respond.":
      error instanceof TypeError?"Could not connect to the settings server.":
      error instanceof SyntaxError?"The settings server sent an unreadable response.":error.message;
    let cached;
    try{cached=readRelease(JSON.parse(localStorage.getItem(cacheKey(levelId))),validate)}catch{}
    return {...(cached??{version:0,level:null}),offline:true,reason};
  }
}

// Recheck a menu left open across a publish, without touching a running round.
export async function newReleaseAvailable(version,hudRevision=0,levelId=1){
  try{
    const data=await request(endpoint(levelId)+(levelId===2?"&":"?")+"version",{signal:AbortSignal.timeout(2500)});
    return Number.isSafeInteger(data.version)&&(data.version!==version||(data.hudRevision??0)!==hudRevision);
  }catch{return false}
}

// Keep the published scene and non-grate objects, including any loot already
// collected in the editor session. Preserve placement order where possible.
export function grateLayout(base,models){
  if(!base)throw Error("Load the published level before publishing grates.");
  const incoming=models.filter(m=>isGrate(m.key)||m.key===DECAL);
  const current=base.models.filter(m=>isGrate(m.key)||m.key===DECAL);
  const shape=list=>JSON.stringify(list.map(({key,x,z,adjustment})=>[key,x,z,adjustment?.cells,adjustment?.layoutSize,adjustment?.layoutFootprint,adjustment?.layoutPitch,adjustment?.cellReferenceSize,adjustment?.boxSnap,adjustment?.rotation,adjustment?.scale,adjustment?.openings,adjustment?.openingSeed,adjustment?.gemShaft,adjustment?.decal]));
  if(shape(current)===shape(incoming))return;
  let i=0;
  const merged=[];
  for(const model of base.models){
    if(!isGrate(model.key)&&model.key!==DECAL)merged.push(model);
    else if(i<incoming.length)merged.push(incoming[i++]);
  }
  return {models:merged.concat(incoming.slice(i)),scene:base.scene};
}

export function wireSettings({levelId=1,hasDraft=()=>localStorage.getItem("crownwake.editorSettings"),release,originalLevel,source,save,snapshot,validate,ready,onPublished}){
  const el=id=>document.getElementById(id);
  const panel=el("settings-management"),status=el("settings-status");
  el("settings-target").textContent="Level "+levelId+" · HUD shared across levels";
  const dialog=el("settings-confirm"),key=el("settings-admin-key"),submit=el("settings-submit");
  const layout=el("settings-layout"),restore=el("settings-restore");
  const grates=el("settings-grates");
  layout.onchange=()=>{
    if(layout.checked)grates.checked=true;
    grates.disabled=layout.checked;
  };
  const report=(message,error=false)=>{status.textContent=message;status.classList.toggle("problem",error)};
  const retry=el("settings-retry"),connection=el("settings-connection");
  const history=el("settings-history");
  const versionLabel=v=>v===0?"Original level":"Version "+v;
  let attempts=0,timer,checking=false;
  function summary(){
    retry.hidden=!release.offline;
    connection.classList.toggle("problem",!!release.offline||!!release.repair);
    connection.textContent=release.repair?"Published settings are incompatible. Check your local draft before publishing a replacement.":release.offline?release.reason:"";
    el("settings-load").disabled=!!release.offline||!!release.repair;
    el("settings-version").textContent=release.version?"Version "+release.version:"Original level";
    el("settings-date").textContent=release.offline?"Publishing unavailable":
      release.updated?"Published "+new Date(release.updated).toLocaleString():"No changes published yet";
    const versions=release.history??(release.canRestore?[release.version-1]:[]);
    if(history){
      history.textContent="";
      for(const v of versions){
        const option=document.createElement("option");
        option.value=String(v);
        option.textContent=versionLabel(v);
        history.append(option);
      }
      if(!versions.length){
        const option=document.createElement("option");
        option.textContent="No previous versions";
        history.append(option);
      }
      history.disabled=!!release.offline||!versions.length;
    }
    restore.disabled=!!release.offline||!versions.length;
    el("settings-publish").disabled=!!release.offline;
  }
  function scheduleRetry(){
    clearTimeout(timer);
    if(release.offline&&attempts<3&&!document.hidden)
      timer=setTimeout(reconnect,[3000,10000,30000][attempts]);
  }
  async function reconnect(){
    if(!release.offline||checking||document.hidden)return;
    clearTimeout(timer);
    checking=retry.disabled=true;
    retry.textContent="Connecting…";
    attempts++;
    const controller=new AbortController();
    const limit=setTimeout(()=>controller.abort(),15000);
    try{
      const fresh=await loadRelease(validate,controller.signal,levelId);
      if(fresh.offline)release.reason=fresh.reason;
      else{
        // Only the publishing controls adopt the server state. Keep the editor draft intact.
        const changed=fresh.version!==release.version||(fresh.hudRevision??0)!==(release.hudRevision??0);
        release=fresh;
        report(changed?"Connected to a different release. Review your draft before publishing.":"Reconnected. Your editor changes are intact.");
        if(changed){layout.checked=false;grates.checked=false}
        layout.onchange();
      }
    }finally{
      clearTimeout(limit);
      checking=retry.disabled=false;
      retry.textContent="Retry connection";
      summary();
      scheduleRetry();
    }
  }
  retry.onclick=reconnect;
  panel.addEventListener("toggle",()=>{if(panel.open)reconnect()});
  window.addEventListener("online",reconnect);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)reconnect()});
  const revoke=el("settings-revoke");
  async function checkAccess(){
    if(document.hidden)return;
    try{
      const res=await fetch("./browser-access.php?check",{cache:"no-store",signal:AbortSignal.timeout(8000)});
      if(res.status===401)location.replace("/");
      if(res.status===204)revoke.hidden=false;
    }catch{/* A temporary network failure does not mean access expired. */}
  }
  if(location.protocol==="https:"){
    checkAccess();
    setInterval(checkAccess,30000);
    document.addEventListener("visibilitychange",checkAccess);
    window.addEventListener("pageshow",checkAccess);
  }
  revoke.onclick=()=>review("revokeSessions");
  summary();
  scheduleRetry();
  if(source&&!release.repair){
    panel.open=true;
    report(source==="draft"?"Editing the draft saved on this device.":release.offline?"Offline. Showing the last available settings.":"Published settings loaded.");
  }
  el("settings-save").onclick=()=>{
    const notice=el("settings-local-status");
    try{save();notice.textContent="Draft saved on this device.";notice.classList.remove("problem")}
    catch(error){notice.textContent=error.message;notice.classList.add("problem")}
  };
  function load(which){
    try{
      if(which==="draft"&&!hasDraft())throw Error("No draft saved on this device.");
      if(confirm("Reopen the editor with "+(which==="draft"?"your local draft":"published settings")+"? Unsaved edits will be lost."))reopenSettings(which);
    }catch(error){report(error.message,true)}
  }
  el("settings-load").onclick=()=>load("published");
  el("settings-draft").onclick=()=>load("draft");
  let pending;
  async function review(action){
    try{
      const payload={action,version:release.version};
      if(release.hudRevision!==undefined&&action!=="revokeSessions")payload.hudRevision=release.hudRevision;
      if(levelId===2)payload.levelId=2;
      let gratesOnly=false;
      if(action==="publish"){
        const full=layout.checked;
        const currentSize=(release.level??originalLevel)?.settings?.grateSize??1;
        const sizeChanged=(snapshot(false,false).settings.grateSize??1)!==currentSize;
        const includeGrates=grates.checked||sizeChanged;
        if(full||includeGrates)await ready;
        const level=snapshot(full,includeGrates);
        payload.settings=level.settings;
        const base=release.repair&&!full?validate({...release.repair,settings:level.settings}):release.level??originalLevel;
        if(full)payload.layout={models:level.models,scene:level.scene};
        else if(includeGrates){
          payload.layout=grateLayout(base,level.models);
          gratesOnly=!!payload.layout;
        }
        if(levelId===2&&!release.level&&!release.repair&&!payload.layout){
          if(!base)throw Error("The original Crossroads layout is unavailable.");
          payload.layout={models:base.models,scene:base.scene};
          gratesOnly=includeGrates;
        }
      }
      if(action==="restore"){
        const v=Number(history?.value??release.version-1);
        if(release.history){
          if(!release.history.includes(v))throw Error("Select a previous version.");
          payload.restoreVersion=v;
        }
      }
      pending=payload;
      const restoring=action==="restore";
      el("settings-question").textContent=restoring?"Restore "+versionLabel(payload.restoreVersion??release.version-1)+"?":"Publish to all players?";
      el("settings-scope").textContent=(restoring?"This publishes the selected settings and layout as a new version. The current level moves into history.":gratesOnly?
        "This publishes settings, floor decals and square grates, including stretched sizes. Other objects, lighting and spawn positions stay unchanged.":payload.layout?
        "This replaces the settings, placed objects, lighting and current spawn positions.":"This updates game settings and keeps the published layout.")+" Only new games will change. HUD appearance is shared across all levels on publish; restoring a map keeps the current global HUD.";
      if(release.repair&&action==="publish")
        el("settings-question").textContent="Replace incompatible settings with this draft?";
      el("settings-question").textContent="Level "+levelId+" · "+el("settings-question").textContent;
      submit.textContent=restoring?"Restore":"Publish";
      if(action==="revokeSessions"){
        el("settings-question").textContent="Revoke all sessions?";
        el("settings-scope").textContent="Everyone, including you, will be signed out. Save your edits first. The game password stays the same.";
        submit.textContent="Sign everyone out";
      }
      el("settings-failure").textContent="";
      key.value="";
      dialog.showModal();
    }catch(error){report(error.message,true)}
  }
  el("settings-publish").onclick=()=>review("publish");
  restore.onclick=()=>review("restore");
  dialog.onclose=()=>{key.value="";pending=null};
  dialog.oncancel=event=>{if(submit.disabled)event.preventDefault()};
  el("settings-cancel").onclick=()=>dialog.close();
  el("settings-form").onsubmit=async event=>{
    event.preventDefault();
    if(!pending||submit.disabled)return;
    submit.disabled=el("settings-cancel").disabled=true;
    el("settings-failure").textContent="";
    const action=pending.action;
    const secret=key.value.trim();
    key.value="";
    try{
      const data=await request(endpoint(levelId),{method:"POST",headers:{"Content-Type":"application/json","X-Horde-Key":secret},
        body:JSON.stringify(pending),signal:AbortSignal.timeout(15000)});
      if(action==="revokeSessions"){
        if(!data.revoked)throw Error("Revocation was not confirmed.");
        location.replace("/");
        return;
      }
      release=remember(readRelease(data,validate),levelId);
      onPublished?.();
      dialog.close();
      layout.checked=false;
      grates.disabled=false;
      grates.checked=true;
      summary();
      report(action==="restore"?"Restored for new games. Load published settings to view them here.":"Published for all new games. HUD appearance updated across all levels. Your current game is unchanged.");
    }catch(error){
      el("settings-failure").textContent=error.name==="TimeoutError"?"No confirmation. Load published settings to check the version.":error.message;
    }finally{submit.disabled=el("settings-cancel").disabled=false}
  };
}
