import {reflowLevelGrates} from "./crossroads.js?v=e8b3093fbdf9";
import {readAdjustment,seedFixedGrateReference} from "./blueprint-transforms.js?v=de8b013b0857";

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

const levelCopiesKey="crownwake.levelCopies";
export function readLevelCopies(storage){
  const raw=storage.getItem(levelCopiesKey);
  if(!raw)return null;
  const copies=JSON.parse(raw);
  if(!copies?.original||!copies?.copy)throw Error("Could not read saved level copies.");
  return copies;
}
// A single atomic storage record preserves the entire source and independent
// copy, including placements, rotations, settings and the spawn layout.
export function duplicateLevel(storage,level,copy=level){
  if(readLevelCopies(storage))throw Error("Level 2 already exists. Open it or save changes to it.");
  const copies={original:structuredClone(level),copy:structuredClone(copy)};
  storage.setItem(levelCopiesKey,JSON.stringify(copies));
  return copies;
}
// Install an authored Level 2 redesign once, preserving the previous copy
// and immutable original together in the same atomic storage record.
export function installLevelCopyDesign(storage,original,copy,design){
  const existing=readLevelCopies(storage);
  if(existing?.design===design)return existing;
  const next={...(existing??{original:structuredClone(original)}),
    priorCopy:existing?.priorCopy??(existing?structuredClone(existing.copy):null),previousDesignCopy:existing?.design?structuredClone(existing.copy):null,copy:structuredClone(copy),design};
  storage.setItem(levelCopiesKey,JSON.stringify(next));
  return next;
}
// Level 1 owns the common grate and ground-grid blueprint. Level 2 retains
// its own models, spawn points, map size and separately enlarged career prop.
export const sharedGrateGridKeys=Object.freeze([
  "grateColor","grateEdgeColor","grateGapColor","grateCornerMarks","grateCornerColor","grateFinishVersion",
  "grateSize","grateHeight","grateDepth","grateBoxSize","grateBoxEdgeThickness","grateCellSize",
  "grateFrameWidth","grateGap","grateFrameDepth","grateTriggerDistance","grateOpeningSpeed",
  "grateSlamStrength","grateSlamAngle","grateSlamDuration","grateSlamCycles",
  "pavingStyle","pavingCut","pavingNoise","pavingGrey","pavingMix","pavingWide","pavingColor",
  "stoneMaster","stoneWear","stoneMoss","gridScale","gridDepth","gridVariation",
  "gridSoftness","gridShadow","gridHighlight","gridSeed","gridColor","showGridLines",
  "floorColor","alternateTile","tileMix"
]);
export function sharedGrateGridSettings(settings){
  return Object.fromEntries(sharedGrateGridKeys.filter(k=>settings?.[k]!==undefined).map(k=>[k,settings[k]]));
}
// Refresh on a changed Level 1 blueprint, not every reload. This first sync
// replaces the earlier colour-only migration even on existing saved copies.
// A subsequent deliberate Level 2 edit survives until Level 1 changes again.
export function syncGrateGridSettings(storage,primary,copy,{force=false}={}){
  if(!primary?.settings||!copy?.settings)return false;
  const shared=sharedGrateGridSettings(primary.settings);
  if(!Object.keys(shared).length)return false;
  const signature=JSON.stringify(shared);
  let saved=null;
  try{saved=readLevelCopies(storage)}catch{}
  if(!force&&saved?.grateGridSource===signature)return false;
  const previous={...copy.settings};
  Object.assign(copy.settings,shared);
  reflowLevelGrates(copy,previous);
  if(saved){
    const previousSaved={...saved.copy.settings};
    Object.assign(saved.copy.settings,shared);
    reflowLevelGrates(saved.copy,previousSaved);
    saved.grateGridSource=signature;
    storage.setItem(levelCopiesKey,JSON.stringify(saved));
  }
  return true;
}
export function saveLevelCopy(storage,level){
  const copies=readLevelCopies(storage);
  if(!copies)throw Error("Duplicate the current level before saving changes.");
  copies.copy=structuredClone(level);
  storage.setItem(levelCopiesKey,JSON.stringify(copies));
  return copies;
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
  return {format:data.format,version:1,settings:parsed,models:models.map(m=>seedFixedGrateReference(m,parsed)),scene};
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
  const prior=el("level-copy-prior-export");
  if(prior){
    try{prior.hidden=!readLevelCopies(localStorage)?.priorCopy}catch{prior.hidden=true}
    prior.onclick=()=>{
      try{const old=readLevelCopies(localStorage)?.priorCopy;if(!old)throw Error("No earlier Level 2 saved.");download(validate(structuredClone(old)),"level-2-before-crossroads.json")}
      catch(error){status.textContent=error.message}
    };
  }
  const copyStatus=el("level-copy-status");
  const copyError=error=>{copyStatus.textContent=error.message};
  async function openCopy(which){
    try{
      await ready;
      let copies=readLevelCopies(localStorage);
      if(!copies){
        if(which==="original")throw Error("Duplicate the current level first to preserve its exact snapshot.");
        // The repository supplies a Level 2 from the shipped map; a live
        // editor can alternatively duplicate its currently loaded release.
        const response=await fetch("./levels/level-2.json",{cache:"no-store"});
        if(!response.ok)throw Error("Could not load the bundled Level 2.");
        const bundled=validate(await response.json());
        await checkAssets(bundled.models);
        if(!confirm("Open bundled Level 2? A snapshot of your current level will be preserved."))return;
        copies=duplicateLevel(localStorage,validate(snapshot()));
        copies=saveLevelCopy(localStorage,bundled);
      }else if(!confirm("Open "+(which==="original"?"the preserved Level 1":"Level 2")+"? The current layout will be backed up and the editor restarted."))return;
      const level=validate(structuredClone(copies[which]));
      await checkAssets(level.models);
      installLevel(localStorage,level,validate(snapshot()));
      if(onImported)onImported();else location.reload();
    }catch(error){copyError(error)}
  }
  el("level-duplicate").onclick=async()=>{
    try{
      await ready;
      const level=validate(snapshot());
      duplicateLevel(localStorage,level);
      copyStatus.textContent="Level 1 preserved; Level 2 created with "+level.models.length+" placed objects. Open Level 2 to edit its copy.";
    }catch(error){copyError(error)}
  };
  el("level-copy-open").onclick=()=>openCopy("copy");
  el("level-original-open").onclick=()=>openCopy("original");
  el("level-copy-save").onclick=async()=>{
    try{
      await ready;
      if(!confirm("Save the current layout and settings to Level 2? The preserved Level 1 remains unchanged."))return;
      saveLevelCopy(localStorage,validate(snapshot()));
      copyStatus.textContent="Level 2 saved on this device. Level 1 remains unchanged.";
    }catch(error){copyError(error)}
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
