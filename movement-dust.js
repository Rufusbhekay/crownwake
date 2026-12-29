import * as THREE from "./vendor/three.module.js";

// Visual only. Sample displacement independently of the simulation tick rate.
export function createDust(scene){

  const capacity=500, steps=10, history=160;
  const geometry=new THREE.InstancedBufferGeometry();
  const positions=[],indices=[];
  for(let i=0;i<=steps;i++){
    positions.push(-1,i/steps,0,1,i/steps,0);
    const j=i*2;
    if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  function attribute(name){
    const a=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name,a);
    return a;
  }
  const head=attribute("head"),bend=attribute("bend"),tail=attribute("tail");
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    uniforms:{tint:{value:new THREE.Color()},opacity:{value:0},width:{value:0},taper:{value:0},softness:{value:0}},
    vertexShader:`
      attribute vec4 head,bend,tail;
      uniform float width,taper;
      varying vec2 corner;
      varying float fade;
      void main(){
        corner=position.xy;
        float t=position.y;
        vec2 a=mix(head.xy,bend.xy,t), b=mix(bend.xy,tail.xy,t);
        vec2 d=b-a;
        vec2 normal=vec2(-d.y,d.x)/max(length(d),.0001);
        float ripple=sin(t*14.+bend.z);
        vec2 p=mix(a,b,t)+normal*width*(position.x*.5*(1.-t*taper)*(1.+.08*ripple)+.05*ripple);
        fade=head.w*(1.-.09*ripple);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,head.z,p.y,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float opacity,softness;
      varying vec2 corner;
      varying float fade;
      void main(){
        float edge=1.-smoothstep(1.-max(.02,softness),1.,abs(corner.x));
        float along=smoothstep(0.,.08,corner.y)*(1.-smoothstep(.05,1.,corner.y));
        gl_FragColor=vec4(tint,opacity*fade*edge*along);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name="Movement dust";mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};
  scene.add(mesh);
  const warm=new THREE.Color(0xfff1d7);

  let tracks=new WeakMap();
  const live=new Set();
  function update(units,dt,b,enabled){
    mesh.visible=false;geometry.instanceCount=0;
    if(!enabled||!b.dustEnabled||!b.dustOpacity||!b.dustRate){
      if(live.size){live.clear();tracks=new WeakMap()}
      return;
    }
    const u=material.uniforms;
    u.tint.value.setHex(b.floorColor).lerp(warm,.62);
    u.opacity.value=b.dustOpacity/100;u.width.value=b.dustSize;
    u.taper.value=(b.dustTaper??85)/100;u.softness.value=(b.dustSoftness??80)/100;
    const cosine=Math.cos(b.dustAngle*Math.PI/180);
    for(const s of live)s.age+=dt;
    for(const unit of units){
      if(!unit.visible||!unit.userData.alive){tracks.delete(unit);continue}
      const {x,z,y}=unit.position;
      let s=tracks.get(unit);
      if(!s){
        s={x,z,time:0,run:0,age:0,alpha:0,path:new Float32Array(history*2),index:0,n:0,phase:Math.random()*6.28};
        tracks.set(unit,s);
      }
      s.time+=dt;
      if(s.time>=.06){
        const dx=x-s.x,dz=z-s.z,dist=Math.hypot(dx,dz),speed=dist/s.time;
        const elapsed=s.time;
        s.time=0;
        if(speed<.45||speed>36||y<-.05||!dist){
          s.run=0;s.x=x;s.z=z;continue;
        }
        const ux=dx/dist,uz=dz/dist;
        if(!s.run||ux*s.ux+uz*s.uz<cosine){
          s.run=0;s.ux=ux;s.uz=uz;s.n=0;
        }
        s.run+=elapsed;
        const k=s.index;
        s.path[k*2]=s.x;s.path[k*2+1]=s.z;
        s.index=(k+1)%history;s.n=Math.min(history,s.n+1);
        s.x=x;s.z=z;
      }
      if(!s.run||s.run<b.dustDelay||y<-.05)continue;
      s.age=0;s.alpha=Math.min(1,s.alpha+dt*b.dustRate);
      s.hx=x;s.hz=z;s.y=y+.025;
      // Sample the actual travelled path at half and full trail length.
      const half=(b.dustLength??1.65)*.5;
      let px=x,pz=z,travel=0,mid=false;
      for(let j=1;j<=s.n;j++){
        const k=((s.index+history-j)%history)*2;
        const dx=s.path[k]-px,dz=s.path[k+1]-pz,d=Math.hypot(dx,dz);
        if(!d)continue;
        if(!mid&&travel+d>=half){
          s.mx=px+dx*(half-travel)/d;s.mz=pz+dz*(half-travel)/d;mid=true;
        }
        const f=Math.min(1,(2*half-travel)/d);
        px+=dx*f;pz+=dz*f;travel+=d;
        if(travel>=2*half)break;
      }
      s.tx=px;s.tz=pz;
      if(!mid||travel<2*half){s.mx=(x+px)/2;s.mz=(z+pz)/2}
      live.add(s);
    }
    let count=0;
    for(const s of live){
      if(s.age>=b.dustLife){live.delete(s);s.alpha=0;continue}
      if(count>=Math.min(capacity,b.dustLimit))continue;
      head.setXYZW(count,s.hx,s.hz,s.y,s.alpha*(1-s.age/b.dustLife));
      bend.setXYZW(count,2*s.mx-(s.hx+s.tx)/2,2*s.mz-(s.hz+s.tz)/2,s.phase,0);
      tail.setXYZW(count,s.tx,s.tz,0,0);
      count++;
    }
    mesh.visible=count>0;geometry.instanceCount=count;
    if(count)head.needsUpdate=bend.needsUpdate=tail.needsUpdate=true;
  }
  return {update,dispose(){scene.remove(mesh);geometry.dispose();material.dispose()}};
}
