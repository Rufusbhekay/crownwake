import {GRATE_HALF} from "./grate-floor.js?v=122c3b3e2c73";

import * as THREE from "./vendor/three.module.js";
import {grateCells} from "./blueprint-transforms.js?v=239c3da79982";

// V3 panel dimensions before the Blender inset. Repeat ribs at the original pitch.
const base=grateCells.initial,pitch=6.856/base;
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
export const squareGrateDefaults={grateCellSize:1,grateFrameWidth:.32,grateGap:.09,grateFrameDepth:.48};
export const squareGrateBounds={grateCellSize:[1,4],grateFrameWidth:[.12,.95],grateGap:[0,.5],grateFrameDepth:[.1,2]};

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
    const ratio=(half-settings.grateGap)/3.5;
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
    grid.scale.x=grid.scale.z=(half-settings.grateGap)/3.19;
    grid.scale.y=settings.grateDepth;
    return {grateExtension:[dx*ratio,dz*ratio],gratePitch:pitch*ratio};
  };
}

// One batched mesh for the square frame and one for the open lattice.
// Both use the same finish and the same pitch as the bevelled V3 panel.
export function straightGrate(settings,drop=false){
  const scene=new THREE.Group(),material=new THREE.MeshStandardMaterial({roughness:.44,metalness:.32});
  const frame=new THREE.Mesh(new THREE.BufferGeometry(),material);
  const grid=new THREE.Mesh(new THREE.BufferGeometry(),material);
  frame.name="SquareFrame";grid.name="SquareGrid";
  scene.add(frame,grid);
  const well=drop?new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({color:0x10151a,fog:false})):null;
  if(well){
    well.name="DrainWell";
    well.raycast=()=>{};
    scene.add(well);
  }
  const leaves=drop?["GateLeft","GateRight"].map(name=>{
    const leaf=new THREE.Mesh(new THREE.BufferGeometry(),material);
    leaf.name=name;
    scene.add(leaf);
    return leaf;
  }):[];
  const cube=new THREE.BoxGeometry().toNonIndexed().attributes.position;
  let signature,dimensions;
  function updateGrate(values,[nx,nz]=[base,base]){
    const {grateFrameWidth:width,grateFrameDepth:depth,grateGap:gap,grateDepth}=values;
    const next=[nx,nz,width,depth,gap,grateDepth,values.grateCellSize].join(",");
    if(next===signature)return dimensions;
    signature=next;
    const ratio=(GRATE_HALF-width-gap)/3.5,step=pitch*ratio;
    const dx=(nx-base)*step/2,dz=(nz-base)*step/2;
    const hx=GRATE_HALF+dx,hz=GRATE_HALF+dz;
    const vertices=[];
    function box(x,z,w,d,top,bottom){
      for(let i=0;i<cube.count;i++)vertices.push(x+w*cube.getX(i),
        (top+bottom)/2+(top-bottom)*cube.getY(i),z+d*cube.getZ(i));
    }
    function rim(x,z,w,h){
      for(const sign of [-1,1]){
        box(0,sign*(z-w/2),2*x,w,0,-h);
        box(sign*(x-w/2),0,w,2*(z-w),0,-h);
      }
    }
    function flush(mesh){
      mesh.geometry.dispose();
      mesh.geometry=new THREE.BufferGeometry();
      mesh.geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
      mesh.geometry.computeVertexNormals();
      vertices.length=0;
    }
    rim(hx,hz,width,depth);
    flush(frame);
    const x=hx-width-gap,z=hz-width-gap,border=.079*ratio;
    const inner=x-border,innerZ=z-border;
    // Align the cuts with the lattice where possible, leaving the centre walkable.
    function cut(span,fraction,units){
      const cell=values.grateCellSize??1;
      const target=span*fraction;
      const snapped=(Math.round((target/step+units/2)/cell)*cell-units/2)*step;
      return Math.abs(snapped-target)<span*.105?snapped:target;
    }
    const halfZ=cut(innerZ,.297,nz),bridge=cut(inner,.368,nx);
    const halfX=(inner-bridge)/2;
    const rimWidth=Math.min(.155*ratio,.24*halfX,.24*halfZ);
    const seam=rimWidth*.19,rail=rimWidth*.52;
    const doorX=halfX-rimWidth-seam,doorZ=halfZ-rimWidth-seam;
    const panelDepth=Math.min(.2*grateDepth,.3*doorZ);
    const panels=[[],[]];
    if(drop){
      // A closed, non-interactive shaft hides the sky underneath the floor.
      const bottom=-Math.max(2.6,2*doorZ+.5,depth+.3);
      box(0,0,hx*2,hz*2,bottom,bottom-.1);
      for(const side of [-1,1]){
        box(side*(hx-.05),0,.1,2*hz,-depth+.01,bottom);
        box(0,side*(hz-.05),2*hx,.1,-depth+.01,bottom);
      }
      flush(well);
    }
    rim(x,z,border,.12*grateDepth);
    function surround(cx,cz,w,d,t,top,bottom){
      for(const side of [-1,1]){
        box(cx,cz+side*(d-t/2),2*w,t,top,bottom);
        box(cx+side*(w-t/2),cz,t,2*(d-t),top,bottom);
      }
    }
    leaves.forEach((leaf,i)=>{
      const cx=(i?1:-1)*(bridge+halfX);
      // The fixed jamb stays solid. The thinner rail swings inside its reveal.
      surround(cx,0,halfX,halfZ,rimWidth,0,-Math.max(.22,panelDepth+.04));
      leaf.position.set(cx,-panelDepth,doorZ);
      leaf.userData.halfX=halfX-rimWidth;
      leaf.userData.halfZ=halfZ-rimWidth;
      const start=vertices.length;
      surround(0,-doorZ,doorX,doorZ,rail,panelDepth*.97,0);
      panels[i].push(...vertices.splice(start));
    });
    function rib(cx,cz,w,d,top,bottom){
      if(!drop)return box(cx,cz,w,d,top,bottom);
      const left=cx-w/2,right=cx+w/2,back=cz-d/2,front=cz+d/2;
      if(front<=-halfZ||back>=halfZ||(left>=-bridge&&right<=bridge))
        return box(cx,cz,w,d,top,bottom);
      function segment(x0,x1,z0,z1,index){
        if(x1<=x0||z1<=z0)return;
        const leaf=leaves[index];
        if(leaf){
          const cx=leaf.position.x;
          x0=Math.max(x0,cx-doorX+rail);
          x1=Math.min(x1,cx+doorX-rail);
          z0=Math.max(z0,-doorZ+rail);
          z1=Math.min(z1,doorZ-rail);
          if(x1<=x0||z1<=z0)return;
        }
        const start=vertices.length;
        const h=leaf?panelDepth:0;
        const scale=leaf?panelDepth/(.2*grateDepth):1;
        box((x0+x1)/2-(leaf?.position.x??0),(z0+z1)/2-(leaf?.position.z??0),x1-x0,z1-z0,h+top*scale,h+bottom*scale);
        if(leaf)panels[index].push(...vertices.splice(start));
      }
      segment(left,right,back,-halfZ);
      segment(left,right,halfZ,front);
      const lo=Math.max(back,-halfZ),hi=Math.min(front,halfZ);
      segment(left,Math.min(right,-bridge),lo,hi,0);
      segment(Math.max(left,-bridge),Math.min(right,bridge),lo,hi);
      segment(Math.max(left,bridge),right,lo,hi,1);
    }
    for(const vertical of [true,false]){
      const units=vertical?nx:nz;
      // Keep full interior cells at the chosen pitch. Trim at the rim only.
      const cell=values.grateCellSize??1;
      const {count,spacing}=drop
        ?{count:Math.max(2,Math.ceil(units/cell)),spacing:pitch*cell}
        :ribLayout(units,cell);
      for(let i=1;i<count;i++){
        const off=(drop?(count===2?0:i*spacing-units*pitch/2):(i-count/2)*spacing)*ratio,brace=i%8===0;
        if(drop&&Math.abs(off)+.07*ratio>=(vertical?x:z)-border)continue;
        const w=ratio*(brace?(vertical?.072:.136):.04);
        const top=grateDepth*(vertical?-.024:brace?-.008:-.020);
        const bottom=-grateDepth*(brace?.195:vertical?.105:.115);
        if(vertical)rib(off,0,w,2*(z-border),top,bottom);
        else rib(0,off,2*(x-border),w,top,bottom);
      }
    }
    flush(grid);
    leaves.forEach((leaf,i)=>{
      for(const value of panels[i])vertices.push(value);
      flush(leaf);
    });
    dimensions={gratePitch:step,grateExtension:[dx,dz]};
    return dimensions;
  }
  updateGrate(settings);
  return {scene,updateGrate};
}
