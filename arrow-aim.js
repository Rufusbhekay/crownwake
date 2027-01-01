import {weaponTargetAllowed} from "./weapon-profile.js?v=84f7dc37ac05";
import * as THREE from "./vendor/three.module.js";
import {planVolley,playerWindup} from "./arrow-volley.js?v=9946c6eb3a83";
import {arrowPoint} from "./arrow-projectile.js?v=506bbadb0b68";
import {circleFadeGLSL} from "./circle-fade.js?v=a6eebc02fa7b";
import {circleGridGLSL} from "./circle-grid.js?v=29b303399f89";
import {landingDisk} from "./landing-prediction.js?v=1f603649b076";

// Pick one representative shooter, without advancing gameplay randomness.
export function previewVolley(shooters,center,target,settings,cell){
  let best=Infinity,origin=null;
  for(const s of shooters){
    const p=s.position;
    if(!s.userData.alive||!weaponTargetAllowed(p,target,settings,cell))continue;
    const distance=(p.x-center.x)**2+(p.z-center.z)**2;
    if(distance<best){best=distance;origin={x:p.x,y:p.y+.7,z:p.z}}
  }
  if(!origin)return null;
  const [{shot}={}]=planVolley([origin],[target],settings,()=>0,cell);
  if(!shot)return null;
  return {shot,disk:landingDisk([target],settings.arrowSpread,cell)};
}

export function createAimPreview(scene){
  const steps=48;
  const geometry=new THREE.BufferGeometry(),indices=[];
  const positions=new THREE.BufferAttribute(new Float32Array((steps+1)*6),3).setUsage(THREE.DynamicDrawUsage);
  const uv=new THREE.BufferAttribute(new Float32Array((steps+1)*4),2);
  geometry.setAttribute("position",positions);
  geometry.setAttribute("uv",uv);
  for(let i=0;i<steps;i++){
    const a=2*i;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  geometry.setIndex(indices);
  for(let i=0;i<=steps;i++){uv.setXY(2*i,i/steps,0);uv.setXY(2*i+1,i/steps,1)}
  const uniforms={tint:{value:new THREE.Color()},opacity:{value:1},ringOpacity:{value:1},rim:{value:.03},centerFade:{value:0},gridSize:{value:1},gridWidth:{value:.5}};
  function makeMesh(geo,fragment){
    const material=new THREE.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;
        uniform vec3 tint;
        uniform float opacity,ringOpacity,rim,centerFade,gridSize,gridWidth;
        ${circleGridGLSL}
        ${circleFadeGLSL}
        void main(){
          ${fragment}
          gl_FragColor=vec4(tint,alpha);
          #include <colorspace_fragment>
        }`
    });
    const mesh=new THREE.Mesh(geo,material);
    mesh.visible=false;mesh.raycast=()=>{};mesh.renderOrder=41;
    scene.add(mesh);
    return mesh;
  }
  const ring=makeMesh(new THREE.PlaneGeometry(1,1),`
    float d=length(v*2.-1.);
    float aa=max(fwidth(d),.0001);
    float width=max(rim,2.5*aa);
    float ink=circleGrid(v,gridSize,gridWidth);
    float interior=mix(.16,.52,ink)*organicCircleFade(v,centerFade);
    float edge=smoothstep(1.-width-aa,1.-width,d);
    float alpha=ringOpacity*mix(interior,1.,edge)*(1.-smoothstep(1.-aa,1.,d));`);
  ring.rotation.x=-Math.PI/2;
  const trail=makeMesh(geometry,`
    float edge=abs(v.y*2.-1.);
    float alpha=opacity*(1.-smoothstep(1.-min(1.,fwidth(v.y)*2.),1.,edge));`);
  trail.frustumCulled=false;
  const p=new THREE.Vector3(),ray=new THREE.Vector3();
  const tangent=new THREE.Vector3(),offset=new THREE.Vector3(),back=new THREE.Vector3();
  function hide(){ring.visible=trail.visible=false}
  function draw({shot,disk},camera,b){
    uniforms.tint.value.setHex(b.arrowAimColor);
    uniforms.opacity.value=b.arrowAimOpacity/100;
    uniforms.ringOpacity.value=b.arrowAimRingOpacity/100;
    uniforms.centerFade.value=(b.arrowAimRingFade??65)/100;
    uniforms.gridSize.value=b.arrowAimGridSize??1;
    uniforms.gridWidth.value=b.arrowAimGridVisible===false?0:(b.arrowAimGridWidth??.5);
    const radius=Math.max(1.45,disk.radius)*b.arrowAimSize/100;
    uniforms.rim.value=Math.min(1,b.arrowAimRingWidth/radius);
    ring.visible=b.arrowAimRing;
    ring.position.set(disk.x,.055,disk.z);
    ring.scale.setScalar(radius*2);
    trail.visible=b.arrowAimTrail;
    if(!trail.visible)return;
    back.set(0,0,1).applyQuaternion(camera.quaternion);
    const depth=Math.max(.01,ray.subVectors(camera.position,ring.position).dot(back));
    for(let i=0;i<=steps;i++){
      const a=arrowPoint(shot,shot.delay+shot.duration*i/steps);
      p.set(a.x,a.y,a.z);
      tangent.set(a.dx,a.dy,a.dz);
      ray.subVectors(camera.position,p);
      offset.crossVectors(tangent,ray).setLength(.5*b.arrowAimWidth*ray.dot(back)/depth);
      positions.setXYZ(2*i,p.x-offset.x,p.y-offset.y,p.z-offset.z);
      positions.setXYZ(2*i+1,p.x+offset.x,p.y+offset.y,p.z+offset.z);
    }
    positions.needsUpdate=true;
  }
  let flashUntil=-Infinity;
  function confirm(now){
    uniforms.tint.value.setHex(0xff3025);
    flashUntil=now+playerWindup-.04;
  }
  function holdFlash(now,active){
    if(active&&now<flashUntil)return true;
    flashUntil=-Infinity;
    hide();
    return false;
  }
  return {draw,hide,confirm,holdFlash,ring,trail};
}
