import {isGrate,grateBoxUnits} from "./blueprint-transforms.js?v=3512bae4e977";
import {resizeGrateLayout} from "./crossroads.js?v=1ee304677f2b";

// This is the actual editor path, deliberately independent of corner-mark
// visibility or whether the model is a moving hatch, walkway or separate pad.
export function resizeEditorGrates(models,settings,mapSize,mapDepth,value,measure,apply){
  const grates=models.filter(m=>isGrate(m.userData.placedModelKey)&&m.userData.visual);
  const previous={...settings,mapSize,mapDepth},before=grates.map(m=>{
    const d=m.userData,scale=d.visual.scale,world=measure(m),units=grateBoxUnits(settings);
    const cells=d.dropCells??(d.boxColumns&&d.boxRows?[d.boxColumns*units,d.boxRows*units]:d.adjustment?.cells);
    return {...world,cells,pitch:d.gratePitch*Math.min(scale.x,scale.z)};
  });
  const level={settings:{...previous,grateSize:value},models:grates.map(m=>({key:m.userData.placedModelKey,x:m.position.x,z:m.position.z,adjustment:m.userData.adjustment}))};
  resizeGrateLayout(level,previous,before);
  settings.grateSize=level.settings.grateSize;
  const factor=settings.grateSize/(previous.grateSize??1);
  // Commit every position/reference first, then regenerate every mesh in the
  // same event before other editor refresh work or join reconstruction runs.
  grates.forEach((model,i)=>{
    const record=level.models[i];model.position.x=record.x;model.position.z=record.z;model.userData.adjustment=record.adjustment;
  });
  for(const model of grates)apply(model);
  const after=grates.map(measure);
  const pivot=before.find(p=>p.shaft)??{x:0,z:0};
  const verified=after.filter((p,i)=>Math.abs(p.hx-before[i].hx*factor)<1e-4&&Math.abs(p.hz-before[i].hz*factor)<1e-4&&
    Math.abs(p.x-(pivot.x+(before[i].x-pivot.x)*factor))<1e-4&&Math.abs(p.z-(pivot.z+(before[i].z-pivot.z)*factor))<1e-4&&Math.abs(p.rotation-before[i].rotation)<1e-5).length;
  return {total:grates.length,verified,factor,size:settings.grateSize,limited:Math.abs(settings.grateSize-value)>1e-6};
}
