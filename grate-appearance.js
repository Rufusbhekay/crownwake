import * as THREE from "./vendor/three.module.js";

// Cool blue-grey steel, bright ribs and small yellow angle marks from the
// approved reference. Marks are cosmetic, never part of the floor cutout.
export const GRATE_STEEL=0x91a3af;
export const GRATE_RIM=0x748692;
export const GRATE_CORNER_COLOUR=0xf4c445;
export const GRATE_METALNESS=.48;
export const GRATE_ROUGHNESS=.36;
export const GRATE_FINISH_VERSION=1;
export function upgradeGrateFinish(settings,source=settings){
  if(source?.grateFinishVersion!==GRATE_FINISH_VERSION){
    settings.grateColor=GRATE_STEEL;
    settings.grateEdgeColor=GRATE_RIM;
    settings.grateFinishVersion=GRATE_FINISH_VERSION;
  }
  if(typeof source?.grateCornerMarks!=="boolean")settings.grateCornerMarks=true;
  return settings;
}
// Eight flush segments, meeting in four small L angles. No full yellow
// perimeter; clamp line width and length to the smaller panel dimension.
export function grateCornerSegments(hx,hz){
  const short=Math.min(hx,hz),width=Math.min(.13,short*.07);
  const length=Math.min(short*.45,1.65),out=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    out.push([sx*(hx-length/2),sz*(hz-width/2),length,width]);
    out.push([sx*(hx-width/2),sz*(hz-length/2),width,length]);
  }
  return out;
}
export function grateCornerGeometry(hx,hz){
  const positions=[];
  for(const [x,z,w,d] of grateCornerSegments(hx,hz)){
    const a=[x-w/2,0,z-d/2],b=[x+w/2,0,z-d/2],c=[x+w/2,0,z+d/2],e=[x-w/2,0,z+d/2];
    for(const p of [a,e,c,a,c,b])positions.push(...p);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.computeVertexNormals();return geo;
}

// One per-device preference is shared by every grate and both level views.
// The blueprint value remains the default for devices without a preference.
export function grateCornerPreference(storage,fallback=true){
  try{const value=storage?.getItem("crownwake.grateCornerMarks");if(value==="true"||value==="false")return value==="true"}catch{}
  return fallback!==false;
}
export function saveGrateCornerPreference(storage,enabled){
  try{storage?.setItem("crownwake.grateCornerMarks",String(!!enabled))}catch{}
}
