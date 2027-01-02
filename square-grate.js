import {exposedEdges,joinedLattice} from "./grate-joints.js?v=5e2e90cdd664";
import {GRATE_FINISH_VERSION,GRATE_STEEL,GRATE_RIM,GRATE_GAP,GRATE_CORNER_COLOUR,defaultGrateGapColour,GRATE_METALNESS,GRATE_ROUGHNESS,softenGrateDetail} from "./grate-appearance.js?v=d596a066f286";
import {gemDefaults} from "./gem-pickup.js?v=691eb46929a7";
import {GRATE_HALF} from "./grate-floor.js?v=37112a7dffcd";

import * as THREE from "./vendor/three.module.js";
import {grateCells,grateBoxUnits,snappedGrateCells} from "./blueprint-transforms.js?v=3512bae4e977";

// V3 panel dimensions before the Blender inset. Repeat ribs at the original pitch.
const base=grateCells.initial,pitch=6.856/base;
export function panelSize(width,gap,nx,nz,whole=false,boxUnits=8){
  const ratio=(GRATE_HALF-width-gap)/3.5,step=pitch*ratio;
  const margin=width+gap+Math.min(.088*ratio,boxUnits*step*.09);
  const hx=whole?nx*step/2+margin:GRATE_HALF+(nx-base)*step/2;
  const hz=whole?nz*step/2+margin:GRATE_HALF+(nz-base)*step/2;
  const dx=hx-GRATE_HALF,dz=hz-GRATE_HALF;
  return {ratio,step,dx,dz,hx,hz};
}
// Exact outer bounds are a uniform transformation of the authored panel.
 // Only the interior grid counts/pitch are quantized; no fractional bays.
export function layoutPanelSize(width,gap,nx,nz,whole,units,layout){
  if(!layout)return panelSize(width,gap,nx,nz,whole,units);
  const base=panelSize(width,gap,...layout.baseCells,layout.baseWhole,units);
  const hx=(layout.footprint?.[0]??base.hx)*layout.factor,hz=(layout.footprint?.[1]??base.hz)*layout.factor;
  let step=(layout.basePitch??base.step)*layout.pitchScale;
  // Frame and gap are appearance settings, not part of the growth factor.
  // Clamp to a smaller value only when the whole layout shrinks. Fit extra
  // square cells inside the exact outer dimensions.
  const styleScale=Math.min(1,layout.factor);
  const margin=(width+gap+Math.min(.088*base.ratio,units*base.step*.09))*styleScale;
  step=Math.max(.00001,Math.min(step,2*Math.max(.00001,hx-margin)/nx,2*Math.max(.00001,hz-margin)/nz));
  return {ratio:base.ratio*step/base.step,step,hx,hz,dx:hx-GRATE_HALF,dz:hz-GRATE_HALF};
}
// The gem shaft occupies one central grate bay. It is independent of the
// random trapdoor selection and stays open, even when neighbouring panels join.
export function gemShaftHalf(values,cells,whole=false,layout=null){
  const requested=grateBoxUnits(values);
  const [nx,nz]=whole?snappedGrateCells(values,cells):cells;
  const {step,hx,hz}=layoutPanelSize(values.grateFrameWidth,values.grateFrameWidth?values.grateGap:0,nx,nz,whole,requested,layout);
  const span=(whole?requested:Math.min(requested,nx/(requested>8?2:3),nz))*step;
  return Math.min(span/2*(values.gemShaftSize??gemDefaults.gemShaftSize),hx*.8,hz*.8);
}
// Split a rectangular piece around a centred square cutout, with no overdraw.
export function cutGemShaft(x,z,w,d,half){
  if(w<=0||d<=0)return [];
  const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
  if(!half||x1<=-half||x0>=half||z1<=-half||z0>=half)return [[x,z,w,d]];
  const l=Math.max(x0,-half),r=Math.min(x1,half);
  const parts=[];
  const add=(a,b,c,e)=>{if(c>a+1e-8&&e>b+1e-8)parts.push([(a+c)/2,(b+e)/2,c-a,e-b])};
  add(x0,z0,l,z1);add(r,z0,x1,z1);add(l,z0,r,Math.min(z1,-half));add(l,Math.max(z0,half),r,z1);
  return parts;
}
// Colour one row of real grid cells, including the short crossbars.
// Clip existing ribs only, with no extra plate or outline on top.
export function shaftCellRing(shaft,pitch,pad,limit){
  const count=Math.min(Math.floor((limit-pad)/pitch),
    Math.max(Math.round(2.5*shaft/pitch),Math.ceil((shaft+pad)/pitch)+1));
  if(count<2||count*pitch<=shaft)return null;
  return {outer:count*pitch+pad,inner:Math.max(shaft,(count-1)*pitch-pad)};
}
export function splitRingRib(x,z,w,d,{outer,inner},emit){
  const l=Math.max(x-w/2,-outer),r=Math.min(x+w/2,outer);
  const a=Math.max(z-d/2,-outer),b=Math.min(z+d/2,outer);
  if(r-l<1e-8||b-a<1e-8)return emit(x,z,w,d,false);
  for(const part of cutGemShaft(x,z,w,d,outer))emit(...part,false);
  for(const part of cutGemShaft((l+r)/2,(a+b)/2,r-l,b-a,inner))emit(...part,true);
  const x0=Math.max(l,-inner),x1=Math.min(r,inner),z0=Math.max(a,-inner),z1=Math.min(b,inner);
  if(x1-x0>1e-8&&z1-z0>1e-8)emit((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,false);
}
// Placement counts define the footprint. Fit whole openings within that span.
function ribLayout(units,scale=1){
  const count=Math.max(1,Math.round(units/scale));
  return {count,spacing:pitch*units/count};
}
function panel(nx,nz,dx,dz,scale){
  const positions=[[],[],[]];
  function quad(k,a,b,c,d){
    for(const [x,y,z] of [a,b,c,a,c,d])positions[k].push(x*3.19/3.5,y,z*3.19/3.5);
  }
  const profile=[[0,-.12,0],[0,-.01,2],[.01,0,1],[.069,0,2],[.079,-.01,0],[.079,-.12,0]];
  const rings=profile.map(([inset,y])=>Array.from({length:44},(_,i)=>{
    const side=Math.floor(i/11),angle=(side+i%11/10)*Math.PI/2;
    return [(side===0||side===3?1:-1)*(3.092+dx)+(.408-inset)*Math.cos(angle),y,
      (side<2?1:-1)*(3.092+dz)+(.408-inset)*Math.sin(angle)];
  }));
  rings.forEach((lo,k)=>{
    const hi=rings[(k+1)%rings.length];
    for(let i=0;i<44;i++){
      const j=(i+1)%44;
      quad(profile[k][2],lo[i],hi[i],hi[j],lo[j]);
    }
  });
  function ribs(units,along,across,vertical){
    const {count,spacing}=ribLayout(units,scale);
    for(let i=1;i<count;i++){
      const off=(i-count/2)*spacing,brace=i%8===0;
      const w=brace?(vertical?.036:.068):.02,ch=.0066;
      const top=vertical?-.024:brace?-.008:-.020,bottom=brace?-.195:vertical?-.105:-.115;
      // Shorten the outermost ribs where they enter the rounded rim.
      const inset=Math.max(0,Math.abs(off)+w-(3.092+across));
      const length=3.092+along+Math.sqrt(Math.max(0,.336**2-inset**2))+.02;
      const section=[[-w,bottom],[w,bottom],[w,top-ch],[w-ch,top],[-w+ch,top],[-w,top-ch]];
      const [lo,hi]=[-length,length].map(t=>section.map(([q,y])=>vertical?[-(off+q),y,t]:[t,y,off+q]));
      [0,0,2,1,2,0].forEach((k,j)=>{
        const next=(j+1)%6;
        quad(k,lo[j],hi[j],hi[next],lo[next]);
      });
    }
  }
  ribs(nx,dz,dx,true);
  ribs(nz,dx,dz,false);
  return positions.map(values=>{
    const geometry=new THREE.BufferGeometry(),uv=[];
    for(let i=0;i<values.length;i+=3)uv.push(.5+values[i]/7.2,.5-values[i+2]/7.2);
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(values,3));
    geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    return geometry;
  });
}
export const squareGrateDefaults={grateSlamStrength:100,grateSlamAngle:4,grateSlamDuration:0.3,grateSlamCycles:2,grateOpeningSpeed:1,grateTriggerDistance:.9,grateEdgeColor:GRATE_RIM,grateGapColor:GRATE_GAP,grateCornerMarks:true,grateSeamless:true,grateCornerColor:GRATE_CORNER_COLOUR,grateFinishVersion:GRATE_FINISH_VERSION,gratePreviewScale:1,grateBoxSize:8,grateBoxEdgeThickness:1,grateCellSize:1,grateFrameWidth:.32,grateGap:.09,grateFrameDepth:.48,grateHeight:1};
export const squareGrateBounds={grateSlamStrength:[0,100],grateSlamAngle:[0,12],grateSlamDuration:[0.1,1],grateSlamCycles:[1,4],grateOpeningSpeed:[.25,4],grateTriggerDistance:[0,4],grateEdgeColor:[0,0xffffff],grateGapColor:[0,0xffffff],grateCornerColor:[0,0xffffff],grateBoxSize:[4,12],grateBoxEdgeThickness:[.25,2.5],grateCellSize:[1,4],grateFrameWidth:[0,.95],grateGap:[0,.5],grateFrameDepth:[.1,2],grateHeight:[.1,3]};

export function squareGrateParts(content){
  const frame=content.getObjectByName("SquareFrame"),grid=content.getObjectByName("SquareGrid");
  const loops=[];
  frame.traverse(mesh=>{
    if(!mesh.isMesh)return;
    // Only the inside bevel moves. Keep the template immutable for other placements.
    const original=mesh.geometry.attributes.position;
    mesh.geometry=mesh.geometry.clone();
    const inside=new Set();
    for(let i=0;i<original.count;i++){
      const x=Math.abs(original.getX(i)),z=Math.abs(original.getZ(i));
      if(Math.hypot(Math.max(0,x-3.092),Math.max(0,z-3.092))<.45)inside.add(i);
    }
    loops.push({geometry:mesh.geometry,original,inside});
  });
  const meshes=[];
  grid.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh)});
  const templates=meshes.map(mesh=>mesh.geometry);
  let lastX=base,lastZ=base,lastScale=1;
  return (settings,[nx,nz]=[base,base])=>{
    const half=GRATE_HALF-settings.grateFrameWidth;
    frame.visible=settings.grateFrameWidth>0;
    // The inner gap is a recess in the frame. Keep its setting for restoration.
    const ratio=(half-(frame.visible?settings.grateGap:0))/3.5;
    const dx=(nx-base)*pitch/2,dz=(nz-base)*pitch/2;
    const scale=settings.grateCellSize??1;
    if(nx!==lastX||nz!==lastZ||scale!==lastScale){
      const parts=nx===base&&nz===base&&scale===1?templates:panel(nx,nz,dx,dz,scale);
      meshes.forEach((mesh,i)=>{
        if(mesh.geometry!==templates[i])mesh.geometry.dispose();
        mesh.geometry=parts[i];
      });
      lastX=nx;lastZ=nz;lastScale=scale;
    }
    // Translate the four corners without stretching the bevel or the recess.
    for(const {geometry,original,inside} of loops){
      const pos=geometry.attributes.position;
      for(let i=0;i<original.count;i++){
        const x=original.getX(i),z=original.getZ(i),scale=inside.has(i)?half/3.28:1;
        pos.setX(i,x*scale+Math.sign(x)*dx*ratio);
        pos.setZ(i,z*scale+Math.sign(z)*dz*ratio);
      }
      pos.needsUpdate=true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
    frame.scale.y=settings.grateFrameDepth/.48;
    grid.scale.x=grid.scale.z=ratio*3.5/3.19;
    grid.scale.y=settings.grateDepth;
    return {grateExtension:[dx*ratio,dz*ratio],gratePitch:pitch*ratio};
  };
}

// Fit one common pitch and one bar width in physical (world) units.
// Any fractional room left over is absorbed by the perimeter, not by
// stretching the cells. The returned span includes one virtual bar width.
export function squareCellLayout(width,depth,pitch,barWidth){
  const w=Math.max(width+barWidth,1e-6),d=Math.max(depth+barWidth,1e-6);
  const nx=Math.max(1,Math.round(w/pitch)),nz=Math.max(1,Math.round(d/pitch));
  const step=Math.min(w/nx,d/nz);
  const cols=Math.max(1,Math.floor(w/step+1e-7)),rows=Math.max(1,Math.floor(d/step+1e-7));
  return {cols,rows,step,clearWidth:cols*step-barWidth,clearDepth:rows*step-barWidth};
}

// One batched mesh for the square frame and one for the open lattice.
// Both use the same finish and the same pitch as the bevelled V3 panel.
export function straightGrate(settings,drop=false,walkway=false){
  const scene=new THREE.Group(),material=softenGrateDetail(new THREE.MeshStandardMaterial({roughness:GRATE_ROUGHNESS,metalness:GRATE_METALNESS}));
  const frame=new THREE.Mesh(new THREE.BufferGeometry(),material);
  const grid=new THREE.Mesh(new THREE.BufferGeometry(),material);
  frame.name="SquareFrame";grid.name="SquareGrid";
  scene.add(frame,grid);
  const leaves=[];
  if(drop||walkway)scene.dropLeaves=leaves;
  // Only the perimeter frame uses the edge swatch.
  material.vertexColors=true;
  function paint(mesh,values){
    const colors=mesh.geometry.getAttribute("color");
    const gridColor=values.grateColor??GRATE_STEEL;
    const c=new THREE.Color(mesh===frame&&!joint?.seamless?(values.grateEdgeColor??gridColor):gridColor);
    const normals=mesh.geometry.attributes.normal;
    const gapFaces=mesh.geometry.getAttribute("gapSurface");
    const gapColour=new THREE.Color(values.grateGapColor??defaultGrateGapColour(values.grateEdgeColor??gridColor));
    const shaftColour=new THREE.Color(values.gemShaftEdgeColor??gemDefaults.gemShaftEdgeColor);
    const ringColour=new THREE.Color(values.gemGridRingColor??values.gemShaftEdgeColor??gemDefaults.gemGridRingColor);
    const shaftInterior=new THREE.Color(values.gemShaftInteriorColor??values.gemShaftEdgeColor??gemDefaults.gemShaftInteriorColor);
    const silver=mesh===frame&&!joint?.seamless?values.grateEdgeColor===GRATE_RIM:gridColor===GRATE_STEEL;
    for(let i=0;i<colors.count;i++){
      // Only the flush outer lip catches the silver highlight. Even a shallow
      // shoulder sits below zero and must read as the inside of the frame.
      const top=normals.getY(i)>.9;
      const y=mesh.geometry.attributes.position.getY(i);
      const recessed=top&&((mesh===frame&&y<0)||(!drop&&frame.visible&&mesh===grid&&y===0));
      const finish=recessed ? .32 : silver ? (top?1.75:.42) : 1;
      if(gapFaces?.getX(i)===3){
        // Inner walls keep their depth shading but use a separate swatch.
        colors.setXYZ(i,shaftInterior.r*.55,shaftInterior.g*.55,shaftInterior.b*.55);
      }else if(gapFaces?.getX(i)===2||gapFaces?.getX(i)===4){
        const light=top?1:.55;
        const tint=gapFaces.getX(i)===4?ringColour:shaftColour;
        colors.setXYZ(i,tint.r*light,tint.g*light,tint.b*light);
      }else if(gapFaces?.getX(i)){
        colors.setXYZ(i,gapColour.r,gapColour.g,gapColour.b);
      }else colors.setXYZ(i,c.r*finish,c.g*finish,c.b*finish);
    }
    colors.needsUpdate=true;
  }
  function tintGrate(values){
    for(const mesh of scene.children)paint(mesh,values);
  }
  const cubeGeometry=new THREE.BoxGeometry().toNonIndexed(),cube=cubeGeometry.attributes.position,cubeNormal=cubeGeometry.attributes.normal;
  let signature,dimensions,lastArgs,joint=null,jointKey="";
  updateGrate.setJoint=next=>{
    const key=next?JSON.stringify(next):"";
    if(key===jointKey)return dimensions;
    joint=next;jointKey=key;
    return updateGrate(...lastArgs);
  };
  function updateGrate(values,[nx,nz]=[base,base],openings,seed=0,scale=[1,1,1],whole=false,gemShaft=false,layout=null){
    // Keep the fixed panel finish until the user adds a working door.
    if(walkway)drop=openings>0;
    const {grateFrameWidth:sourceWidth,grateFrameDepth:depth,grateDepth}=values;
    const sourceGap=sourceWidth>0?values.grateGap:0,styleScale=Math.min(1,layout?.factor??1),width=sourceWidth*styleScale,gap=sourceGap*styleScale;
    lastArgs=[values,[nx,nz],openings,seed,scale,whole,gemShaft,layout];
    const requested=grateBoxUnits(values);
    if(whole)[nx,nz]=snappedGrateCells(values,[nx,nz]);
    const next=[nx,nz,layout?.factor,layout?.baseCells,layout?.pitchScale,layout?.footprint,layout?.basePitch,width,depth,gap,grateDepth,values.grateCellSize,values.grateBoxSize,values.grateBoxEdgeThickness,openings,seed,scale[0],scale[2],whole,gemShaft,gemShaft?(values.gemShaftDepth??gemDefaults.gemShaftDepth):0,gemShaft?scale[1]:0,gemShaft?(values.gemShaftSize??gemDefaults.gemShaftSize):0,gemShaft?(values.gemShaftRim??gemDefaults.gemShaftRim):0,jointKey].join(",");
    if(next===signature)return dimensions;
    signature=next;
    const {ratio,step,dx,dz,hx,hz}=layoutPanelSize(sourceWidth,sourceGap,nx,nz,whole,requested,layout);
    const seamless=joint?.seamless===true;
    const seamlessBar=Math.max(.0001,Math.min((joint?.bar??.023*ratio*Math.min(scale[0],scale[2]))/Math.max(.001,Math.min(scale[0],scale[2])),Math.min(hx,hz)*.05));
    const vertices=[],gapFaces=[],detailWidths=[];
    const shaftHalf=gemShaft?gemShaftHalf(values,[nx,nz],whole,layout):0;
    const shaftRim=Math.min(values.gemShaftRim??gemDefaults.gemShaftRim,shaftHalf*.25),shaftOuter=shaftHalf+shaftRim;
    const shaftDepth=(values.gemShaftDepth??gemDefaults.gemShaftDepth)/Math.max(.01,scale[1]);
    let leafLocal=false,cellRing=null;
    function rawBox(x,z,w,d,top,bottom,isGap=false,fineDetail=false,innerAxis=null,innerSign=0){
      const detail=typeof fineDetail==="number"?fineDetail:fineDetail?Math.min(w*scale[0],d*scale[2]):0;
      for(let i=0;i<cube.count;i++){
        vertices.push(x+w*cube.getX(i),(top+bottom)/2+(top-bottom)*cube.getY(i),z+d*cube.getZ(i));
        const inner=innerAxis==="x"?cubeNormal.getX(i)===innerSign:innerAxis==="z"?cubeNormal.getZ(i)===innerSign:false;
        gapFaces.push(inner?3:Number(isGap));
        detailWidths.push(detail);
      }
    }
    function box(x,z,w,d,top,bottom,isGap=false,fineDetail=false){
      if(!shaftHalf||leafLocal)return rawBox(x,z,w,d,top,bottom,isGap,fineDetail);
      for(const [cx,cz,cw,cd] of cutGemShaft(x,z,w,d,shaftOuter)){
        if(!cellRing)rawBox(cx,cz,cw,cd,top,bottom,isGap,fineDetail);
        else splitRingRib(cx,cz,cw,cd,cellRing,(px,pz,pw,pd,accent)=>
          rawBox(px,pz,pw,pd,top,bottom,accent?4:isGap,fineDetail));
      }
    }
    function rim(x,z,w,h,top=0,isGap=false){
      for(const sign of [-1,1]){
        box(0,sign*(z-w/2),2*x,w,top,-h,isGap);
        box(sign*(x-w/2),0,w,2*(z-w),top,-h,isGap);
      }
    }
    function flush(mesh){
      mesh.geometry.dispose();
      mesh.geometry=new THREE.BufferGeometry();
      mesh.geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
      mesh.geometry.computeVertexNormals();
      mesh.geometry.setAttribute("color",new THREE.BufferAttribute(new Float32Array(vertices.length),3));
      // Only the recessed seam has this tag; keep the outer lip and the lattice independent.
      mesh.geometry.setAttribute("gapSurface",new THREE.Uint8BufferAttribute(Array.from({length:vertices.length/3},(_,i)=>gapFaces[i]??0),1));
      mesh.geometry.setAttribute("grateDetailWidth",new THREE.Float32BufferAttribute(detailWidths,1));
      paint(mesh,values);
      vertices.length=0;gapFaces.length=0;detailWidths.length=0;
    }
    frame.visible=width>0||seamless;
    // Keep the authored footprint, using the former heavy surround for open cells.
    const lip=width*.16;
    // The lattice sits on a lower shoulder inside the flush outer lip.
    // Keep the seam inside the footprint and the opening pivots on the grid.
    const inset=seamless?0:Math.min(.042,depth*.25,lip);
    // In seamless mode the only exposed edge is a metal rib identical to
    // the lattice. No solid grey shoulder or recessed border is emitted.
    const outer=seamless?seamlessBar:lip-Math.min(.022,lip*.4),seam=seamless?0:gap;
    const x=hx-outer-seam,z=hz-outer-seam,border=seamless?0:.014*ratio;
    grid.position.y=-inset;
    if(frame.visible&&joint){
      exposedEdges(joint.contacts,hx,hz,(edge,a,b)=>{
        const sign=edge%2?1:-1;
        function strip(offset,t,top,bottom,gapFace){
          if(t<=0)return;
          const mid=(a+b)/2;
          if(edge<2)box(sign*(hx-offset-t/2),mid,t,b-a,top,bottom,gapFace,seamless);
          else box(mid,sign*(hz-offset-t/2),b-a,t,top,bottom,gapFace,seamless);
        }
        strip(0,outer,0,-depth,false);
        const seat=inset+.2*grateDepth;
        strip(outer,seam+border,-seat,-seat-.035,seam>0);
      });
    }else if(frame.visible){
      rim(hx,hz,outer,depth);
      const seat=inset+.2*grateDepth;
      if(!drop)rim(hx-outer,hz-outer,seam+border,seat+.035,-seat,seam>0);
    }
    const inner=x-border,innerZ=z-border;
    // One shared division lattice drives the fixed rails, doors and fall bounds.
    // Keep incomplete strips at the perimeter solid.
    const span=(whole?requested:Math.min(requested,nx/(requested>8?2:3),nz))*step;
    const cols=Math.floor(nx*step/span+1e-6),rows=Math.floor(nz*step/span+1e-6);
    const rimWidth=Math.min(.088*ratio,span*.09);
    const halfX=(span-rimWidth)/2,halfZ=halfX;
    // Stop framed trap grids at the last complete bay. The fixed shoulder
    // takes up any fractional remainder outside the requested clear gap.
    const endX=cols*span/2,endZ=rows*span/2;
    const rail=.0115*ratio*(values.grateBoxEdgeThickness??1);
    const terminate=drop&&frame.visible&&!seamless;
    // Trap doors still occupy complete bays. A growing outline may leave
    // less than a bay of usable space at either edge: fill that space with
    // complete fine square cells, not a broad solid shoulder.
    const fineWidth=.023*ratio,cell=values.grateCellSize??1;
    const fineDivisions=Math.max(2,2*Math.round((span-2*rail+fineWidth)/(2*step*cell)));
    const peripheralPitch=span/fineDivisions;
    const extend=!!(layout&&terminate&&!joint);
    const extraCols=extend?Math.max(0,Math.floor((hx-outer-seam-rail-endX)/peripheralPitch+1e-7)):0;
    const extraRows=extend?Math.max(0,Math.floor((hz-outer-seam-rail-endZ)/peripheralPitch+1e-7)):0;
    const termX=endX+extraCols*peripheralPitch,termZ=endZ+extraRows*peripheralPitch;
    if(terminate&&!joint){
      const ax=termX+seam+rail,az=termZ+seam+rail;
      const seat=inset+.2*grateDepth;
      for(const sign of [-1,1]){
        if(hz-outer>az)box(0,sign*(hz-outer+az)/2,2*(hx-outer),hz-outer-az,-inset/2,-seat);
        if(hx-outer>ax)box(sign*(hx-outer+ax)/2,0,hx-outer-ax,2*az,-inset/2,-seat);
        if(!seam)continue;
        box(0,sign*(az-seam/2),2*ax,seam,-seat,-seat-.035,true);
        box(sign*(ax-seam/2),0,seam,2*(az-seam),-seat,-seat-.035,true);
      }
    }
    flush(frame);
    const centres=[];
    let maxOpenings=0,autoOpenings=0;
    if(drop||walkway){
      const cx=(cols-1)/2,cz=(rows-1)/2;
      const add=(i,j)=>centres.push([(i-cx)*span,(j-cz)*span]);
      const candidates=[];
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        if(cols>2&&Math.abs(i-cx)<1)continue;
        if(gemShaft)continue; // the central panel has no moving doors
        let hash=Math.imul(i+1,73856093)^Math.imul(j+1,19349663)^seed;
        hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
        hash=Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0;
        candidates.push({i,j,hash});
      }
      candidates.sort((a,b)=>a.hash-b.hash);
      maxOpenings=candidates.length;
      autoOpenings=Math.min(maxOpenings,Math.max(2,Math.round(cols*rows*.25)));
      const count=Math.min(maxOpenings,openings??(walkway?0:autoOpenings));
      // Seeded farthest-point sampling. Prefer unused rows and columns,
      // then maximise distance from the nearest previously selected square.
      const usedX=new Set(),usedZ=new Set(),chosen=[];
      for(const c of candidates)c.distance=Infinity;
      while(chosen.length<count){
        let best,score=-Infinity;
        for(const c of candidates){
          if(!c.distance)continue;
          const reuse=Number(usedX.has(c.i))+Number(usedZ.has(c.j));
          let value=chosen.length?c.distance*(1+.18*c.hash/4294967296):1;
          if(chosen.length===2){
            const [a,b]=chosen;
            if((b.i-a.i)*(c.j-a.j)===(b.j-a.j)*(c.i-a.i))value*=.01;
          }
          value-=reuse*10000;
          if(value>score){best=c;score=value}
        }
        chosen.push(best);
        usedX.add(best.i);usedZ.add(best.j);
        add(best.i,best.j);
        for(const c of candidates)c.distance=Math.min(c.distance,(best.i-c.i)**2+(best.j-c.j)**2);
      }
      while(leaves.length>centres.length){
        const old=leaves.pop();
        scene.remove(old);
        old.geometry.dispose();
        if(old.cutRim){scene.remove(old.cutRim);old.cutRim.geometry.dispose();}
      }
      while(leaves.length<centres.length){
        const leaf=new THREE.Mesh(new THREE.BufferGeometry(),material);
        leaf.name=["GateLeft","GateRight"][leaves.length]??"Gate"+leaves.length;
        leaf.receiveShadow=true;
        leaves.push(leaf);
        scene.add(leaf);
      }
    }
    // Two half-bars form one continuous rib between adjacent bays.

    const doorX=span/2,doorZ=doorX;
    const panelDepth=Math.min(.2*grateDepth,.3*doorZ);
    const panels=centres.map(()=>[]),panelDetails=centres.map(()=>[]);
    let fine;

    // Follow the marked square (roughly 2.5 opening widths), ending
    // on a full rib. The frame and its recessed seat are already batched.
    if(shaftHalf){
      const divisions=Math.max(2,2*Math.round((span-2*rail+fineWidth)/(2*step*cell)));
      const pitch=(joint?span:span-2*rail+fineWidth)/divisions;
      cellRing=shaftCellRing(shaftOuter,pitch,Math.max(fineWidth/2,rail)+1e-6,Math.min(inner,innerZ));
    }
    const sx=scale[0],sz=scale[2];
    if(joint&&!seamless){
      const divisions=Math.max(2,2*Math.round((requested*step-2*rail+fineWidth)/(2*step*cell)));
      const spacing=requested*step/divisions;
      const edge=frame.visible?outer+seam+border:0;
      joinedLattice({contacts:joint.contacts,origin:joint.origin},hx,hz,spacing,fineWidth,edge,
        (cx,cz,w,d)=>box(cx,cz,w,d,-.024*grateDepth,-.195*grateDepth,false,true),
        drop?endX:0,drop?endZ:0);
    }else if(!drop&&!seamless){
      // Compensate for non-uniform placement scale as well as arbitrary
      // rectangular footprints. Widen just the inner lip at the edges.
      const barWidth=fineWidth*Math.min(sx,sz);
      fine=squareCellLayout(2*inner*sx,2*innerZ*sz,step*cell*Math.min(sx,sz),barWidth);
      // Add complete pairs at the perimeter so the original cell centres stay open.
      if(!layout&&sx===sz&&Number.isInteger(nx/cell)&&Number.isInteger(nz/cell)){
        const cols=nx/cell+2*Math.max(0,Math.floor((inner+fineWidth/2-nx*step/2)/(step*cell)));
        const rows=nz/cell+2*Math.max(0,Math.floor((innerZ+fineWidth/2-nz*step/2)/(step*cell)));
        const spacing=Math.min(step*cell*sx,(2*inner*sx+barWidth)/cols,(2*innerZ*sz+barWidth)/rows);
        fine={cols,rows,step:spacing,clearWidth:cols*spacing-barWidth,clearDepth:rows*spacing-barWidth};
      }
      const ix=fine.clearWidth/(2*sx),iz=fine.clearDepth/(2*sz);
      for(const sign of [-1,1]){
        box(0,sign*(z+iz)/2,2*x,z-iz,0,-.12*grateDepth);
        box(sign*(x+ix)/2,0,x-ix,2*iz,0,-.12*grateDepth);
      }
      fine={...fine,ix,iz,barWidth};
    }
    else if(!seamless){
      const bottom=-Math.max(.22,panelDepth+.04);
      for(const vertical of [true,false]){
        const count=vertical?cols:rows,limit=vertical?x:z;
        const lines=[-count*span/2-rail/2,count*span/2+rail/2];
        if(!width&&limit-count*span/2>rail*1.5)lines.push(-limit+rail/2,limit-rail/2);
        for(const at of lines){
          if(vertical)box(at,0,rail,2*(terminate?termZ+rail:z),0,bottom);
          else box(0,at,2*(terminate?termX:x),rail,-.0005,bottom);
        }
      }
    }
    function surround(cx,cz,w,d,t,top,bottom){
      for(const side of [-1,1]){
        box(cx,cz+side*(d-t/2),2*w,t,top,bottom);
        box(cx+side*(w-t/2),cz,t,2*(d-t),top,bottom);
      }
    }
    // Give solid bays the same inset rail as the disguised trapdoors.
    if(drop&&!seamless){
      const active=new Set(centres.map(([x,z])=>x+","+z));
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const x=(i-(cols-1)/2)*span,z=(j-(rows-1)/2)*span;
        if(!active.has(x+","+z))surround(x,z,doorX,doorZ,rail,-panelDepth*.03,-panelDepth);
      }
    }
    leaves.forEach((leaf,i)=>{
      const [cx,cz]=centres[i];
      leaf.userData.openFraction=leaf.userData.trapTime=0;
      leaf.rotation.x=0;

      leaf.scale.z=1;
      leaf.userData.span=2*doorZ;
      leaf.userData.railHeight=panelDepth*.97;
      leaf.position.set(cx,-panelDepth-inset,cz+doorZ);
      leaf.userData.centerZ=cz;
      leaf.userData.halfX=halfX;
      leaf.userData.halfZ=halfZ;
      const start=vertices.length;
      // A seamless leaf is cut directly from the shared lattice, without a
      // separate raised surround that would reveal it while closed.
      if(!seamless){leafLocal=true;surround(0,-doorZ,doorX,doorZ,rail,panelDepth*.97,0);leafLocal=false;}
      if(leaf.cutRim){
        leaf.cutRim.visible=false;
        if(!seamless){scene.remove(leaf.cutRim);leaf.cutRim.geometry.dispose();delete leaf.cutRim;}
      }
      panels[i].push(...vertices.splice(start));gapFaces.length=start/3;
      panelDetails[i].push(...detailWidths.splice(start/3));
    });
    function rib(cx,cz,w,d,top,bottom){
      if(!drop)return box(cx,cz,w,d,top,bottom,false,true);
      // Split each long rib at every frame along its length. The fixed
      // sections and the inset moving sections share the same grid lines.
      const vertical=d>w,axis=vertical?1:0;
      const off=vertical?cx:cz,thick=vertical?w:d;
      const reach=span/2,cross=reach;
      const end=(vertical?d:w)/2;
      const cuts=[];
      centres.forEach((point,i)=>{
        if(Math.abs(off-point[1-axis])<cross+thick/2)cuts.push(i);
      });
      cuts.sort((a,b)=>centres[a][axis]-centres[b][axis]);
      function fixed(lo,hi){
        if(hi<=lo+1e-7)return;
        if(vertical)box(off,(lo+hi)/2,w,hi-lo,top,bottom,false,true);
        else box((lo+hi)/2,off,hi-lo,d,top,bottom,false,true);
      }
      let cursor=-end;
      for(const i of cuts){
        const point=centres[i],mid=point[axis];
        fixed(cursor,mid-reach);
        cursor=mid+reach;
        const local=off-point[1-axis];
        if(Math.abs(local)+thick/2>=(vertical?doorX:doorZ)-rail)continue;
        const start=vertices.length,scale=panelDepth/(.2*grateDepth);
        leafLocal=true;box(vertical?local:0,(vertical?0:local)-doorZ,
          vertical?w:2*(doorX-rail),vertical?2*(doorZ-rail):d,
          panelDepth+top*scale,panelDepth+bottom*scale,false,true);leafLocal=false;
        panels[i].push(...vertices.splice(start));gapFaces.length=start/3;
        panelDetails[i].push(...detailWidths.splice(start/3));
      }
      fixed(cursor,end);
    }
    let renderedPitch=null,renderedHalf=null;
    // A single continuous lattice covers each component. Moving leaves
    // receive only their share of the same grid lines. This removes the
    // independently generated, doubled bay borders visible as grey bands.
    if(seamless){
      const sx=Math.max(.001,scale[0]),sz=Math.max(.001,scale[2]);
      const isStatic=centres.length===0,isolated=!!joint.isolated;
      let spacing=joint.spacing??span/fineDivisions,bar=seamlessBar*Math.min(sx,sz);
      let worldHx=hx*sx,worldHz=hz*sz,origin=joint.origin,edge=outer*Math.min(sx,sz);
      // All four sides terminate on whole cells, including detached pads.
      // Keep the perimeter exactly at the authored floor opening instead of
      // fitting a smaller lattice with a dark empty strip around it.
      const limits=joint.limits??[[-worldHx,worldHx],[-worldHz,worldHz]];
      if(isolated&&isStatic)origin=[0,0];
      renderedPitch=spacing;renderedHalf=[worldHx/sx,worldHz/sz];
      if(shaftHalf)cellRing=shaftCellRing(shaftOuter,spacing/Math.min(sx,sz),Math.max(bar/(2*Math.min(sx,sz)),rail)+1e-6,Math.min(inner,innerZ));
      function sharedRib(cx,cz,w,d,axis){
        const vertical=axis===0,detail=vertical?w*sx:d*sz;
        const top=grateDepth*(vertical?-.024:-.023),bottom=-grateDepth*.195;
        if(!centres.length){box(cx,cz,w,d,top,bottom,false,true);return;}
        // Clip each whole rib against the exact square opening. The old
        // interval-only split discarded the full width of ribs grazing a
        // hatch, producing irregular notches outside its cut.
        let fixed=[[cx,cz,w,d]];
        centres.forEach(([px,pz],i)=>{
          if(Math.abs(cx-px)>=doorX+w/2||Math.abs(cz-pz)>=doorZ+d/2)return;
          fixed=fixed.flatMap(([x,z,bw,bd])=>cutGemShaft(x-px,z-pz,bw,bd,doorX)
            .map(([a,b,c,e])=>[a+px,b+pz,c,e]));
          // Exact complementary slices: closed leaves have the same ribs,
          // height, width and spacing as the surrounding static grid.
          const left=Math.max(cx-w/2,px-doorX),right=Math.min(cx+w/2,px+doorX);
          const near=Math.max(cz-d/2,pz-doorZ),far=Math.min(cz+d/2,pz+doorZ);
          if(right-left<1e-7||far-near<1e-7)return;
          const begin=vertices.length;
          leafLocal=true;
          box((left+right)/2-px,(near+far)/2-pz-doorZ,right-left,far-near,
              panelDepth+top,panelDepth+bottom,false,detail);
          leafLocal=false;
          panels[i].push(...vertices.splice(begin));gapFaces.length=begin/3;
          panelDetails[i].push(...detailWidths.splice(begin/3));
        });
        for(const part of fixed)box(...part,top,bottom,false,detail);
      }
      // Reveal the thin square cut rim only when its leaf actually swings.
      // It is a separate mesh (hidden and not drawn when the trap is flush)
      // so the closed hatch cannot advertise its outline.
      centres.forEach(([cx,cz],i)=>{
        const leaf=leaves[i];
        let rimMesh=leaf.cutRim;
        if(!rimMesh){
          rimMesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
          rimMesh.name="GrateCutRim"+i;rimMesh.receiveShadow=true;
          leaf.cutRim=rimMesh;scene.add(rimMesh);
        }
        const t=Math.max(.0001,Math.min(rail,span*.025));
        for(const sign of [-1,1]){
          box(cx,cz+sign*(doorZ+t/2),2*(doorX+t),t,-.024*grateDepth,-panelDepth,false,true);
          box(cx+sign*(doorX+t/2),cz,t,2*doorZ,-.024*grateDepth,-panelDepth,false,true);
        }
        flush(rimMesh);rimMesh.visible=false;
      });
      joinedLattice({contacts:joint.contacts,origin,limits},worldHx,worldHz,spacing,bar,edge,
        (cx,cz,w,d,axis)=>sharedRib(cx/sx,cz/sz,w/sx,d/sz,axis));
    }
    if(!seamless&&(drop||!joint))for(const vertical of [true,false]){
      const thickness=drop?fineWidth:fine.barWidth/(vertical?sx:sz);
      const top=grateDepth*(vertical?-.024:-.023);
      const bottom=-grateDepth*.195;
      const offsets=[];
      if(drop){
        // Each fixed or moving square bay uses the same square openings,
        // even for fractional cell-size slider values. Keep its hinge rail.
        const count=vertical?cols:rows,limit=vertical?x:z;
        const clear=2*(doorX-rail);
        // Even subdivisions retain the centre support rib in each door.
        const divisions=fineDivisions;
        const bayGrid={cols:divisions,step:((joint||extend)?span:clear+fineWidth)/divisions};
        for(let bay=0;bay<count;bay++){
          const mid=(bay-(count-1)/2)*span;
          for(let i=1;i<bayGrid.cols;i++)offsets.push(mid+(i-bayGrid.cols/2)*bayGrid.step);
        }
        // Remainder strips are clipped at the frame; keep the same pitch.
        const margin=limit-count*span/2;
        const extra=terminate||joint?1:Math.max(1,Math.round(margin/bayGrid.step));
        if(extend){
          const fineExtra=vertical?extraCols:extraRows;
          for(let i=1;i<=fineExtra;i++){const off=count*span/2+i*peripheralPitch;offsets.push(-off,off);}
        }else for(let i=1;i<extra;i++){
          const off=count*span/2+i*margin/extra;
          offsets.push(-off,off);
        }
      }else{
        const count=vertical?fine.cols:fine.rows,spacing=fine.step/(vertical?sx:sz);
        for(let i=1;i<count;i++)offsets.push((i-count/2)*spacing);
      }
      for(const off of offsets){
        if(vertical)rib(off,0,thickness,2*(terminate?termZ:joint?endZ:drop?z-border:fine.iz),top,bottom);
        else rib(0,off,2*(terminate?termX:joint?endX:drop?x-border:fine.ix),thickness,top,bottom);
      }
    }
    if(drop&&!terminate&&!joint&&!seamless){
      // Frameless grids continue to the floor cutout.
      for(const side of [-1,1]){
        for(let i=1;i<cols;i++)box(i*span-endX,side*(z+endZ)/2,2*rail,z-endZ,-.006,-panelDepth);
        for(let j=1;j<rows;j++)box(side*(x+endX)/2,j*span-endZ,x-endX,2*rail,-.006,-panelDepth);
      }

    }
    // The four rim walls share the existing batched geometry. No plate or
    // bars cover the shaft; the existing grate floor cutout supplies the void.
    if(shaftHalf)for(const sign of [-1,1]){
      rawBox(0,sign*(shaftHalf+shaftRim/2),2*shaftOuter,shaftRim,inset,inset-shaftDepth,2,false,"z",-sign);
      rawBox(sign*(shaftHalf+shaftRim/2),0,shaftRim,2*shaftHalf,inset,inset-shaftDepth,2,false,"x",-sign);
    }
    flush(grid);
    leaves.forEach((leaf,i)=>{
      for(const value of panels[i])vertices.push(value);
      for(const value of panelDetails[i])detailWidths.push(value);
      flush(leaf);
    });
    dimensions={preferredLatticePitch:span/fineDivisions*Math.min(sx,sz),preferredLatticeBar:fineWidth*Math.min(sx,sz),renderedLatticePitch:renderedPitch,latticeHalf:renderedHalf??[joint?inner:drop?termX:fine.ix,joint?innerZ:drop?termZ:fine.iz],gemShaftHalf:shaftHalf,gemShaftOuter:shaftOuter,boxColumns:cols,boxRows:rows,grateBoxSpan:span,wholeBoxes:whole,openingLayout:centres.map(p=>p.join(",")).sort().join("|"),gratePitch:step,grateExtension:[dx,dz],maxOpenings,autoOpenings,openingCount:centres.length};
    return dimensions;
  }
  updateGrate(settings);
  return {scene,updateGrate,tintGrate};
}
