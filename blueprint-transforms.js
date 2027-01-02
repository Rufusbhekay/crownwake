import {DECAL,validDecal} from "./floor-decals.js?v=26ad2d77d974";
import * as THREE from "./vendor/three.module.js";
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
export const grateCells={min:6,max:192,initial:24};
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
    const factor=settings.grateSize/reference*(adjustment?.scale?.[2*i]??1);
    return adjustment?.boxSnap?snapGrateCount(n*factor,grateBoxUnits(settings)):THREE.MathUtils.clamp(Math.round(n*factor),grateCells.min,grateCells.max);
  });
}
// A layout resize retains the authored footprint, and regenerates its
// internal lattice to fit complete square bays. No X/Z mesh stretching.
export function grateLayoutSpec(settings,adjustment){
  if(!Number.isFinite(adjustment?.layoutSize)||adjustment.layoutSize<=0||!adjustment.cells)return null;
  const factor=(settings.grateSize??1)/adjustment.layoutSize,units=grateBoxUnits(settings);
  const baseCells=adjustment.boxSnap?snappedGrateCells(settings,adjustment.cells):adjustment.cells;
  const baseWhole=!!adjustment.boxSnap;
  const minimum=units*Math.ceil(grateCells.min/units);
  // Add 20% more cells per unit of layout growth, without changing the
  // starting lattice density or remapping the panel's outer footprint.
  const densityGrowth=factor>1?1+(factor-1)*1.2:factor;
  const pitchScale=Math.abs(factor-1)<1e-8?1:Math.min(factor/densityGrowth,factor*Math.min(...baseCells)/minimum);
  const cells=baseCells.map(n=>units*Math.max(Math.ceil(grateCells.min/units),Math.min(Math.floor(grateCells.max/units),Math.floor(n*factor/pitchScale/units+1e-7))));
  return {factor,baseCells,baseWhole,pitchScale,cells:Math.abs(factor-1)<1e-8?baseCells:cells,whole:baseWhole,footprint:adjustment.layoutFootprint,basePitch:adjustment.layoutPitch};
}
// Snapshot the actual count at the old slider value exactly once. References
// saved by past versions remain readable but do not resize fixed pads twice.
export function seedGrateLayout(record,settings,live=null){
  if(![FIXED_GRATE_KEY,DROP_GRATE_KEY,STRAIGHT_GRATE_KEY].includes(record.key))return record;
  const adj=readAdjustment(record.adjustment)??{},size=settings.grateSize??1;
  if(live&&live.footprint?.every(n=>Number.isFinite(n)&&n>0)){
    // The editor's existing meshes are authoritative. Migrate each actual
    // visible panel, even when its saved count/reference comes from an older
    // version, and do not infer its outer size from the central grate.
    const expected=adj.layoutFootprint?.map(n=>n*size/(adj.layoutSize??size));
    if(expected&&expected.every((n,i)=>Math.abs(n-live.footprint[i])<1e-5))return record;
    const cells=snappedGrateCells(settings,live.cells??adj.cells);
    return {...record,adjustment:{...adj,cells,boxSnap:true,layoutSize:size,layoutFootprint:live.footprint.slice(),layoutPitch:live.pitch>0?live.pitch:.28,scale:[1,adj.scale?.[1]??1,1]}};
  }
  if(adj.layoutSize)return record;
  const cells=record.key===DROP_GRATE_KEY?dropCellCounts({...settings,grateSize:size},adj):adj.boxSnap?snappedGrateCells(settings,adj.cells):adj.cells??[grateCells.initial,grateCells.initial];
  return {...record,adjustment:{...adj,cells,layoutSize:size,...(record.key===DROP_GRATE_KEY||adj.boxSnap?{scale:[1,adj.scale?.[1]??1,1]}:{})}};
}
export function clearGrateLayoutReference(adjustment){
  if(!adjustment)return;
  delete adjustment.layoutSize;
  delete adjustment.layoutFootprint;
  delete adjustment.layoutPitch;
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
  if(adjustment.cells&&Number.isFinite(value.layoutSize)&&value.layoutSize>=.1&&value.layoutSize<=8)adjustment.layoutSize=value.layoutSize;
  if(adjustment.layoutSize&&Array.isArray(value.layoutFootprint)&&value.layoutFootprint.length===2&&value.layoutFootprint.every(n=>Number.isFinite(n)&&n>0&&n<10000))adjustment.layoutFootprint=value.layoutFootprint.slice();
  if(adjustment.layoutSize&&Number.isFinite(value.layoutPitch)&&value.layoutPitch>0&&value.layoutPitch<100)adjustment.layoutPitch=value.layoutPitch;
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
  const layout=data.updateGrate&&[FIXED_GRATE_KEY,DROP_GRATE_KEY,STRAIGHT_GRATE_KEY].includes(data.placedModelKey)?grateLayoutSpec(settings,adjustment):null;
  const snap=!!((layout?.whole??adjustment?.boxSnap)&&data.updateGrate),fixedSnap=snap&&!drop;
  let cells=adjustment?.cells;
  if(drop||fixedSnap||layout){
    cells=layout?.cells??(drop?dropCellCounts(settings,adjustment):snappedGrateCells(settings,adjustment?.cells));
    data.dropCells=cells;
    data.cellReferenceSize=drop?settings.grateSize:1;
  }else{delete data.dropCells;delete data.cellReferenceSize}
  if(data.updateGrate)data.grateBoxUnits=grateBoxUnits(settings);
  const scale=axes.map((axis,i)=>{
    if(drop||fixedSnap)return i===1?(adjustment?.scale?.[1]??1):1;
    if(data.dynamitePickup||data.armedDynamite)return settings.dynamiteSize*(adjustment?.scale?.[i]??1);
    const base=data.placedModelKey===FIXED_GRATE_KEY?1:grate?settings.grateSize*(axis==="Y"&&!data.updateGrate?settings.grateDepth:1)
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
  const parts=data.updateGrate?[layout?.factor,layout?.baseCells,layout?.pitchScale,layout?.footprint,layout?.basePitch,settings.grateSeamless,settings.grateFrameWidth,settings.grateGap,settings.grateFrameDepth,settings.grateDepth,settings.grateCellSize,settings.grateBoxSize,settings.grateBoxEdgeThickness,cells,adjustment?.openings,adjustment?.openingSeed,snap,adjustment?.gemShaft,adjustment?.gemShaft?settings.gemShaftDepth:0,adjustment?.gemShaft?settings.gemShaftSize:0,adjustment?.gemShaft?settings.gemShaftRim:0].join(","):"";
  const signature=parts+":"+scale.join(",")+":"+rotation.join(",")+":"+(adjustment?.rotation??[]).join(",")+":"+thickness;
  if(data.transformSignature===signature)return false;
  if(data.updateGrate)Object.assign(data,data.updateGrate(settings,cells,adjustment?.openings,adjustment?.openingSeed,scale,snap,adjustment?.gemShaft===true,layout));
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
  if(box.isEmpty())box.setFromObject(visual,true);
  const center=box.getCenter(new THREE.Vector3());
  // Procedural grates are authored around their placement origin. A T-join
  // removes some perimeter rails, so the remaining frame's bounding-box
  // centre is NOT the centre of the panel. Never translate its lattice.
  const proceduralGrate=grate&&!!data.updateGrate;
  visual.position.set(proceduralGrate?0:model.position.x-center.x,box.isEmpty()?0:model.position.y-(grate?box.max.y:box.min.y),proceduralGrate?0:model.position.z-center.z);
  bounce.scale.y=stretch;
  bounce.rotation.y=spin;
  bounce.position.y=lift;
  data.visualSize=box.getSize(new THREE.Vector3());
  data.transformSignature=signature;
  return true;
}
