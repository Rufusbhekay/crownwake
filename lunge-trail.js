import * as THREE from './vendor/three.module.js';

// Match the speed drink's active window and its actual speed multiplier.
export function speedBoostActive(owner,now,multiplier){
  return multiplier>1&&now<(owner?.energyUntil??0);
}

// Sample the actual body along its path. Each part draws its whole history
// in one instanced call, oldest to newest, behind the opaque soldier.
const samples=20;
function createPart(source){
  const geometry=source.geometry;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const weights=new Float32Array(samples);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,stencilWrite:true,stencilWriteMask:0,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,
    uniforms:{
      weights:{value:weights},primary:{value:new THREE.Color()},secondary:{value:new THREE.Color()},effect:{value:new THREE.Color()},emission:{value:new THREE.Color()},gradientMatrix:{value:new THREE.Matrix4()},
      bounds:{value:new THREE.Vector2(min.y,Math.max(.0001,max.y-min.y))},start:{value:0}
    },
    vertexShader:`
      uniform float weights[${samples}];
      uniform vec2 bounds;
      uniform float start;
      uniform vec3 primary,secondary,effect,emission;
      uniform mat4 gradientMatrix;
      varying vec4 trail;
      void main(){
        float height=((gradientMatrix*vec4(position,1.)).y-bounds.x)/bounds.y;
        float t=clamp((height-start)/max(.0001,1.0-start),0.,1.);
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float light=.68+.32*max(0.,dot(n,normalize(vec3(-.4,1.,.3))));
        float bodyFade=1.-t;
        vec3 tint=clamp(mix(secondary,primary,t)+(effect-primary)*bodyFade,0.,1.);
        trail=vec4(tint*light+emission*bodyFade,weights[gl_InstanceID]);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 trail;
      void main(){
        gl_FragColor=trail;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.InstancedMesh(geometry,material,samples);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  mesh.count=0;
  const mask=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp}));
  mask.userData.trailDepthMask=true;mask.renderOrder=-1;mask.raycast=()=>{};mask.castShadow=false;mask.receiveShadow=false;
  return {mesh,mask,weights,previous:new THREE.Matrix4(),current:new THREE.Matrix4(),
    poses:Array.from({length:samples},()=>new THREE.Matrix4())};
}

export function createLungeTrails(scene,{capacity=48,lifetime=.14}={}){
  const active=new Map(),free=[],previous=new WeakMap();
  const delta=new THREE.Vector3(),inverse=new THREE.Matrix4();
  const defaults={enabled:true,lunge:true,boost:true,lifetime,opacity:.16,fade:1.6};
  const from=new THREE.Vector3(),to=new THREE.Vector3(),pos=new THREE.Vector3();
  const small=new THREE.Vector3(),large=new THREE.Vector3(),scale=new THREE.Vector3();
  const first=new THREE.Quaternion(),lastRotation=new THREE.Quaternion(),rotation=new THREE.Quaternion();
  function destroy(item){
    for(const {mesh,mask} of item.parts){
      mask.removeFromParent();mask.material.dispose();
      scene.remove(mesh);
      mesh.dispose();
      mesh.material.dispose(); // geometry belongs to the soldier
    }
  }
  function release(actor,item){
    for(const {mesh,mask} of item.parts){mesh.visible=false;mesh.count=0;mask.removeFromParent()}
    item.sources=null;
    item.visual=null;
    active.delete(actor);
    free.push(item);
  }
  function acquire(actor,visual){
    const sources=[];
    visual.traverseVisible(m=>{if(m.isMesh&&!m.userData.trailDepthMask&&m.geometry.attributes.position)sources.push(m)});
    if(!sources.length)return;
    let item=free.pop();
    if(item&&(item.parts.length!==sources.length||item.parts.some((p,i)=>p.mesh.geometry!==sources[i].geometry))){
      destroy(item);
      item=null;
    }
    if(!item){
      item={parts:sources.map(createPart),ages:new Float32Array(samples)};
      for(const {mesh} of item.parts)scene.add(mesh);
    }
    item.visual=visual;
    item.sources=sources;
    item.parts.forEach((part,i)=>sources[i].add(part.mask));
    item.head=item.size=item.elapsed=0;
    active.set(actor,item);
    return item;
  }
  function update(actors,camera,dt,{enabled=true,reducedMotion=false,settingsFor=()=>defaults,isLunging=()=>false,isBoosted=()=>false,gradientStart=()=>0}={}){
    const seen=new Set(actors);
    for(const [actor,item] of active){
      if(!seen.has(actor)||!actor.userData.alive||!actor.visible||!enabled||reducedMotion||
         item.visual.parent!==actor||!item.visual.visible)release(actor,item);
      if(!seen.has(actor))previous.delete(actor);
    }
    scene.updateWorldMatrix(true,false);
    inverse.copy(scene.matrixWorld).invert();
    for(const actor of seen){
      const last=previous.get(actor);
      if(!last){previous.set(actor,actor.position.clone());continue}
      delta.subVectors(actor.position,last);
      last.copy(actor.position);
      if(!enabled||reducedMotion||!actor.visible||!actor.userData.alive)continue;
      const settings=settingsFor(actor);
      const {lifetime,opacity,fade}=settings;
      if(!settings.enabled||dt>=lifetime){
        if(active.has(actor))release(actor,active.get(actor));
        continue;
      }
      if(dt<=0)continue;
      const interval=lifetime/samples;
      const distance=Math.hypot(delta.x,delta.z);
      let item=active.get(actor);
      if(distance>4){if(item)release(actor,item);continue}
      const moving=distance>.002&&((settings.lunge&&isLunging(actor))||(settings.boost&&isBoosted(actor)));
      const fresh=!item;
      if(!item&&moving&&active.size<capacity){
        const visual=actor.children.find(c=>c.userData.characterVisual&&c.visible);
        if(visual)item=acquire(actor,visual);
      }
      if(!item)continue;
      for(let i=0;i<item.size;i++)item.ages[(item.head+i)%samples]+=dt;
      while(item.size&&item.ages[item.head]>=lifetime){
        item.head=(item.head+1)%samples;
        item.size--;
      }
      item.visual.updateWorldMatrix(true,true);
      item.parts.forEach((part,i)=>{
        part.current.multiplyMatrices(inverse,item.sources[i].matrixWorld);
        if(fresh){
          part.previous.copy(part.current);
          const e=part.previous.elements;
          e[12]-=delta.x;e[13]-=delta.y;e[14]-=delta.z;
        }
      });
      // Fixed time spacing keeps the density consistent across frame rates.
      if(moving){
        const start=item.head+item.size;
        let added=0;
        for(let age=dt-item.elapsed;age>1e-8;age-=interval){
          if(item.size===samples){item.head=(item.head+1)%samples;item.size--}
          const slot=(item.head+item.size++)%samples;
          item.ages[slot]=age;
          added++;
        }
        for(const part of item.parts){
          part.previous.decompose(from,first,small);
          part.current.decompose(to,lastRotation,large);
          for(let i=0;i<added;i++){
            const slot=(start+i)%samples,t=1-item.ages[slot]/dt;
            pos.lerpVectors(from,to,t);
            scale.lerpVectors(small,large,t);
            rotation.slerpQuaternions(first,lastRotation,t);
            part.poses[slot].compose(pos,rotation,scale);
          }
        }
        item.elapsed=Math.max(0,item.elapsed+added*interval-dt);
      }else item.elapsed=0;
      if(!item.size){release(actor,item);continue}
      item.parts.forEach((part,i)=>{
        const {mesh,weights,poses}=part,uniforms=mesh.material.uniforms;
        const source=item.sources[i].material,mat=Array.isArray(source)?source[0]:source;
        uniforms.primary.value.copy(mat.userData.chPrimaryUniform?.value??mat.color);
        uniforms.secondary.value.copy(mat.userData.chSecondaryUniform?.value??uniforms.primary.value);
        uniforms.effect.value.copy(mat.color??uniforms.primary.value);
        if(mat.emissive)uniforms.emission.value.copy(mat.emissive).multiplyScalar(mat.emissiveIntensity??0);else uniforms.emission.value.setRGB(0,0,0);
        const gradient=item.sources[i].userData.bodyGradientBounds;
        if(gradient){uniforms.bounds.value.set(gradient.bottom,gradient.height);uniforms.gradientMatrix.value.copy(item.sources[i].userData.bodyGradientMatrix)}
        else{uniforms.gradientMatrix.value.identity();const bounds=item.sources[i].geometry.boundingBox;uniforms.bounds.value.set(bounds.min.y,Math.max(.0001,bounds.max.y-bounds.min.y))}
        uniforms.start.value=gradientStart(actor);
        for(let j=0;j<item.size;j++){
          const slot=(item.head+j)%samples;
          mesh.setMatrixAt(j,poses[slot]);
          weights[j]=opacity*(1-item.ages[slot]/lifetime)**fade;
        }
        mesh.count=item.size;
        mesh.visible=true;
        mesh.instanceMatrix.needsUpdate=true;
        part.previous.copy(part.current);
      });
    }
  }
  function dispose(){for(const item of [...free,...active.values()])destroy(item);free.length=0;active.clear()}
  return {update,dispose};
}
