import * as THREE from "./vendor/three.module.js";
import {planVolley} from "./arrow-volley.js?v=00f7fa8b6226";
import {arrowPoint,blockedArrowTile} from "./arrow-projectile.js?v=11b767f4abea";
import {landingDisk} from "./landing-prediction.js?v=1f603649b076";

// Pick one representative shooter, without advancing gameplay randomness.
export function previewVolley(shooters,center,target,settings,cell){
  const diameter=2*Math.round(settings.arrowNoFireSize/2);
  let best=Infinity,origin=null;
  for(const s of shooters){
    const p=s.position;
    if(!s.userData.alive||blockedArrowTile(target,p,cell,diameter))continue;
    const distance=(p.x-center.x)**2+(p.z-center.z)**2;
    if(distance<best){best=distance;origin={x:p.x,y:p.y+.7,z:p.z}}
  }
  if(!origin)return null;
  const [{shot}]=planVolley([origin],[target],settings,()=>0,cell);
  return {shot,disk:landingDisk([target],settings.arrowSpread,cell)};
}

export function createAimPreview(scene){
  const steps=48;
  const geometry=new THREE.BufferGeometry(),indices=[];
  const positions=new THREE.BufferAttribute(new Float32Array((steps+1)*6),3).setUsage(THREE.DynamicDrawUsage);
  const uv=new THREE.BufferAttribute(new Float32Array((steps+1)*4),2).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position",positions);
  geometry.setAttribute("uv",uv);
  for(let i=0;i<steps;i++){
    const a=2*i;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  geometry.setIndex(indices);
  const uniforms={tint:{value:new THREE.Color()},opacity:{value:1},period:{value:1},shift:{value:0},rim:{value:.03}};
  function makeMesh(geo,fragment){
    const material=new THREE.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;
        uniform vec3 tint;
        uniform float opacity,period,shift,rim;
        void main(){
          ${fragment}
          gl_FragColor=vec4(tint,opacity*alpha);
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
    float alpha=(.12+.88*smoothstep(1.-rim-aa,1.-rim,d))*(1.-smoothstep(1.-aa,1.,d));`);
  ring.rotation.x=-Math.PI/2;
  const trail=makeMesh(geometry,`
    float dash=abs(fract((v.x-shift)/max(.001,period))-.5);
    float aa=min(.16,fwidth(v.x)/max(.001,period));
    float alpha=period>0.?1.-smoothstep(.31-aa,.31+aa+.001,dash):1.;`);
  trail.frustumCulled=false;
  const p=new THREE.Vector3(),prev=new THREE.Vector3(),ray=new THREE.Vector3();
  const tangent=new THREE.Vector3(),offset=new THREE.Vector3(),back=new THREE.Vector3();
  function hide(){ring.visible=trail.visible=false}
  function draw({shot,disk},camera,b,time){
    uniforms.tint.value.setHex(b.arrowAimColor);
    uniforms.opacity.value=b.arrowAimOpacity/100;
    const radius=disk.radius*b.arrowAimSize/100;
    uniforms.rim.value=Math.min(1,b.arrowAimRingWidth/radius);
    ring.visible=b.arrowAimRing;
    ring.position.set(disk.x,.055,disk.z);
    ring.scale.setScalar(radius*2);
    trail.visible=b.arrowAimTrail;
    if(!trail.visible)return;
    uniforms.period.value=b.arrowAimDash;
    uniforms.shift.value=time*b.arrowAimSpeed;
    back.set(0,0,1).applyQuaternion(camera.quaternion);
    const depth=Math.max(.01,ray.subVectors(camera.position,ring.position).dot(back));
    let distance=0;
    for(let i=0;i<=steps;i++){
      const a=arrowPoint(shot,shot.delay+shot.duration*i/steps);
      p.set(a.x,a.y,a.z);
      if(i)distance+=prev.distanceTo(p);
      prev.copy(p);
      tangent.set(a.dx,a.dy,a.dz);
      ray.subVectors(camera.position,p);
      offset.crossVectors(tangent,ray).setLength(.5*b.arrowAimWidth*ray.dot(back)/depth);
      positions.setXYZ(2*i,p.x-offset.x,p.y-offset.y,p.z-offset.z);
      positions.setXYZ(2*i+1,p.x+offset.x,p.y+offset.y,p.z+offset.z);
      uv.setXY(2*i,distance,0);uv.setXY(2*i+1,distance,1);
    }
    positions.needsUpdate=uv.needsUpdate=true;
  }
  return {draw,hide,ring,trail};
}
