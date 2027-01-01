import * as THREE from "./vendor/three.module.js";

export const GEM_MODEL_URL="./Models/Horde_Gem_V3.glb";
export const gemDefaults={
  gemColor:0x48c7cf,gemSparkleColor:0xe8ffff,gemSize:.85,gemShading:100,gemGlow:.08,
  gemSpinSpeed:95,gemHoverHeight:.30,gemHoverAmount:.08,gemSparkleStrength:1,gemSparkleSize:.15,gemSparkleRate:1.8,
  gemSpawnRadius:10,gemSpawnInterval:2,gemSpawnHeight:1.9,gemFlightTime:.75,gemPickupRadius:1.4
};
export const gemBounds={
  gemColor:[0,0xffffff],gemSparkleColor:[0,0xffffff],gemSize:[.2,2],gemShading:[0,100],gemGlow:[0,2],
  gemSpinSpeed:[0,720],gemHoverHeight:[0,1.5],gemHoverAmount:[0,.5],
  gemSparkleStrength:[0,2],gemSparkleSize:[.03,.5],gemSparkleRate:[.2,5],
  gemSpawnRadius:[3,18],gemSpawnInterval:[1,10],gemSpawnHeight:[.3,5],gemFlightTime:[.35,1.5],gemPickupRadius:[.3,4]
};
export const gemFlightTicks=values=>Math.max(4,Math.ceil((values.gemFlightTime??gemDefaults.gemFlightTime)*10-1e-9));

// Merge Blender's material primitives into one flat-shaded vertex-colour geometry.
// It retains the authored clipped cube / bevels, with one batched draw for all
// collectibles. Grayscale values preserve the cut-face shading under a new tint.
export function gemGeometry(scene){
  scene.updateMatrixWorld(true);
  const pos=[],norm=[],shade=[];
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const owned=!!o.geometry.index,geo=owned?o.geometry.toNonIndexed():o.geometry;
    const a=geo.attributes.position,n=geo.attributes.normal;
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    const p=new THREE.Vector3(),normal=new THREE.Vector3();
    for(let i=0;i<a.count;i++){
      const mat=Array.isArray(o.material)?o.material[geo.groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0]:o.material;
      const c=mat?.color??new THREE.Color(1,1,1);
      const lum=Math.max(.01,.2126*c.r+.7152*c.g+.0722*c.b);
      p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
      pos.push(p.x,p.y,p.z);norm.push(normal.x,normal.y,normal.z);shade.push(lum,lum,lum);
    }
    if(owned)geo.dispose();
  });
  if(!pos.length)throw Error("Gem model contains no mesh");
  const geometry=new THREE.BufferGeometry(),peak=Math.max(...shade);
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute("normal",new THREE.Float32BufferAttribute(norm,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(shade.map(k=>Math.min(1,k/peak)),3));
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox,size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  geometry.translate(-center.x,-center.y,-center.z);geometry.scale(1/Math.max(size.x,size.y,size.z),1/Math.max(size.x,size.y,size.z),1/Math.max(size.x,size.y,size.z));
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

export function gemPose(g,tick,settings){
  const {gemHoverHeight=gemDefaults.gemHoverHeight,gemHoverAmount=gemDefaults.gemHoverAmount,gemSpawnHeight=gemDefaults.gemSpawnHeight,gemSpinSpeed=gemDefaults.gemSpinSpeed}=settings??{};
  const age=Math.max(0,(tick-g.born)/10),duration=gemFlightTicks(settings??gemDefaults)/10;
  const f=Math.min(1,age/duration),travel=Math.max(0,(f-.18)/.82);
  const eased=1-(1-travel)**2;
  const x=(g.fromX+(g.x-g.fromX)*eased)/10,z=(g.fromZ+(g.z-g.fromZ)*eased)/10;
  // First rise from the shaft, then a low arc, then a small settling bounce.
  const bottom=g.fromShaft===false?0:-.65;
  const y=f<1?(f<.18?bottom+(gemHoverHeight-bottom)*f/.18:gemHoverHeight+gemSpawnHeight*(g.fromShaft===false?.43:1)*Math.sin(Math.PI*travel)):
    gemHoverHeight+gemHoverAmount*Math.sin((age-duration)*4.5+g.id)+.16*Math.abs(Math.sin((age-duration)*13))*Math.max(0,1-(age-duration)/.35);
  return {x,y,z,angle:age*gemSpinSpeed*Math.PI/180+g.id*.63,landed:f===1};
}

export function gemHatchProgress(state,tick,looseCount=0){
  const after=state.lastSpawn===null?Infinity:tick-state.lastSpawn;
  const approach=looseCount<24?Math.max(0,Math.min(1,1-(state.nextSpawn-tick)/3)):0;
  const release=after>=0?Math.max(0,Math.min(1,1-(after-4)/3)):0;
  return Math.max(approach,release);
}

function star(){
  const v=[0,0,0];
  for(let i=0;i<8;i++){const a=Math.PI/2+i*Math.PI/4,r=i%2?.20:1;v.push(Math.cos(a)*r,Math.sin(a)*r,0)}
  const g=new THREE.BufferGeometry(),indices=[];for(let i=0;i<8;i++)indices.push(0,1+i,1+(i+1)%8);
  g.setAttribute("position",new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function createGemPickupView(parent,geometry,capacity=256){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.08,emissiveIntensity:.08});
  const gems=new THREE.InstancedMesh(geometry,material,capacity);gems.frustumCulled=false;gems.count=0;parent.add(gems);
  const sparkleMaterial=new THREE.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.92,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const sparkles=new THREE.InstancedMesh(star(),sparkleMaterial,capacity*2);sparkles.frustumCulled=false;sparkles.count=0;parent.add(sparkles);
  const matrix=new THREE.Matrix4(),rot=new THREE.Quaternion(),cameraFacing=new THREE.Quaternion(),scale=new THREE.Vector3(),point=new THREE.Vector3(),euler=new THREE.Euler();
  const original=geometry.getAttribute("color").array.slice();let shading=-1;
  function update(drops,tick,settings,camera,ground=0){
    const s=Object.fromEntries(Object.entries(gemDefaults).map(([key,value])=>[key,settings?.[key]??value]));
    material.color.setHex(s.gemColor);material.emissive.copy(material.color);material.emissiveIntensity=s.gemGlow;
    sparkleMaterial.color.setHex(s.gemSparkleColor);sparkleMaterial.opacity=Math.min(1,s.gemSparkleStrength*.9);
    if(shading!==s.gemShading){
      shading=s.gemShading;
      const col=geometry.getAttribute("color");for(let i=0;i<col.array.length;i++)col.array[i]=1-(1-original[i])*shading/100;col.needsUpdate=true;
    }
    gems.count=Math.min(drops.length,capacity);sparkles.count=0;
    for(let i=0;i<gems.count;i++){
      const g=drops[i],p=gemPose(g,tick,s);
      // Tilted cube retains the camera-facing clipped-corner silhouette while rotating.
      rot.setFromEuler(euler.set(.18,p.angle,.23));
      matrix.compose(point.set(p.x,ground+p.y+s.gemSize*.30,p.z),rot,scale.setScalar(s.gemSize));
      gems.setMatrixAt(i,matrix);
      if(!p.landed||s.gemSparkleStrength<=0)continue;
      for(let j=0;j<2;j++){
        const phase=tick/10*s.gemSparkleRate+g.id*.37+j*.43,pulse=Math.max(0,Math.sin(phase*Math.PI*2))**4;
        if(pulse<.045)continue;
        const a=g.id*2.399+j*Math.PI;
        cameraFacing.copy(camera.quaternion);
        matrix.compose(point.set(p.x+Math.cos(a)*s.gemSize*.29,ground+p.y+s.gemSize*(.59+j*.19),p.z+Math.sin(a)*s.gemSize*.29),cameraFacing,scale.setScalar(s.gemSparkleSize*pulse*Math.min(1.5,s.gemSparkleStrength)));
        sparkles.setMatrixAt(sparkles.count++,matrix);
      }
    }
    gems.instanceMatrix.needsUpdate=true;sparkles.instanceMatrix.needsUpdate=true;
  }
  return {gems,sparkles,update,dispose(){parent.remove(gems,sparkles);gems.geometry.dispose();gems.material.dispose();sparkles.geometry.dispose();sparkles.material.dispose()}};
}
