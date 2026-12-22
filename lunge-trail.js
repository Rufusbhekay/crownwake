import * as THREE from './vendor/three.module.js';

// Match the speed drink's active window and its actual speed multiplier.
export function speedBoostActive(owner,now,multiplier){
  return multiplier>1&&now<(owner?.energyUntil??0);
}

// One soft, camera-facing streak per moving attacker; a bounded pool keeps
// simultaneous combat inexpensive on mobile devices.
export function createLungeTrails(scene,{capacity=48,lifetime=.12}={}){
  const geometry=new THREE.PlaneGeometry(1,1),free=[],active=new Map(),previous=new WeakMap();
  const direction=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
  function create(){
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,
      uniforms:{tint:{value:new THREE.Color(0xffffff)},alpha:{value:0}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec2 vUv; uniform vec3 tint; uniform float alpha; void main(){float longitudinal=smoothstep(0.0,0.72,vUv.x)*(1.0-smoothstep(0.87,1.0,vUv.x));float edge=1.0-smoothstep(0.16,0.5,abs(vUv.y-0.5));gl_FragColor=vec4(tint,alpha*longitudinal*edge);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const mesh=new THREE.Mesh(geometry,material);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=20;mesh.raycast=()=>{};scene.add(mesh);return {mesh,remaining:0};
  }
  let count=0;
  function release(actor,item){item.mesh.visible=false;active.delete(actor);free.push(item)}
  function update(actors,camera,dt,{enabled=true,reducedMotion=false,isLunging=()=>false}={}){
    const step=Math.max(0,Math.min(dt,.1)),seen=new Set();
    right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
    for(const actor of actors){
      seen.add(actor);
      let last=previous.get(actor);
      if(!last){last=actor.position.clone();previous.set(actor,last)}
      direction.subVectors(actor.position,last);direction.y=0;
      const distance=direction.length();last.copy(actor.position);
      let item=active.get(actor);
      if(enabled&&!reducedMotion&&actor.userData.alive&&isLunging(actor)&&step>0&&distance>.002){
        if(!item&&free.length)item=free.pop();
        if(!item&&count<capacity){item=create();count++}
        if(item){
          active.set(actor,item);direction.multiplyScalar(1/distance);
          const speed=distance/step,length=THREE.MathUtils.clamp(speed*.13,.45,1.7);
          item.remaining=lifetime;item.mesh.visible=true;
          item.mesh.position.copy(actor.position).addScaledVector(direction,-length*.47);item.mesh.position.y+=.62;
          item.mesh.quaternion.copy(camera.quaternion);
          item.mesh.rotateZ(Math.atan2(direction.dot(up),direction.dot(right)));
          item.mesh.scale.set(length,.8,1);
          const color=actor.userData.damageMaterials?.[0]?.baseColor;
          item.mesh.material.uniforms.tint.value.copy(color?.isColor?color:new THREE.Color(0xffffff));
        }
      }
    }
    for(const [actor,item] of active){
      if(!seen.has(actor)||!actor.userData.alive||!enabled||reducedMotion){release(actor,item);continue}
      item.remaining-=step;
      if(item.remaining<=0){release(actor,item);continue}
      item.mesh.material.uniforms.alpha.value=.48*(item.remaining/lifetime);
    }
  }
  function dispose(){for(const item of [...free,...active.values()]){scene.remove(item.mesh);item.mesh.material.dispose()}geometry.dispose();free.length=0;active.clear()}
  return {update,dispose};
}
