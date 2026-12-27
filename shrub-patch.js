import * as T from "./vendor/three.module.js";

// One deterministic pocket with a dense crescent and two trails of smaller shoots.
export function shrubLayout(){
  let seed=194;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const plants=[];
  const lobes=[[0,0,1.85,1.55,1],[-1.8,.6,1.55,1.3,.86],[1.4,-1.25,1.3,1.65,.92],
    [-2.6,2,1.15,1.45,.56],[2,-2.5,1.6,1,.55],[1.6,1.05,1.2,.85,.43]];
  for(let i=0;i<2500&&plants.length<150;i++){
    const [cx,cz,w,d,height]=lobes[i%lobes.length];
    const r=random()**.75,a=random()*Math.PI*2;
    const spread=1.7+(r>.8?random()*.66:0);
    const x=(cx+w*r*Math.cos(a))*spread,z=(cz+d*r*Math.sin(a))*spread;
    const scale=(.16+height*(1-r*r)*1.04)*(.73+random()*.45);
    if(plants.some(p=>Math.hypot(p.x-x,p.z-z)<.265*(p.scale+scale)+.07))continue;
    plants.push({x,z,scale,yaw:random()*Math.PI*2});
  }
  return plants;
}

function shrubGeometry(){
  const points=[],uv=[],indices=[];
  for(const [y,width] of [[0,.34],[.43,.48],[.72,.30],[.85,.10]]){
    for(const [x,z] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const h=y===.43&&x===1&&z===1?y-.025:y;
      points.push(x*width/2,h,z*width/2);
      uv.push(.5,h/.85);
    }
  }
  for(let i=0;i<12;i++){
    const j=i%4===3?i-3:i+1;
    indices.push(i,j,j+4,i,j+4,i+4);
  }
  indices.push(0,2,1,0,3,2,12,13,14,12,14,15);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  return g;
}

function canvasMap(size,height=size){
  const canvas=document.createElement("canvas");
  canvas.width=size;canvas.height=height;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createShrubPatch(origin){
  const patch=new T.Group(),plants=shrubLayout(),gradient=canvasMap(1,128);
  patch.position.set(origin.x-10,.015,origin.z+1);
  const shrubs=new T.InstancedMesh(shrubGeometry(),new T.MeshStandardMaterial({
    map:gradient,flatShading:true,roughness:.85
  }),plants.length);
  shrubs.castShadow=shrubs.receiveShadow=true;
  const pose=new T.Object3D();
  plants.forEach(({x,z,scale,yaw},i)=>{
    pose.position.set(x,0,z);pose.rotation.y=yaw;pose.scale.setScalar(scale);
    pose.updateMatrix();shrubs.setMatrixAt(i,pose.matrix);
  });
  // Bake the warm floor fade once from the actual distribution.
  const fade=canvasMap(256),ctx=fade.image.getContext("2d");
  for(const {x,z,scale} of plants){
    const u=128+x*10,v=128+z*10,r=10+scale*26;
    const spot=ctx.createRadialGradient(u,v,0,u,v,r);
    spot.addColorStop(0,"rgba(255,192,112,"+scale*.058+")");
    spot.addColorStop(1,"rgba(255,192,112,0)");
    ctx.fillStyle=spot;ctx.fillRect(u-r,v-r,2*r,2*r);
  }
  const tint=new T.Mesh(new T.PlaneGeometry(25.6,25.6),new T.MeshStandardMaterial({
    map:fade,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  tint.rotation.x=-Math.PI/2;
  patch.add(shrubs,tint);
  function recolour(floor){
    const c=gradient.image.getContext("2d"),ramp=c.createLinearGradient(0,128,0,0);
    const base=new T.Color(floor);
    for(const [t,color] of [[0,base],[.15,base.clone().lerp(new T.Color(0xe4d39d),.10)],
      [.30,base.clone().lerp(new T.Color(0xe4d39d),.42)],[.42,0xe4d39d],[.55,0xf4c568],[.75,0xf4a91e],[.90,0xffcb43],[1,0xfff0c4]])
      ramp.addColorStop(t,"#"+new T.Color(color).getHexString());
    c.fillStyle=ramp;c.fillRect(0,0,1,128);gradient.needsUpdate=true;
  }
  return {patch,recolour};
}
