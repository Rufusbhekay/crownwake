import * as THREE from "./vendor/three.module.js";

// Bright galvanized steel and matching corner straps from the
// approved reference. Marks are cosmetic, never part of the floor cutout.
export const GRATE_STEEL=0xf3f5f7;
export const GRATE_RIM=0xfcfcff;
export const defaultGrateGapColour=(rim=GRATE_RIM)=>new THREE.Color(rim).multiplyScalar(.32).getHex();
export const GRATE_GAP=defaultGrateGapColour();
export const GRATE_CORNER_COLOUR=0xfafafa;
export const GRATE_METALNESS=.34;
export const GRATE_ROUGHNESS=.43;
// A rib smaller than the framebuffer pixel footprint has unstable geometric
// coverage even with MSAA. Preserve the exact authored finish at close range,
// but progressively reduce the fine ribs' contrast and specular glints as
// they become subpixel. Never apply this to frames or hinge rails.
const GRATE_MIN_DETAIL=.35,GRATE_FULL_DETAIL=1.6;
export function grateDetailVisibility(width,pixelFootprint){
  if(!(width>0))return 1;
  const p=width/Math.max(pixelFootprint,1e-6);
  const t=Math.max(0,Math.min(1,(p*p-GRATE_MIN_DETAIL**2)/(GRATE_FULL_DETAIL**2-GRATE_MIN_DETAIL**2)));
  return t*t*(3-2*t);
}
export function softenGrateDetail(material){
  // This is a single opaque MeshStandardMaterial pass. No extra mesh,
  // post-processing, texture lookup, frame callback or per-frame JS work.
  material.customProgramCacheKey=()=>"grate-minification-v1";
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nattribute float grateDetailWidth;\nvarying float vGrateDetailWidth;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvGrateDetailWidth = grateDetailWidth;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\nvarying float vGrateDetailWidth;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        // Squared view-space derivatives estimate the actual framebuffer's
        // world-units-per-pixel, including camera angle, zoom and pixel ratio.
        vec3 grateDx = dFdx(vViewPosition), grateDy = dFdy(vViewPosition);
        float gratePixelArea = max(max(dot(grateDx,grateDx),dot(grateDy,grateDy)),1e-12);
        float grateDetail = vGrateDetailWidth <= 0.0 ? 1.0 : smoothstep(${GRATE_MIN_DETAIL**2},${GRATE_FULL_DETAIL**2},vGrateDetailWidth*vGrateDetailWidth/gratePixelArea);
        diffuseColor.rgb *= mix(0.48,1.0,grateDetail);`)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor = mix(max(roughnessFactor,0.88),roughnessFactor,grateDetail);");
  };
  return material;
}
export const GRATE_FINISH_VERSION=3;
export function upgradeGrateFinish(settings,source=settings){
  if(source?.grateFinishVersion!==GRATE_FINISH_VERSION){
    if(!source?.grateFinishVersion||[0x91a3af,0x7999b8].includes(source.grateColor))settings.grateColor=GRATE_STEEL;
    if(!source?.grateFinishVersion||[0x748692,0x417da4].includes(source.grateEdgeColor))settings.grateEdgeColor=GRATE_RIM;
    settings.grateFinishVersion=GRATE_FINISH_VERSION;
  }
  if(source?.grateGapColor===undefined)settings.grateGapColor=defaultGrateGapColour(settings.grateEdgeColor);
  if(typeof source?.grateCornerMarks!=="boolean")settings.grateCornerMarks=true;
  if(source?.grateCornerColor===undefined)settings.grateCornerColor=GRATE_CORNER_COLOUR;
  return settings;
}
// Eight flush segments, meeting in four small L angles. No full painted
// perimeter; clamp line width and length to the smaller panel dimension.
export function grateCornerSegments(hx,hz,turns=[]){
  const short=Math.min(hx,hz),width=Math.min(.065,short*.045);
  const length=Math.min(short*.32,.58),out=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const turn=turns[2*Number(sx>0)+Number(sz>0)];
    if(turn===3)continue;
    // Carry the outward arm one strap width back to meet the other leg.
    const xTurn=turn===2,zTurn=turn===1;
    const xMid=xTurn?hx+(length-width)/2:hx-length/2;
    const zMid=zTurn?hz+(length-width)/2:hz-length/2;
    out.push([sx*xMid,sz*(hz+(xTurn?1:-1)*width/2),length+(xTurn?width:0),width]);
    out.push([sx*(hx+(zTurn?1:-1)*width/2),sz*zMid,width,length+(zTurn?width:0)]);
  }
  return out;
}
export function grateCornerGeometry(hx,hz,turns){
  const positions=[];
  for(const [x,z,w,d] of grateCornerSegments(hx,hz,turns)){
    const a=[x-w/2,0,z-d/2],b=[x+w/2,0,z-d/2],c=[x+w/2,0,z+d/2],e=[x-w/2,0,z+d/2];
    for(const p of [a,e,c,a,c,b])positions.push(...p);
    // Short turned-in fastening tabs at the ends of the silver straps.
    const alongX=w>d,side=Math.min(w,d);
    const tx=alongX?x*.98:x+(Math.abs(x)>hx?1:-1)*Math.sign(x)*side;
    const tz=alongX?z+(Math.abs(z)>hz?1:-1)*Math.sign(z)*side:z*.98;
    const u=side*(alongX ? .52:.65),v=side*(alongX ? .65:.52);
    const tab=[[tx-u,.002,tz-v],[tx-u,.002,tz+v],[tx+u,.002,tz+v],[tx+u,.002,tz-v]];
    for(const i of [0,1,2,0,2,3])positions.push(...tab[i]);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.computeVertexNormals();return geo;
}

// Keep both sets of L-shaped highlights in the same render mesh. The
// vertex colour range separates the central shaft from the outer outline.
export function tintGrateHighlights(geometry,settings={}){
  const positions=geometry.getAttribute("position");
  if(!positions)return;
  const shaftStart=geometry.userData.shaftStart??positions.count;
  const outer=new THREE.Color(settings.grateCornerColor??GRATE_CORNER_COLOUR);
  const inner=new THREE.Color(settings.gemShaftCornerColor??settings.grateCornerColor??GRATE_CORNER_COLOUR);
  let colours=geometry.getAttribute("color");
  if(!colours){
    colours=new THREE.Float32BufferAttribute(new Float32Array(positions.count*3),3);
    geometry.setAttribute("color",colours);
  }
  for(let i=0;i<positions.count;i++){
    const c=i<shaftStart?outer:inner;
    colours.setXYZ(i,c.r,c.g,c.b);
  }
  colours.needsUpdate=true;
}
export function grateHighlightGeometry(hx,hz,turns,shaft=0,settings={}){
  let geometry=grateCornerGeometry(hx,hz,turns);
  const outer=geometry.getAttribute("position");
  const shaftStart=outer.count;
  if(shaft>0){
    const inner=grateCornerGeometry(shaft,shaft,[]);
    const merged=new Float32Array(outer.array.length+inner.attributes.position.array.length);
    merged.set(outer.array);merged.set(inner.attributes.position.array,outer.array.length);
    geometry.dispose();inner.dispose();
    geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(merged,3));
    geometry.computeVertexNormals();
  }
  geometry.userData.shaftStart=shaftStart;
  tintGrateHighlights(geometry,settings);
  return geometry;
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
