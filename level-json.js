import {readAdjustment} from "./blueprint-transforms.js?v=8d243ba9f805";

export const retiredGrate="builtin:octagonal-grate";
const keys=["crownwake.editorSettings","crownwake.placedModels","crownwake.levelScene"];
export function readLocalLevel(storage){
  const [settings,models,scene]=keys.map(k=>storage.getItem(k));
  return {settings,models,scene};
}

export function installLevel(storage,level,backup){
  const old=keys.map(k=>storage.getItem(k));
  const values=[level.settings,level.models,level.scene].map(v=>JSON.stringify(v));
  storage.setItem("crownwake.levelBackup",JSON.stringify(backup));
  let i=0;
  try{
    for(;i<keys.length;i++)storage.setItem(keys[i],values[i]);
  }catch(error){
    while(i-->0)old[i]===null?storage.removeItem(keys[i]):storage.setItem(keys[i],old[i]);
    throw error;
  }
}

const point=p=>p&&[p.x,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<1e7);

export function validScene(scene){
  return point(scene?.player)&&Array.isArray(scene.enemies)&&scene.enemies.length<=100&&
    scene.enemies.every(point)&&[scene.sun,scene.sky].every(n=>Number.isFinite(n)&&n>=0&&n<=100);
}

export function validateLevel(data,builtins,parseSettings){
  const fail=message=>{throw new Error(message)};
  if(data?.format!=="crownwake-level"||data.version!==1)fail("Unsupported Horde level.");
  const {settings,scene}=data;
  const models=Array.isArray(data.models)?data.models.filter(m=>m?.key!==retiredGrate):data.models;
  if(!settings||typeof settings!=="object"||Array.isArray(settings)||!Object.keys(settings).length)fail("Missing editor settings.");
  const parsed=parseSettings(settings);
  if(!parsed||Object.keys(parsed).some(k=>typeof settings[k]!==typeof parsed[k]))throw Object.assign(new Error("Invalid or incomplete editor settings."),{code:"INVALID_SETTINGS"});
  if(!validScene(scene))fail("Invalid scene or spawn points.");
  if(!Array.isArray(models)||models.length>5000)fail("Invalid model list.");
  const files=new Map();
  for(const m of models){
    if(!point(m)||typeof m.key!=="string")fail("Invalid placement.");
    if(!builtins.has(m.key)){
      if(!/^imported:[a-z0-9-]+$/i.test(m.key)||typeof m.file!=="string"||!/^([^\\/:?#\x00-\x1f]+)\.glb$/i.test(m.file))fail("Unknown model or missing GLB filename.");
      if(files.has(m.file)&&files.get(m.file)!==m.key)fail("Duplicate GLB filename: "+m.file);
      files.set(m.file,m.key);
    }
    // PHP associative JSON decoding round-trips an empty object as [].
    if(Array.isArray(m.adjustment)&&m.adjustment.length===0)delete m.adjustment;
    if(m.adjustment!==undefined){
      const a=readAdjustment(m.adjustment);
      if(!a||typeof m.adjustment!=="object"||Array.isArray(m.adjustment)||Object.keys(m.adjustment).some(k=>!Object.prototype.hasOwnProperty.call(a,k)))fail("Invalid rotation or scale.");
    }
    if([m.hp,m.maxHp].some(v=>v!==undefined&&(!Number.isFinite(v)||v<=0)))fail("Invalid object health.");
  }
  return {format:data.format,version:1,settings:parsed,models,scene};
}

export async function defaultLevel(validate,signal){
  const response=await fetch("./levels/current-level.json",{cache:"no-store",signal});
  if(response.status===404)return null;
  if(!response.ok)throw new Error("Could not load the default level.");
  const data=await response.json();
  return data===null?null:validate(data);
}

export function wireLevelFiles({snapshot,validate,ready,checkAssets,onImported}){
  const el=id=>document.getElementById(id);
  const status=el("level-status"),input=el("level-file");
  function download(data,name){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  el("level-export").onclick=async()=>{
    try{
      await ready;
      const level=validate(snapshot());
      download(level,"current-level.json");
      const files=[...new Set(level.models.map(m=>m.file).filter(Boolean))];
      status.textContent="Exported "+level.models.length+" placed objects."+(files.length?" Also supply "+files.join(", "):"");
    }catch(error){status.textContent=error.message}
  };
  el("level-backup").onclick=()=>{
    try{
      const backup=localStorage.getItem("crownwake.levelBackup");
      if(!backup)throw new Error("No previous import backup.");
      download(JSON.parse(backup),"level-backup.json");
    }catch(error){status.textContent=error.message}
  };
  el("level-import").onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files[0];input.value="";
    if(!file)return;
    try{
      await ready;
      if(file.size>8*1024*1024)throw new Error("Level exceeds 8 MB.");
      const level=validate(JSON.parse(await file.text()));
      await checkAssets(level.models);
      if(!confirm("Load this level with "+level.models.length+" placed objects? This backs up the current layout and restarts the game."))return;
      installLevel(localStorage,level,validate(snapshot()));
      if(onImported)onImported();else location.reload();
    }catch(error){status.textContent="Import cancelled. "+error.message}
  };
}
