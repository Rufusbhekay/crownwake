import * as THREE from "./vendor/three.module.js";

export const GEM_MODEL_URL="./Models/Horde_Gem_V3.glb";
export const gemDefaults={
  gemColor:0x48c7cf,gemSparkleColor:0xe8ffff,gemSize:.85,gemShading:100,gemGlow:.08,
  gemSpinSpeed:95,gemHoverHeight:.30,gemHoverAmount:.08,gemSparkleStrength:1,gemSparkleSize:.15,gemSparkleRate:1.8,
  gemSpawnRadius:10,gemSpawnInterval:2,gemSpawnInitialDelay:0,gemSpawnJitter:0,gemMaxLoose:24,gemSpawnHeight:3.2,gemSpawnHeightVariation:.36,gemFlightTime:.75,gemPickupRadius:1.4,
  gemStumbleRate:1,gemBounceRate:1.4,gemLandingBounce:.30,gemSlamStrength:.20,
  gemShaftEdgeColor:0x334754,gemGridRingColor:0x334754,gemShaftInteriorColor:0x334754,gemShaftCornerColor:0xfafafa,gemShaftDepth:1.4,gemShaftSize:1,gemShaftRim:.1,
  gemBeamColor:0x82eaff,gemBeamHeight:5.5,gemBeamWidth:1,gemBeamOpacity:.65,gemBeamFade:1.6,gemBeamFadeRandomness:.45,gemBeamAngle:0,
  gemBeamPulse:.12,gemBeamPulseRate:.85,gemBeamChargeTime:5,gemBeamReleaseTime:.6,gemBeamStartGlow:.12,gemBeamPeakGlow:1.5
};
export const gemBounds={
  gemColor:[0,0xffffff],gemSparkleColor:[0,0xffffff],gemSize:[.2,2],gemShading:[0,100],gemGlow:[0,2],
  gemSpinSpeed:[0,720],gemHoverHeight:[0,1.5],gemHoverAmount:[0,.5],
  gemSparkleStrength:[0,2],gemSparkleSize:[.03,.5],gemSparkleRate:[.2,5],
  gemSpawnRadius:[3,18],gemSpawnInterval:[0,30],gemSpawnInitialDelay:[0,30],gemSpawnJitter:[0,10],gemMaxLoose:[0,64],gemSpawnHeight:[.3,5],gemSpawnHeightVariation:[0,.8],gemFlightTime:[.35,1.5],gemPickupRadius:[.3,4],
  gemStumbleRate:[0,3],gemBounceRate:[.2,4],gemLandingBounce:[0,2],gemSlamStrength:[0,.6],
  gemShaftEdgeColor:[0,0xffffff],gemGridRingColor:[0,0xffffff],gemShaftInteriorColor:[0,0xffffff],gemShaftCornerColor:[0,0xffffff],gemShaftDepth:[.2,5],gemShaftSize:[.5,1.5],gemShaftRim:[.02,.3],
  gemBeamColor:[0,0xffffff],gemBeamHeight:[.2,15],gemBeamWidth:[.1,2],gemBeamOpacity:[0,2],gemBeamFade:[.25,5],gemBeamFadeRandomness:[0,1],gemBeamAngle:[0,45],
  gemBeamPulse:[0,1],gemBeamPulseRate:[.1,5],gemBeamChargeTime:[.5,15],gemBeamReleaseTime:[.1,3],gemBeamStartGlow:[0,1],gemBeamPeakGlow:[.1,3]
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

export function gemStumbleDuration({gemStumbleRate=1}={}){
  return gemStumbleRate>0 ? .48/Math.max(.1,gemStumbleRate):0;
}

export function gemPose(g,tick,settings){
  const {gemSize=gemDefaults.gemSize,gemShaftDepth=gemDefaults.gemShaftDepth,gemSpawnHeight=gemDefaults.gemSpawnHeight,gemSpawnHeightVariation=gemDefaults.gemSpawnHeightVariation,
    gemBounceRate=gemDefaults.gemBounceRate,gemLandingBounce=gemDefaults.gemLandingBounce,gemHoverHeight=gemDefaults.gemHoverHeight,
    gemHoverAmount=gemDefaults.gemHoverAmount,gemSlamStrength=gemDefaults.gemSlamStrength,gemSpinSpeed=gemDefaults.gemSpinSpeed}=settings??{};
  const age=Math.max(0,(tick-g.born)/10),duration=gemFlightTicks(settings??gemDefaults)/10;
  const f=Math.min(1,age/duration);
  let x=g.x/10,z=g.z/10,y,squash=1,rock=0;
  if(f<1){
    const shaft=g.fromShaft!==false;
    const depth=shaft?Math.max(gemSize*1.15,Math.min(gemShaftDepth*.9,2)):0;
    // Vary the impulse per throw without drawing random numbers during rendering.
    const dx=g.x-g.fromX,dz=g.z-g.fromZ;
    const hash=Math.imul((g.id^Math.imul(Math.round(dx),73856093)^Math.imul(Math.round(dz),19349663)),0x9e3779b1)>>>0;
    const height=gemSpawnHeight*(shaft ? 1+gemSpawnHeightVariation*(2*hash/4294967296-1) : .43);
    // Constant downward acceleration. Solve for the apex and the time at
    // which the bottom clears the lip, keeping pickup time tick-exact.
    const up=Math.sqrt(height+depth),down=Math.sqrt(height);
    y=(1-f)*((up+down)**2*f-depth);
    const lip=(up-down)/(up+down);
    // Ease into the sideways impulse inside the opening, then coast at
    // constant horizontal velocity all the way to impact.
    const ramp=Math.min(.09,lip*.65,4*(1-lip)/Math.max(1,Math.hypot(dx,dz)));
    const t=f-lip;
    const travel=t>=0?t+ramp/2:Math.max(0,t+ramp)**2/(2*ramp);
    const fraction=travel/(1-lip+ramp/2);
    x=(g.fromX+dx*fraction)/10;
    z=(g.fromZ+dz*fraction)/10;
  }else{
    const elapsed=age-duration,settle=g.fromShaft===false?0:gemStumbleDuration(settings??gemDefaults);
    if(elapsed<settle){
      // Two shrinking skips. Rock about the axis across the flight path.
      const t=elapsed/settle,first=t<.64;
      const phase=first?t/.64:(t-.64)/.36;
      rock=1.1*Math.sin(3*Math.PI*t)*(1-t)**1.5;
      y=4*phase*(1-phase)*gemLandingBounce*(first ? 1 : .32);
      squash=1-gemSlamStrength*(first ? 1 : .45)*Math.max(0,1-phase/.2)**2;
    }else{
      const raw=(elapsed-settle)*gemBounceRate;
      const cycles=Math.abs(raw-Math.round(raw))<1e-8?Math.round(raw):raw,phase=cycles-Math.floor(cycles);
      const extra=settle?0:gemLandingBounce*Math.max(0,1-cycles/2);
      const hop=Math.max(0,gemHoverHeight+gemHoverAmount*Math.sin(Math.floor(cycles)*1.85+g.id)+extra);
      y=4*phase*(1-phase)*hop;
      if(hop>0)squash=1-gemSlamStrength*Math.max(0,1-phase/.16)**2;
    }
  }
  return {x,y,z,squash,rock,angle:age*gemSpinSpeed*Math.PI/180+g.id*.63,landed:f===1};
}

// Four procedural vertical walls match the square shaft perimeter. No
// crossed centre sheets, extra lights, textures or per-frame geometry.
export function gemChargeTicks(settings=gemDefaults){
  return Math.max(1,Math.round((settings.gemBeamChargeTime??gemDefaults.gemBeamChargeTime)*10));
}
export function gemSpawnCycleTicks(settings=gemDefaults,random=()=>0){
  const release=Math.ceil((settings.gemBeamReleaseTime??gemDefaults.gemBeamReleaseTime)*10);
  const jitter=settings.gemSpawnJitter??gemDefaults.gemSpawnJitter;
  const idle=Math.round(((settings.gemSpawnInterval??gemDefaults.gemSpawnInterval)+(jitter>0?random()*jitter:0))*10);
  return gemChargeTicks(settings)+Math.max(release,idle);
}
export function gemFirstSpawnTicks(settings=gemDefaults){return gemChargeTicks(settings)+Math.round((settings.gemSpawnInitialDelay??gemDefaults.gemSpawnInitialDelay)*10)}
export function gemBeamProgress(state,tick,settings=gemDefaults,looseCount=0){
  if(!state)return 0;
  const charge=gemChargeTicks(settings),release=(settings.gemBeamReleaseTime??gemDefaults.gemBeamReleaseTime)*10;
  const start=settings.gemBeamStartGlow??gemDefaults.gemBeamStartGlow;
  const remaining=state.nextSpawn-tick;
  const t=Math.max(0,Math.min(1,1-remaining/charge));
  const approach=looseCount<Math.floor(settings.gemMaxLoose??gemDefaults.gemMaxLoose)&&remaining>=0&&remaining<=charge?start+(1-start)*t*t:0;
  const after=state.lastSpawn==null?Infinity:tick-state.lastSpawn;
  const fade=after>=0&&after<release?1-after/release:0;
  return Math.max(approach,fade);
}
export function createGemBeam(parent){
  const vertices=[],uv=[],perimeter=[];
  const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      vertices.push(a[0]+(b[0]-a[0])*u,v,a[1]+(b[1]-a[1])*u);uv.push(u,v);perimeter.push(i+u);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute("perimeter",new THREE.Float32BufferAttribute(perimeter,1));
  const material=new THREE.ShaderMaterial({
    uniforms:{tint:{value:new THREE.Color(gemDefaults.gemBeamColor)},opacity:{value:0},fade:{value:gemDefaults.gemBeamFade},glow:{value:1},
      fadeRandomness:{value:gemDefaults.gemBeamFadeRandomness},flare:{value:0}},
    vertexShader:`attribute float perimeter;uniform float flare;varying vec2 vUv;varying float vPerimeter;
      void main(){vUv=uv;vPerimeter=perimeter;
        vec3 p=position;p.xz*=1.+flare*position.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform vec3 tint;uniform float opacity;uniform float fade;uniform float glow;uniform float fadeRandomness;
      varying vec2 vUv;varying float vPerimeter;
      // Stable, smooth random variation along all four walls, wrapping the
      // final corner to the first. No frame-to-frame noise or texture fetch.
      float hash(float n){return fract(sin(n*127.1+19.7)*43758.5453);}
      float edgeNoise(float x){
        float i=floor(x),f=fract(x);
        return mix(hash(mod(i,20.)),hash(mod(i+1.,20.)),f*f*(3.-2.*f));
      }
      void main(){
        float cutoff=mix(1.,.38+.62*edgeNoise(vPerimeter*5.),fadeRandomness);
        float height=pow(max(0.,1.-vUv.y/cutoff),fade);
        gl_FragColor=vec4(tint*glow,1.);
        #include <colorspace_fragment>
        // Premultiplied additive intensity, not an alpha value clamped at 1.
        gl_FragColor.rgb*=opacity*height;
        gl_FragColor.a=min(1.,opacity*height);
      }`,
    transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,premultipliedAlpha:true,toneMapped:false
  });
  const mesh=new THREE.Mesh(geometry,material);mesh.name="GemShaftBeam";mesh.position.y=.02;mesh.raycast=()=>{};mesh.renderOrder=5;mesh.visible=false;mesh.frustumCulled=false;
  parent.add(mesh);
  function update(settings,half,time=0,charge=0){
    const {gemBeamPulse=gemDefaults.gemBeamPulse,gemBeamPulseRate=gemDefaults.gemBeamPulseRate,
      gemBeamOpacity=gemDefaults.gemBeamOpacity,gemBeamWidth=gemDefaults.gemBeamWidth,
      gemBeamHeight=gemDefaults.gemBeamHeight,gemBeamColor=gemDefaults.gemBeamColor,gemBeamFade=gemDefaults.gemBeamFade,
      gemBeamPeakGlow=gemDefaults.gemBeamPeakGlow,gemBeamFadeRandomness=gemDefaults.gemBeamFadeRandomness,
      gemBeamAngle=gemDefaults.gemBeamAngle}=settings??{};
    const pulse=1-gemBeamPulse*.5*(1-Math.sin(time*gemBeamPulseRate*Math.PI*2));
    const level=Math.max(0,Math.min(1,charge));
    mesh.visible=half>0&&gemBeamOpacity>0&&level>0;
    const width=2*half*gemBeamWidth;
    mesh.scale.set(width,gemBeamHeight,width);
    // Angle is measured from vertical in world units. The bottom is pinned
    // to the shaft, and only the upper perimeter expands.
    material.uniforms.flare.value=width>0?2*gemBeamHeight*Math.tan(gemBeamAngle*Math.PI/180)/width:0;
    material.uniforms.fadeRandomness.value=gemBeamFadeRandomness;
    material.uniforms.tint.value.setHex(gemBeamColor);
    material.uniforms.opacity.value=gemBeamOpacity*pulse*level;
    material.uniforms.fade.value=gemBeamFade;
    material.uniforms.glow.value=1+(gemBeamPeakGlow-1)*level;
  }
  return {mesh,update,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}};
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
  const rockAxis=new THREE.Vector3(),rockRotation=new THREE.Quaternion();
  const tilt=new THREE.Quaternion().setFromEuler(euler.set(.18,0,.23)),axisY=new THREE.Vector3(0,1,0);
  // Camera-facing glints must sit in front of the whole rotating gem, not
  // at fixed world-space points which can pass behind its opaque faces.
  // A box support calculation is constant time even for the detailed GLB.
  geometry.computeBoundingBox();
  const half=geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5);
  const boxCenter=geometry.boundingBox.getCenter(new THREE.Vector3());
  const cameraRight=new THREE.Vector3(),cameraUp=new THREE.Vector3(),cameraNear=new THREE.Vector3(),frontCenter=new THREE.Vector3();
  // Compute exact bottom support once for the authored clipped cube. Yaw does
  // not change it, so floor contact stays exact throughout every spin.
  let support=0;const vertices=geometry.getAttribute("position");
  for(let i=0;i<vertices.count;i++)support=Math.max(support,-point.fromBufferAttribute(vertices,i).applyQuaternion(tilt).y);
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
    camera.getWorldQuaternion(cameraFacing);
    cameraRight.set(1,0,0).applyQuaternion(cameraFacing);
    cameraUp.set(0,1,0).applyQuaternion(cameraFacing);
    cameraNear.set(0,0,1).applyQuaternion(cameraFacing);
    for(let i=0;i<gems.count;i++){
      const g=drops[i],p=gemPose(g,tick,s);
      // Tilted cube retains the camera-facing clipped-corner silhouette while rotating.
      rot.setFromAxisAngle(axisY,p.angle).multiply(tilt);
      let bottom=support;
      if(p.rock){
        rockAxis.set(g.z-g.fromZ,0,g.fromX-g.x);
        if(!rockAxis.lengthSq())rockAxis.set(1,0,0);
        rot.premultiply(rockRotation.setFromAxisAngle(rockAxis.normalize(),p.rock));
        // Only moving landings need a new contact point. Keep the lowest
        // clipped corner on the ground even while the gem tips and squashes.
        bottom=0;
        for(let j=0;j<vertices.count;j++)bottom=Math.max(bottom,-point.fromBufferAttribute(vertices,j).applyQuaternion(rot).y);
      }
      const stretch=1+(1-p.squash)*.50;
      // The squash is world-vertical, not along the tilted gem's local axes.
      matrix.compose(point.set(p.x,ground+p.y+bottom*s.gemSize*p.squash,p.z),rot,scale.setScalar(s.gemSize));
      const m=matrix.elements;
      for(const i of [0,4,8])m[i]*=stretch;
      for(const i of [1,5,9])m[i]*=p.squash;
      for(const i of [2,6,10])m[i]*=stretch;
      gems.setMatrixAt(i,matrix);
      if(!p.landed||s.gemSparkleStrength<=0)continue;
      const extent=(index,h)=>h*Math.abs(cameraNear.x*m[index]+cameraNear.y*m[index+1]+cameraNear.z*m[index+2]);
      const frontDepth=extent(0,half.x)+extent(4,half.y)+extent(8,half.z)+s.gemSize*.02;
      frontCenter.copy(boxCenter).applyMatrix4(matrix).addScaledVector(cameraNear,frontDepth);
      for(let j=0;j<2;j++){
        const phase=tick/10*s.gemSparkleRate+g.id*.37+j*.43,pulse=Math.max(0,Math.sin(phase*Math.PI*2))**4;
        if(pulse<.045)continue;
        const a=g.id*2.399+j*Math.PI;
        // Keep two glints near the visible upper edges in the camera plane.
        // Normal depth testing still lets actual foreground objects obscure them.
        point.copy(frontCenter).addScaledVector(cameraRight,Math.cos(a)*s.gemSize*.29)
          .addScaledVector(cameraUp,(.18+Math.sin(a)*.16)*s.gemSize*p.squash);
        matrix.compose(point,cameraFacing,scale.setScalar(s.gemSparkleSize*pulse*Math.min(1.5,s.gemSparkleStrength)));
        sparkles.setMatrixAt(sparkles.count++,matrix);
      }
    }
    gems.instanceMatrix.needsUpdate=true;sparkles.instanceMatrix.needsUpdate=true;
  }
  return {gems,sparkles,update,dispose(){parent.remove(gems,sparkles);gems.geometry.dispose();gems.material.dispose();sparkles.geometry.dispose();sparkles.material.dispose()}};
}
