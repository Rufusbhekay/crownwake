import * as THREE from "./vendor/three.module.js";

// Visual only. Sample displacement independently of the simulation tick rate.
export function createDust(scene){
  const capacity=500,particles=Array.from({length:capacity},()=>({}));
  let tracks=new WeakMap(),count=0,active=false;
  const geometry=new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  const pose=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("pose",pose);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new THREE.Color()},opacity:{value:0},radius:{value:0}},
    vertexShader:`
      attribute vec4 pose;
      uniform float radius;
      varying vec2 corner;
      varying float fade;
      void main(){
        corner=position.xy;
        float t=pose.w;
        fade=(1.-smoothstep(.12,1.,t))*smoothstep(0.,.07,t);
        vec4 center=modelViewMatrix*vec4(pose.xyz,1.);
        center.xy+=corner*radius*(.72+t)*vec2(1.,.75);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float opacity;
      varying vec2 corner;
      varying float fade;
      void main(){
        gl_FragColor=vec4(tint,opacity*fade*(1.-smoothstep(.04,1.,dot(corner,corner))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name="Movement dust";mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};
  scene.add(mesh);
  const warm=new THREE.Color(0xfff1d7);
  function update(units,dt,b,enabled){
    if(!enabled||!b.dustEnabled||!b.dustOpacity||!b.dustRate){
      if(active){tracks=new WeakMap();active=false}
      count=geometry.instanceCount=0;mesh.visible=false;return;
    }
    active=true;
    const limit=Math.min(capacity,Math.floor(b.dustLimit));
    count=Math.min(count,limit);
    for(let i=count-1;i>=0;i--){
      const p=particles[i];
      p.age+=dt;
      if(p.age>=b.dustLife){
        particles[i]=particles[--count];particles[count]=p;
      }
    }
    const cosine=Math.cos(b.dustAngle*Math.PI/180);
    for(const unit of units){
      if(!unit.visible||!unit.userData.alive){tracks.delete(unit);continue}
      const {x,z,y}=unit.position;
      let s=tracks.get(unit);
      if(!s){
        tracks.set(unit,{x,z,time:0,run:0,credit:Math.random()});
        continue;
      }
      s.time+=dt;
      if(s.time<.06)continue;
      const dx=x-s.x,dz=z-s.z,dist=Math.hypot(dx,dz),speed=dist/s.time;
      const elapsed=s.time;
      s.x=x;s.z=z;s.time=0;
      if(speed<.45||speed>36||y<-.05){s.run=0;continue}
      const ux=dx/dist,uz=dz/dist;
      if(!s.run||ux*s.ux+uz*s.uz<cosine){
        s.run=0;s.ux=ux;s.uz=uz;s.credit=Math.random();
      }
      s.run+=elapsed;
      if(s.run<b.dustDelay)continue;
      s.credit+=elapsed*b.dustRate*Math.min(2,.65+speed*.08);
      while(s.credit>=1){
        s.credit--;
        if(count>=limit)continue;
        const p=particles[count++],side=(Math.random()-.5)*.28;
        const back=.16+Math.random()*Math.min(.32,dist);
        p.x=x-ux*back+uz*side;p.z=z-uz*back-ux*side;
        p.vx=-ux*.46+uz*side;p.vz=-uz*.46-ux*side;
        p.age=0;p.y=y+.065;
      }
    }
    mesh.visible=count>0;geometry.instanceCount=count;
    if(!count)return;
    const u=material.uniforms;
    u.tint.value.setHex(b.floorColor).lerp(warm,.62);
    u.opacity.value=b.dustOpacity/100;u.radius.value=b.dustSize;
    for(let i=0;i<count;i++){
      const p=particles[i],t=p.age/b.dustLife;
      pose.setXYZW(i,p.x+p.vx*p.age,p.y+.16*t,p.z+p.vz*p.age,t);
    }
    pose.needsUpdate=true;
  }
  return {update,dispose(){scene.remove(mesh);geometry.dispose();material.dispose()}};
}
