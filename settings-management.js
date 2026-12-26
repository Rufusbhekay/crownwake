const endpoint="./published-settings.php";
const editorKey="crownwake.openSettings";
const cacheKey="crownwake.publishedLevel";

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
  return source==="draft" || (source!=="published" && !release.version);
}
function readRelease(data,validate){
  if(!Number.isSafeInteger(data?.version)||data.version<0)throw Error("Cannot read settings version.");
  return {...data,level:data.level===null?null:validate(data.level)};
}
async function request(url,options={}){
  const res=await fetch(url,{cache:"no-store",redirect:"error",...options});
  if(!res.headers.get("content-type")?.includes("application/json"))throw Error("Publishing requires the live game server.");
  const data=await res.json();
  if(!res.ok)throw Error(data.error||"Could not reach the settings server.");
  return data;
}
function remember(release){
  try{
    if(release.version)localStorage.setItem(cacheKey,JSON.stringify(release));
    else localStorage.removeItem(cacheKey);
  }catch{}
  return release;
}
export async function loadRelease(validate,signal){
  try{return remember(readRelease(await request(endpoint,{signal}),validate))}
  catch{
    try{return {...readRelease(JSON.parse(localStorage.getItem(cacheKey)),validate),offline:true}}
    catch{return {version:0,level:null,offline:true}}
  }
}

// Recheck a menu left open across a publish, without touching a running round.
export async function newReleaseAvailable(version){
  try{
    const data=await request(endpoint+"?version",{signal:AbortSignal.timeout(2500)});
    return Number.isSafeInteger(data.version)&&data.version!==version;
  }catch{return false}
}

export function wireSettings({release,source,save,snapshot,validate,ready,onPublished}){
  const el=id=>document.getElementById(id);
  const panel=el("settings-management"),status=el("settings-status");
  const dialog=el("settings-confirm"),key=el("settings-admin-key"),submit=el("settings-submit");
  const layout=el("settings-layout"),restore=el("settings-restore");
  const report=(message,error=false)=>{status.textContent=message;status.classList.toggle("problem",error)};
  function summary(){
    el("settings-version").textContent=release.version?"Version "+release.version:"Original level";
    el("settings-date").textContent=release.offline?"Offline · publishing unavailable":
      release.updated?"Published "+new Date(release.updated).toLocaleString():"No changes published yet";
    restore.disabled=release.offline||!release.canRestore;
    el("settings-publish").disabled=!!release.offline;
  }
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
  if(source){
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
      if(which==="draft"&&!localStorage.getItem("crownwake.editorSettings"))throw Error("No draft saved on this device.");
      if(confirm("Reopen the editor with "+(which==="draft"?"your local draft":"published settings")+"? Unsaved edits will be lost."))reopenSettings(which);
    }catch(error){report(error.message,true)}
  }
  el("settings-load").onclick=()=>load("published");
  el("settings-draft").onclick=()=>load("draft");
  let pending;
  async function review(action){
    try{
      const payload={action,version:release.version};
      if(action==="publish"){
        if(layout.checked)await ready;
        const level=snapshot(layout.checked);
        payload.settings=level.settings;
        if(layout.checked)payload.layout={models:level.models,scene:level.scene};
      }
      pending=payload;
      const restoring=action==="restore";
      el("settings-question").textContent=restoring?"Restore previous version?":"Publish to all players?";
      el("settings-scope").textContent=(restoring?"This restores the previous settings and layout.":payload.layout?
        "This replaces the settings, placed objects, lighting and current spawn positions.":"This updates game settings and keeps the published layout.")+" Only new games will change.";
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
      const data=await request(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-Horde-Key":secret},
        body:JSON.stringify(pending),signal:AbortSignal.timeout(15000)});
      if(action==="revokeSessions"){
        if(!data.revoked)throw Error("Revocation was not confirmed.");
        location.replace("/");
        return;
      }
      release=remember(readRelease(data,validate));
      onPublished?.();
      dialog.close();
      layout.checked=false;
      summary();
      report(action==="restore"?"Restored for new games. Load published settings to view them here.":"Published for all new games. Your current game is unchanged.");
    }catch(error){
      el("settings-failure").textContent=error.name==="TimeoutError"?"No confirmation. Load published settings to check the version.":error.message;
    }finally{submit.disabled=el("settings-cancel").disabled=false}
  };
}
