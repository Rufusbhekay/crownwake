// One repeatable brush test beside the campaign spawn. Coordinates are in world units.
export async function createMeadow(THREE,loader,spawn){
  const variants=["Dune","Crest","Rise","Drift","Fringe","Sprig","Pair","Single"];
  const shapes=await Promise.all(variants.map(async name=>{
    const asset=await loader.loadAsync("./Models/Vegetation/Gold_"+name+".glb");
    const mesh=asset.scene.getObjectByProperty("isMesh",true);
    const geo=mesh.geometry,colors=geo.getAttribute("color");
    // The Blender gradient tracks each blade independently, including short blades.
    // Use its linear green channel as the coordinate for the game colour ramp.
    const uv=new Float32Array(colors.count*2);
    for(let i=0;i<colors.count;i++){
      uv[2*i]=.5;
      uv[2*i+1]=Math.min(1,Math.max(0,(colors.getY(i)-.075)/.58));
    }
    // Bias the side normals upward to soften blade-scale contrast at battle zoom.
    const normals=geo.getAttribute("normal"),normal=new THREE.Vector3();
    for(let i=0;i<normals.count;i++){
      normal.fromBufferAttribute(normals,i);
      if(normal.y<-.9)continue;
      normal.y+=1.45;normal.normalize();
      normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    mesh.material.dispose();
    return geo;
  }));
  const strip=document.createElement("canvas");
  strip.width=1;strip.height=128;
  const ctx=strip.getContext("2d"),gradient=ctx.createLinearGradient(0,128,0,0);
  for(const [offset,color] of [[0,"#824316"],[.26,"#c07020"],[.58,"#ed8b19"],[.84,"#ffab29"],[1,"#ffc343"]])gradient.addColorStop(offset,color);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1,128);
  const map=new THREE.CanvasTexture(strip);
  map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshLambertMaterial({map});
  const meadow=new THREE.Group();
  meadow.name="Golden meadow V1";
  meadow.position.set(spawn.x+8.8,.01,spawn.z-5.6);
  let seed=724;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const batches=shapes.map(()=>[]);
  const stamps=[[-2,.4,1.7],[0,0,2.12],[1.85,-.68,1.58],[1.24,.9,1.24]];
  // Bake all root shadows once, independent of the scene's shadow map budget.
  const shade=document.createElement("canvas");
  shade.width=shade.height=256;
  const ink=shade.getContext("2d");
  ink.scale(25.6,25.6);ink.translate(5,5);
  for(let j=-10;j<=10;j++)for(let i=-13;i<=13;i++){
    const x=(i+(j&1)*.5+rand()*.42)*.39,z=(j+rand()*.46)*.34;
    const d=Math.min(...stamps.map(([a,b,r])=>Math.hypot(x-a,z-b)-r))+.13*Math.sin(x*4+z*3);
    const k=d<-.21?Math.floor(rand()*4):d<.11?Math.floor(rand()*5):
      d<.49&&rand()<.55?4+Math.floor(rand()*3):d<.95&&rand()<.14?5+Math.floor(rand()*3):-1;
    if(k<0)continue;
    const radius=k<4?.56:k<6?.36:.21;
    const spot=ink.createRadialGradient(x,z,0,x,z,radius);
    spot.addColorStop(0,"#50280099");spot.addColorStop(1,"#50280000");
    ink.fillStyle=spot;ink.fillRect(x-radius,z-radius,2*radius,2*radius);
    const wave=Math.sin(x*2.2+z)*.5+Math.cos(z*3-x)*.5;
    const scale=.9+rand()*.22;
    const pose=new THREE.Object3D();
    pose.position.set(x,0,z);pose.rotation.y=rand()*Math.PI*2;
    pose.scale.set(scale,scale*(.94+.1*wave),scale);pose.updateMatrix();
    const tint=.91+.14*wave+rand()*.12;
    batches[k].push([pose.matrix,new THREE.Color(tint,tint*(.94+.1*rand()),tint)]);
  }
  batches.forEach((items,k)=>{
    if(!items.length)return;
    const batch=new THREE.InstancedMesh(shapes[k],material,items.length);
    batch.name=variants[k];batch.receiveShadow=true;
    items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
    meadow.add(batch);
  });
  const shadowMap=new THREE.CanvasTexture(shade);
  shadowMap.colorSpace=THREE.SRGBColorSpace;
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({
    map:shadowMap,transparent:true,depthWrite:false,opacity:.65,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  contact.rotation.x=-Math.PI/2;contact.position.y=.001;
  meadow.add(contact);
  return meadow;
}
