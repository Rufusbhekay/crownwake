import * as THREE from "./vendor/three.module.js";

// Cool blue-grey steel, bright ribs and small yellow angle marks from the
// approved reference. Marks are cosmetic, never part of the floor cutout.
export const GRATE_STEEL=0x7999b8;
export const GRATE_RIM=0x417da4;
export const GRATE_CORNER_COLOUR=0xffbd22;
export const GRATE_METALNESS=.35;
export const GRATE_ROUGHNESS=.46;
export const GRATE_FINISH_VERSION=2;
export function upgradeGrateFinish(settings,source=settings){
  if(source?.grateFinishVersion!==GRATE_FINISH_VERSION){
    if(source?.grateFinishVersion!==1||source.grateColor===0x91a3af)settings.grateColor=GRATE_STEEL;
    if(source?.grateFinishVersion!==1||source.grateEdgeColor===0x748692)settings.grateEdgeColor=GRATE_RIM;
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
export function grateCornerGeometry(hx,hz,frameX=.32,frameZ=.32){
  const positions=[];
  const w=Math.min(hx*.23,frameX*.89),d=Math.min(hz*.23,frameZ*.89);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const point=(x,z)=>[sx*(hx-x*w),0,sz*(hz-z*d)];
    const outline=[point(0,.56),point(.56,0),point(2.65,0),point(.88,.88),point(0,2.65)];
    for(const i of [0,1,4])positions.push(...outline[3],...outline[i],...outline[(i+1)%5]);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.computeVertexNormals();return geo;
}

// One batch for the navy outline, bevel glints and recessed hex fasteners.
export function grateTrimGeometry(hx,hz,width,sx=1,sz=1){
  const points=[],colours=[];
  function triangle(a,b,c,hex){
    points.push(...a,...b,...c);
    const colour=new THREE.Color(hex);
    for(let i=0;i<3;i++)colours.push(colour.r,colour.g,colour.b);
  }
  function strip(from,to,y,hex){
    const loop=k=>{
      const x=hx-k*width,z=hz-k*width,cut=width*(.55-.5*k);
      return [[x-cut,y,z],[-x+cut,y,z],[-x,y,z-cut],[-x,y,-z+cut],
        [-x+cut,y,-z],[x-cut,y,-z],[x,y,-z+cut],[x,y,z-cut]];
    };
    const a=loop(from),b=loop(to);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      triangle(a[i],a[j],b[i],hex);triangle(b[i],a[j],b[j],hex);
    }
  }
  if(width>0){
    for(const x of [-hx,hx])for(const z of [-hz,hz]){
      const cut=width*.55;
      triangle([x,.004,z],[x-Math.sign(x)*cut,.004,z],[x,.004,z-Math.sign(z)*cut],0x10233f);
    }
    strip(0,.105,.004,0x10233f);
    strip(.105,.17,.004,0x9cdaff);
    strip(.895,1,.004,0x1a3554);
    // Sparse paint chips along the long edges, inside the outer outline.
    for(const [u,side,size] of [[-.46,1,.48],[.32,1,.65],[.37,-1,.55],[-.6,-1,.28]]){
      const length=Math.min(width*size,hx*.085);
      const a=[hx*u-length,.006,side*(hz-width*.12)];
      const b=[hx*u+length,.006,side*(hz-width*.12)];
      const tip=[hx*u+length*.4,.006,side*(hz-width*.39)];
      triangle(a,b,tip,0xc2cbd1);
    }
    const r=width*.205*Math.min(sx,sz);
    for(const [x,z] of [[hx-width/2,0],[-hx+width/2,0],[0,hz-width/2],[0,-hz+width/2]]){
      const at=(i,k,y)=>[x+Math.cos(i*Math.PI/3)*r*k/sx,y,z+Math.sin(i*Math.PI/3)*r*k/sz];
      for(let i=0;i<6;i++){
        const a=at(i,1,.005),b=at(i+1,1,.005),c=at(i,.64,.023),d=at(i+1,.64,.023);
        const edge=i<3?0x17243a:0x506882;
        triangle(a,b,c,edge);triangle(c,b,d,edge);triangle(c,d,[x,.024,z],i<3?0xb3bcc7:0xede9df);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colours,3));
  geo.scale(1,.1,1); // Keep the outer lip level with the floor cut.
  return geo;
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
