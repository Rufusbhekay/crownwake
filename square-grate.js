import {GRATE_HALF} from "./grate-floor.js?v=7de16ab0b283";

import * as THREE from "./vendor/three.module.js";
import {grateCells} from "./blueprint-transforms.js?v=4e2efa30dbfa";

// V3 panel dimensions before the Blender inset. Repeat ribs at the original pitch.
const base=grateCells.initial,pitch=6.856/base;
function panel(nx,nz,dx,dz){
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
  function ribs(count,along,across,vertical){
    for(let i=1;i<count;i++){
      const off=(i-count/2)*pitch,brace=i%8===0;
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
export const squareGrateDefaults={grateFrameWidth:.32,grateGap:.09,grateFrameDepth:.48};
export const squareGrateBounds={grateFrameWidth:[.12,.95],grateGap:[0,.5],grateFrameDepth:[.1,2]};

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
  let lastX=base,lastZ=base;
  return (settings,[nx,nz]=[base,base])=>{
    const half=GRATE_HALF-settings.grateFrameWidth;
    const ratio=(half-settings.grateGap)/3.5;
    const dx=(nx-base)*pitch/2,dz=(nz-base)*pitch/2;
    if(nx!==lastX||nz!==lastZ){
      const parts=nx===base&&nz===base?templates:panel(nx,nz,dx,dz);
      meshes.forEach((mesh,i)=>{
        if(mesh.geometry!==templates[i])mesh.geometry.dispose();
        mesh.geometry=parts[i];
      });
      lastX=nx;lastZ=nz;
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
