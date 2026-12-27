import * as THREE from "./vendor/three.module.js";
import {isGrate, OCTAGON_KEY} from "./blueprint-transforms.js?v=b6052a2248cf";

// Offsets are measured from the outer face of the grate. Each ring follows
// the same corner centres as the GLB, even for unequal X and Z scales.
export const GRATE_HALF=3.6;
function outline(octagonal,offset,[dx,dz]=[0,0]){
  const a=GRATE_HALF+offset;
  if(octagonal){
    const b=2.34+offset*(Math.SQRT2-1);
    return [[a,b],[b,a],[-b,a],[-a,b],[-a,-b],[-b,-a],[b,-a],[a,-b]];
  }
  const corner=3.092,radius=a-corner;
  return Array.from({length:44},(_,i)=>{
    const side=Math.floor(i/11),angle=(side+i%11/10)*Math.PI/2;
    return [(side===0||side===3?corner+dx:-corner-dx)+radius*Math.cos(angle),
      (side<2?corner+dz:-corner-dz)+radius*Math.sin(angle)];
  });
}

function aperture(model){
  const {visual,placedModelKey,visualSize}=model.userData;
  visual.updateWorldMatrix(true,false);
  const octagonal=placedModelKey===OCTAGON_KEY;
  const scale=Math.min(visual.scale.x,visual.scale.z);
  const seatDepth=Math.max(.055*scale,visualSize.y-.005);
  // Floor bevel, flat lip, inner bevel, clearance, bearing shelf and slab wall.
  // Height is relative to the floor. The shelf ends under the metal frame.
  const profile=octagonal?[
    [.29,0,1.24],[.25,-.022*scale,.79],[.135,-.022*scale,1.15],
    [.095,-.055*scale,.42],[.095,-seatDepth,.17],
    [-.22,-seatDepth,.38],
    [-.22,-Math.max(.6,seatDepth+.18),.13]
  ]:[
    // Butt the floor against the outside bevel. The reveal belongs inside the frame.
    [-.028,0,.36],[-.028,-Math.max(.6,seatDepth+.12),.13]
  ];
  const rings=profile.map(([offset,y,shade])=>({
    shade,points:outline(octagonal,offset,model.userData.grateExtension).map(([x,z])=>{
      const p=new THREE.Vector3(x,0,z).applyMatrix4(visual.matrixWorld);
      p.y=y;
      return p;
    })
  }));
  const points=rings[0].points;
  const edges=points.map((a,i)=>{
    const b=points[(i+1)%points.length];
    const dx=b.x-a.x,dz=b.z-a.z;
    return p=>dx*(p.z-a.z)-dz*(p.x-a.x);
  });
  const sides=edges.filter((_,i)=>i%11===10);
  return {rings,bounds:new THREE.Box3().setFromPoints(points),
    edges:octagonal?edges:sides.concat(edges.filter((_,i)=>i%11!==10)),
    key:[placedModelKey,model.position.x,model.position.z,model.userData.transformSignature].join(":")};
}

// Clip each profile strip to its streamed tile. A shared material keeps
// the exposed concrete in sync with the editor's floor colour.
function seatGeometry(tile,width,holes){
  const {x,z}=tile.position,h=width/2;
  const planes=[p=>p.x-x+h,p=>x+h-p.x,p=>p.z-z+h,p=>z+h-p.z];
  const positions=[],colors=[],indices=[];
  for(const hole of holes){
    const others=holes.filter(other=>other!==hole&&other.bounds.intersectsBox(hole.bounds));
    for(let k=1;k<hole.rings.length;k++){
      const {points:outer,shade}=hole.rings[k-1],inner=hole.rings[k].points;
      for(let i=0;i<outer.length;i++){
        const j=(i+1)%outer.length;
        let poly=[outer[i],inner[i],inner[j],outer[j]];
        for(const plane of planes){
          poly=clip(poly,plane);
          if(poly.length<3)break;
        }
        if(poly.length<3)continue;
        let parts=[poly];
        for(const other of others)parts=parts.flatMap(part=>subtract(part,other.edges));
        for(const part of parts){
          const start=positions.length/3;
          for(const p of part){
            positions.push(p.x-x,p.y,p.z-z);
            colors.push(shade,shade,shade);
          }
          for(let n=2;n<part.length;n++)indices.push(start,start+n-1,start+n);
        }
      }
    }
  }
  if(!indices.length)return null;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function clip(poly,distance,outside){
  const inside=[];
  let a=poly.at(-1),da=distance(a);
  for(const b of poly){
    const db=distance(b);
    if((da<0)!==(db<0)){
      const cross=a.clone().lerp(b,da/(da-db));
      inside.push(cross);outside?.push(cross);
    }
    if(db<0)outside?.push(b);
    else inside.push(b);
    a=b;da=db;
  }
  return inside;
}

// Each half-plane split emits only the exterior polygon. The interior
// continues to the next edge. What survives all edges is the hole.
function subtract(poly,edges){
  // Don't subdivide disjoint pieces when several grates share a tile.
  for(const distance of edges)if(poly.every(p=>distance(p)<=0))return [poly];
  const pieces=[];
  for(const distance of edges){
    const outside=[],inside=clip(poly,distance,outside);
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
  const slab=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide});
  const width=base.parameters.width,h=width/2;
  function release(tile){
    const seat=tile.userData.seat;
    if(seat){
      tile.remove(seat);
      seat.geometry.dispose();
      delete tile.userData.seat;
    }
    if(tile.geometry!==base)tile.geometry.dispose();
    tile.geometry=base;
    delete tile.userData.cutKey;
  }
  function sync(models,floorColor=0x73796f){
    if(floorColor!==slab.userData.tint){
      slab.color.setHex(floorColor);
      slab.userData.tint=floorColor;
    }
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
        const geometry=seatGeometry(tile,width,cuts);
        if(geometry){
          const seat=new THREE.Mesh(geometry,slab);
          seat.name="Recessed floor lip";
          seat.receiveShadow=true;
          tile.add(seat);
          seat.updateWorldMatrix(true,false);
          tile.userData.seat=seat;
        }
        tile.userData.cutKey=key;
      }
    }
    dirty=false;
  }
  return {sync,release,invalidate(){dirty=true}};
}
