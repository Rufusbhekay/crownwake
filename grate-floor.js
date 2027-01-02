import {exposedEdges} from "./grate-joints.js?v=5e2e90cdd664";
import * as THREE from "./vendor/three.module.js";
import {isGrate,STRAIGHT_GRATE_KEY,DROP_GRATE_KEY,FIXED_GRATE_KEY} from "./blueprint-transforms.js?v=3512bae4e977";

// Offsets are measured from the outer face of the grate. Each ring follows
// the same corner centres as the GLB, even for unequal X and Z scales.
export const GRATE_HALF=3.6;
function outline(offset,[dx,dz]=[0,0],straight){
  const a=GRATE_HALF+offset;
  if(straight)return [[a+dx,a+dz],[-a-dx,a+dz],[-a-dx,-a-dz],[a+dx,-a-dz]];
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
  const scale=Math.min(visual.scale.x,visual.scale.z);
  const seatDepth=Math.max(.055*scale,visualSize.y-.005);
  // A small overlap seats the cut underneath the metal, as in the
  // original grate. With zero overlap the floor and metal edge can expose
  // a hairline or dark jagged strip as the camera moves. Never eat a whole
  // narrow seamless rib or cut across a connected panel.
  const overlap=model.userData.seamlessGrate?Math.min(.028,(model.userData.preferredLatticeBar??.02)/Math.max(.001,scale)*.4):.028;
  const inset=-overlap;
  const profile=[
    [inset,0,.36],[inset,-Math.max(.6,seatDepth+.12),.13]
  ];
  const rings=profile.map(([offset,y,shade])=>({
    shade,points:outline(offset,model.userData.grateExtension,placedModelKey===STRAIGHT_GRATE_KEY||placedModelKey===DROP_GRATE_KEY||placedModelKey===FIXED_GRATE_KEY).map(([x,z])=>{
      // Remove the inset only on joined sides so no floor shows through the seam.
      const sides=model.userData.joinedSides;
      if(sides?.[Number(x>0)])x-=Math.sign(x)*offset;
      if(sides?.[2+Number(z>0)])z-=Math.sign(z)*offset;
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
  // The cutout stays closed for floor clipping. Only exposed lengths
  // get a vertical concrete wall, including either side of a T joint.
  const contacts=model.userData.joinedContacts;
  const walls=[];
  if(contacts&&points.length===4){
    const [dx,dz]=model.userData.grateExtension??[0,0];
    const hx=(GRATE_HALF+dx)*visual.scale.x,hz=(GRATE_HALF+dz)*visual.scale.z;
    exposedEdges(contacts,hx,hz,(side,lo,hi)=>{
      // Ring order is +Z, -X, -Z, +X. Account for the inset on free ends.
      const i=[1,3,2,0][side],j=(i+1)%4;
      const half=side<2?hz:hx;
      const inset=overlap*(side<2?visual.scale.z:visual.scale.x);
      const first=side<2?2:0;
      const a=-half+(contacts[first].length?0:inset);
      const b=half-(contacts[first+1].length?0:inset);
      lo=Math.max(a,lo);hi=Math.min(b,hi);
      if(hi<=lo)return;
      const t0=(lo-a)/(b-a),t1=(hi-a)/(b-a);
      walls.push(i<2?[i,j,1-t1,1-t0]:[i,j,t0,t1]);
    });
  }else points.forEach((_,i)=>walls.push([i,(i+1)%points.length,0,1]));
  return {rings,walls,bounds:new THREE.Box3().setFromPoints(points),
    edges:sides.concat(edges.filter((_,i)=>i%11!==10)),
    key:[placedModelKey,model.position.x,model.position.z,model.userData.transformSignature,model.userData.joinedSides,model.userData.seamlessGrate,JSON.stringify(contacts)].join(":")};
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
      for(const [i,j,start,end] of hole.walls){
        const at=(ring,t)=>t===0?ring[i]:t===1?ring[j]:ring[i].clone().lerp(ring[j],t);
        let poly=[at(outer,start),at(inner,start),at(inner,end),at(outer,end)];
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
  let dirty=true,holes=[];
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
    if(!dirty)return holes;
    holes=models.filter(m=>isGrate(m.userData.placedModelKey)).map(aperture);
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
    return holes;
  }
  return {sync,release,invalidate(){dirty=true}};
}
