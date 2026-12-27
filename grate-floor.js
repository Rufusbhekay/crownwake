import * as THREE from "./vendor/three.module.js";
import {isGrate, OCTAGON_KEY} from "./blueprint-transforms.js?v=855262036c5f";

// V2 has a 7.2 m square profile with 10 segments per corner. Trace a loop
// under the solid rim, between the bevels, to hide the seam on all sides.
export const GRATE_HALF=3.6;
const corner=3.092, radius=.42;
const rim=[];
for(let side=0;side<4;side++){
  const cx=side===0||side===3?corner:-corner, cz=side<2?corner:-corner;
  for(let i=0;i<=10;i++){
    const angle=(side+i/10)*Math.PI/2;
    rim.push(new THREE.Vector3(cx+radius*Math.cos(angle),0,cz+radius*Math.sin(angle)));
  }
}

// The opening runs under the broad flat shoulder of the octagonal frame.
const octagon=[[3.5,2.30],[2.30,3.5],[-2.30,3.5],[-3.5,2.30],
  [-3.5,-2.30],[-2.30,-3.5],[2.30,-3.5],[3.5,-2.30]].map(([x,z])=>new THREE.Vector3(x,0,z));
function aperture(model){
  const visual=model.userData.visual;
  visual.updateWorldMatrix(true,false);
  const outline=model.userData.placedModelKey===OCTAGON_KEY?octagon:rim;
  const points=outline.map(v=>v.clone().applyMatrix4(visual.matrixWorld));
  const edges=points.map((a,i)=>{
    const b=points[(i+1)%points.length];
    const dx=b.x-a.x,dz=b.z-a.z;
    return p=>dx*(p.z-a.z)-dz*(p.x-a.x);
  });
  // Split off the four long sides first. Most tiles never need corner cuts.
  const sides=edges.filter((_,i)=>i%11===10);
  return {bounds:new THREE.Box3().setFromPoints(points),
    edges:outline===octagon?edges:sides.concat(edges.filter((_,i)=>i%11!==10)),
    key:[model.userData.placedModelKey,model.position.x,model.position.z,model.userData.transformSignature].join(":")};
}

// Each half-plane split emits only the exterior polygon. The interior
// continues to the next edge. What survives all edges is the hole.
function subtract(poly,edges){
  // Don't subdivide disjoint pieces when several grates share a tile.
  for(const distance of edges)if(poly.every(p=>distance(p)<=0))return [poly];
  const pieces=[];
  for(const distance of edges){
    const inside=[],outside=[];
    let a=poly.at(-1),da=distance(a);
    for(const b of poly){
      const db=distance(b);
      if((da<0)!==(db<0)){
        const cross=a.clone().lerp(b,da/(da-db));
        inside.push(cross);outside.push(cross);
      }
      (db<0?outside:inside).push(b);
      a=b;da=db;
    }
    if(outside.length>=3)pieces.push(outside);
    if(inside.length<3)break;
    poly=inside;
  }
  return pieces;
}

function cutTile(x,z,width,holes){
  const h=width/2;
  let pieces=[[new THREE.Vector3(x-h,0,z-h),new THREE.Vector3(x+h,0,z-h),
    new THREE.Vector3(x+h,0,z+h),new THREE.Vector3(x-h,0,z+h)]];
  for(const hole of holes)pieces=pieces.flatMap(poly=>subtract(poly,hole.edges));
  const positions=[],uv=[],indices=[];
  for(const poly of pieces){
    const offset=positions.length/3;
    for(const p of poly){
      positions.push(p.x-x,0,p.z-z);
      uv.push(.5+(p.x-x)/width,.5-(p.z-z)/width);
    }
    for(let i=2;i<poly.length;i++)indices.push(offset,offset+i,offset+i-1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function floorCutouts(base,tiles){
  let dirty=true;
  const width=base.parameters.width,h=width/2;
  function release(tile){
    if(tile.geometry!==base)tile.geometry.dispose();
    tile.geometry=base;
    delete tile.userData.cutKey;
  }
  function sync(models){
    if(!dirty)return;
    const holes=models.filter(m=>isGrate(m.userData.placedModelKey)).map(aperture);
    for(const tile of tiles.values()){
      const {x,z}=tile.position;
      const cuts=holes.filter(({bounds:{min,max}})=>max.x>x-h&&min.x<x+h&&max.z>z-h&&min.z<z+h);
      const key=cuts.map(c=>c.key).join("|");
      if((tile.userData.cutKey??"")===key)continue;
      release(tile);
      if(cuts.length){
        tile.geometry=cutTile(x,z,width,cuts);
        tile.userData.cutKey=key;
      }
    }
    dirty=false;
  }
  return {sync,release,invalidate(){dirty=true}};
}
