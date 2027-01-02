import {DECAL,validDecal} from "./floor-decals.js?v=26ad2d77d974";
import * as THREE from "./vendor/three.module.js";
import {GRATE_BASE_CELLS,panelSize} from "./grate-metrics.js?v=45214226e7ed";
import { COIN_CRATE_KEY, HEALTH_KEY, SHIELD_KEY, INVINCIBLE_KEY, ENERGY_KEY, TALL_KEY, COIN_KEY } from "./pickup-blueprints.js?v=757c5a9049fe";

import { BOMB_KEY } from "./bomb-blueprint.js?v=67a30a02ab58";

export const GRATE_KEY="builtin:gunmetal-grate";
export const STRAIGHT_GRATE_KEY="builtin:straight-grate";
export const HINGED_KEY="builtin:hinged-grate";
export const DROP_GRATE_KEY="builtin:drop-grate";
export const FIXED_GRATE_KEY="builtin:fixed-grate";
export const isGrate=key=>key===DROP_GRATE_KEY||key===FIXED_GRATE_KEY||key===HINGED_KEY||key===GRATE_KEY||key===STRAIGHT_GRATE_KEY;
export const axes=["X","Y","Z"];
export const transformDefaults={},transformBounds={};
export function transformType(data){
  if(data.dynamitePickup||data.armedDynamite)return null;
  if(data.placedModelKey===DECAL||isGrate(data.placedModelKey))return null;
  if(data.placedModelKey===ENERGY_KEY)return "energy";
  if(data.placedModelKey===BOMB_KEY)return "bomb";
  if(data.placedModelKey===COIN_KEY)return "coin";
  if(!data.interactable&&data.placedModelKey?.startsWith("imported:"))return null;
  return (data.placedModelKey===HEALTH_KEY||data.placedModelKey===SHIELD_KEY||data.placedModelKey===INVINCIBLE_KEY)?"health":data.placedModelKey===TALL_KEY?"tall":"square";
}

// Clamp the common factor once so an axis hitting its limit never changes the proportions.
export function scaleAxes(start,index,value,min,max,locked){
  const clamp=THREE.MathUtils.clamp;
  if(!locked)return start.map((v,i)=>i===index?clamp(value,min,max):v);
  const factor=clamp(value/start[index],min/Math.min(...start),max/Math.max(...start));
  return start.map(v=>clamp(v*factor,min,max));
}

const legacySizes={energy:"energySize",bomb:"bombSize",square:"lootBoxSize",tall:"tallSize",health:"healthSize",coin:"coinSize"};
for(const type of Object.keys(legacySizes)){
  for(const axis of axes){
    transformDefaults[type+"Size"+axis]=6;
    transformDefaults[type+"Rotation"+axis]=0;
    transformBounds[type+"Size"+axis]=[type==="coin"?.1:1,12];
    transformBounds[type+"Rotation"+axis]=[-180,180];
  }
}

export function migrateSizes(stored,saved){
  for(const [type,key] of Object.entries(legacySizes)){
    const value=saved[key]??(type==="tall"?saved.lootBoxSize:undefined);
    if(!Number.isFinite(value))continue;
    for(const axis of axes){
      const field=type+"Size"+axis;
      if(saved[field]===undefined)stored[field]=value;
    }
  }
}

// A placement stores only the edits made with its gizmo. Blueprint defaults
// still apply to every copy, including placements saved before these controls.
export const grateCells={min:6,max:192,initial:GRATE_BASE_CELLS};
export function grateBoxUnits(settings){return THREE.MathUtils.clamp(Math.round(settings.grateBoxSize??8),4,12)}
export function snapGrateCount(value,units){
  return units*THREE.MathUtils.clamp(Math.round(value/units),Math.ceil(grateCells.min/units),Math.floor(grateCells.max/units));
}
export function snappedGrateCells(settings,cells){
  const units=grateBoxUnits(settings);
  return (cells??[grateCells.initial,grateCells.initial]).map(n=>snapGrateCount(n,units));
}
export function dropCellCounts(settings,adjustment){
  const reference=adjustment?.cellReferenceSize??1;
  return (adjustment?.cells??[grateCells.initial,grateCells.initial]).map((n,i)=>{
    const factor=(settings.grateSize??1)/reference*(adjustment?.scale?.[2*i]??1);
    return adjustment?.boxSnap?snapGrateCount(n*factor,grateBoxUnits(settings)):THREE.MathUtils.clamp(Math.round(n*factor),grateCells.min,grateCells.max);
  });
}
// Old fixed grates were exempt from the master scale. Capture the size at
// which they were authored once, so updating an existing level never jumps.
export function seedFixedGrateReference(record,settings){
  if(record?.key!==FIXED_GRATE_KEY||record.adjustment?.cellReferenceSize!==undefined)return record;
  const size=settings?.grateSize??1;
  if(!Number.isFinite(size)||size<.1||size>8)return record;
  return {...record,adjustment:{...record.adjustment,cells:record.adjustment?.cells??[grateCells.initial,grateCells.initial],cellReferenceSize:size}};
}
export function fixedGrateScale(settings,adjustment){
  return (settings.grateSize??1)/(adjustment?.cellReferenceSize??1);
}
// Narrow independent pads have only one bay across. Quantizing each axis
// separately makes that axis sit at one bay for half the slider range, then
// jump. Keep the authored aspect and add complete repetitions of the lattice,
// with a uniform fractional adjustment between repetitions (never stretch
// cells along one axis). Larger panels retain their existing whole-box growth.
export function fixedGrateLayout(settings,adjustment){
  const cells=dropCellCounts(settings,adjustment);
  if(!adjustment?.boxSnap)return {cells,scale:fixedGrateScale(settings,adjustment)};
  const units=grateBoxUnits(settings),ref=adjustment.cellReferenceSize??1;
  const original=dropCellCounts({...settings,grateSize:ref},adjustment);
  if(Math.min(...original)>units||adjustment.gemShaft)return {cells,scale:1};
  const ratio=(settings.grateSize??1)/ref;
  const repeat=Math.max(1,Math.min(Math.floor(grateCells.max/Math.max(...original)),Math.round(ratio)));
  const full=original.map(n=>n*repeat);
  const width=settings.grateFrameWidth??.32,gap=width?(settings.grateGap??.09):0;
  const shorter=counts=>{const p=panelSize(width,gap,...counts,true,units);return Math.min(p.hx,p.hz)};
  const margin=panelSize(width,gap,0,0,true,units).hx;
  const target=ratio<1?ratio*shorter(original):margin+ratio*(shorter(original)-margin);
  // Account for the fixed frame margin as well, so adding a bay can never
  // make the narrow side shrink. At the authored size the factor is exactly 1.
  return {cells:full,scale:target/shorter(full)};
}
export function readAdjustment(value){
  if(!value)return;
  const {scale,rotation,cells}=value,adjustment={};
  if(value.boxSnap===true)adjustment.boxSnap=true;
  if(value.gemShaft===true)adjustment.gemShaft=true;
  if(validDecal(value.decal))adjustment.decal={...value.decal};
  if(Number.isInteger(value.openings)&&value.openings>=0&&value.openings<=2304)adjustment.openings=value.openings;
  if(Number.isInteger(value.openingSeed)&&value.openingSeed>0&&value.openingSeed<=0x7fffffff)adjustment.openingSeed=value.openingSeed;
  if(Array.isArray(cells)&&cells.length===2&&cells.every(n=>Number.isInteger(n)&&n>=grateCells.min&&n<=grateCells.max))
    adjustment.cells=cells;
  if(adjustment.cells&&Number.isFinite(value.cellReferenceSize)&&value.cellReferenceSize>=.1&&value.cellReferenceSize<=8)
    adjustment.cellReferenceSize=value.cellReferenceSize;
  if(Array.isArray(scale)&&scale.length===3&&scale.every(n=>Number.isFinite(n)&&n>=1/6&&n<=2))
    adjustment.scale=scale;
  if(Array.isArray(rotation)&&rotation.length===4&&rotation.every(Number.isFinite)&&Math.abs(Math.hypot(...rotation)-1)<.001)
    adjustment.rotation=rotation;
  return adjustment;
}

// The outer group stays aligned to the ground for collision, health bars and bounce.
export function applyModelTransform(model,settings){
  const data=model.userData;
  const type=transformType(data);
  const visual=data.visual;
  const adjustment=data.adjustment;
  // V2 is modelled at four tiles wide. Keep the top flush as depth changes.
  const grate=isGrate(data.placedModelKey);
  const drop=data.placedModelKey===DROP_GRATE_KEY&&data.updateGrate;
  const snap=!!(adjustment?.boxSnap&&data.updateGrate),fixedSnap=snap&&!drop;
  const fixedLayout=fixedSnap&&data.placedModelKey===FIXED_GRATE_KEY?fixedGrateLayout(settings,adjustment):null;
  let cells=adjustment?.cells;
  if(drop||fixedSnap){
    cells=fixedLayout?.cells??dropCellCounts(settings,adjustment);
    data.dropCells=cells;
    data.cellReferenceSize=settings.grateSize??1;
  }else{delete data.dropCells;delete data.cellReferenceSize}
  if(data.updateGrate)data.cellReferenceSize=settings.grateSize??1;
  if(data.updateGrate)data.grateBoxUnits=grateBoxUnits(settings);
  const scale=axes.map((axis,i)=>{
    if(drop||fixedSnap)return i===1?(adjustment?.scale?.[1]??1):(fixedLayout?.scale??1);
    if(data.dynamitePickup||data.armedDynamite)return settings.dynamiteSize*(adjustment?.scale?.[i]??1);
    const base=data.placedModelKey===FIXED_GRATE_KEY?(axis==="Y"?1:fixedGrateScale(settings,adjustment)):grate?(settings.grateSize??1)*(axis==="Y"&&!data.updateGrate?settings.grateDepth:1)
      :type?settings[type+"Size"+axis]/6:1;
    const footprint=axis==="X"?settings.cartonWidth:settings.cartonLength;
    if(data.placedModelKey===COIN_CRATE_KEY&&axis==="Y")return base*(settings.cartonHeight??100)/100*(adjustment?.scale?.[i]??1);
    const crateScale=data.placedModelKey===COIN_CRATE_KEY&&axis!=="Y"
      ?(settings.coinCrateSize??100)*(footprint??100)/10000:1;
    return base*crateScale*(adjustment?.scale?.[i]??1);
  });
  // One master vertical scale for every grate. Keep its X/Z footprint and
  // independently authored frame and bar depths unchanged.
  if(grate)scale[1]*=settings.grateHeight??1;
  const rotation=axes.map(axis=>type?THREE.MathUtils.degToRad(settings[type+"Rotation"+axis]):0);
  const thickness=type==="coin"?(settings.coinThickness??1):1;
  const parts=data.updateGrate?[settings.grateFrameWidth,settings.grateGap,settings.grateFrameDepth,settings.grateDepth,settings.grateCellSize,settings.grateBoxSize,settings.grateBoxEdgeThickness,cells,adjustment?.openings,adjustment?.openingSeed,snap,adjustment?.gemShaft,adjustment?.gemShaft?settings.gemShaftDepth:0,adjustment?.gemShaft?settings.gemShaftSize:0,adjustment?.gemShaft?settings.gemShaftRim:0].join(","):"";
  const signature=parts+":"+scale.join(",")+":"+rotation.join(",")+":"+(adjustment?.rotation??[]).join(",")+":"+thickness;
  if(data.transformSignature===signature)return false;
  if(data.updateGrate)Object.assign(data,data.updateGrate(settings,cells,adjustment?.openings,adjustment?.openingSeed,scale,snap,adjustment?.gemShaft===true));
  if(data.coinThicknessNode)data.coinThicknessNode.scale.y=data.coinThicknessBase*thickness;
  const bounce=visual.parent,stretch=bounce.scale.y,spin=bounce.rotation.y,lift=bounce.position.y;
  bounce.position.y=0;
  bounce.rotation.y=0;
  bounce.scale.y=1;
  visual.scale.set(...scale);
  visual.rotation.set(...rotation);
  if(adjustment?.rotation)visual.quaternion.premultiply(new THREE.Quaternion().fromArray(adjustment.rotation));
  if((grate||data.placedModelKey===DECAL)&&adjustment?.rotation){
    const yaw=new THREE.Euler().setFromQuaternion(visual.quaternion,"YXZ").y;
    visual.rotation.set(0,yaw,0);
  }
  data.hinge?.pose(0);
  visual.position.set(0,0,0);
  model.updateWorldMatrix(true,true);
  const box=new THREE.Box3().setFromObject(data.cartonBody??data.hinge?.frame??visual,true);
  const center=box.getCenter(new THREE.Vector3());
  visual.position.set(model.position.x-center.x,model.position.y-(grate?box.max.y:box.min.y),model.position.z-center.z);
  bounce.scale.y=stretch;
  bounce.rotation.y=spin;
  bounce.position.y=lift;
  data.visualSize=box.getSize(new THREE.Vector3());
  data.transformSignature=signature;
  return true;
}
