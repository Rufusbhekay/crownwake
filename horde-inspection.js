import * as THREE from "./vendor/three.module.js";
import {prepareBodyGradient} from "./soldier-feedback.js?v=070f7903e7c0";

export function hordeFormation(count,thumbnail=false){
    count=Math.max(1,Math.min(40,Math.round(Number(count))||1));
    if(thumbnail)return [[-.56,-.12],[.12,-.40],[.66,.14],[-.18,.52]];
    const cols=Math.ceil(Math.sqrt(count*1.4)),rows=Math.ceil(count/cols),positions=[];
    for(let row=0;row<rows;row++){
      const n=Math.min(cols,count-positions.length);
      for(let j=0;j<n;j++)positions.push([(j-(n-1)/2)*.95,(row-(rows-1)/2)*.98]);
    }
    return positions;
  }

// One renderer serves both the eight visible gallery cards and the interactive
// detail view. The actual loaded game model is cloned, never modified.
export function createHordeInspection(canvas,getModel,gradientStart=0){
  let renderer,scene,formation,camera,floor,sun,actors=[],materials=[],current,angle=0,pointer,frame=0,buffer="";
  const handlers=new AbortController(),eventOptions={signal:handlers.signal};
  const observer=new ResizeObserver(()=>schedule());
  observer.observe(canvas);
  function init(){
    if(renderer)return;
    const model=getModel();
    if(!model)throw Error("Horde model not ready");
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!matchMedia("(pointer: coarse)").matches,preserveDrawingBuffer:true});
    renderer.setClearColor(0,0);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff9eb,0x6e716d,2.3));
    sun=new THREE.DirectionalLight(0xffffff,3.2);
    sun.position.set(-3,9,4);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:30});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=.025;
    scene.add(sun);
    floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.27}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.02;floor.receiveShadow=true;scene.add(floor);
    formation=new THREE.Group();scene.add(formation);
    camera=new THREE.OrthographicCamera(-3,3,2,-2,.01,50);
    for(let i=0;i<40;i++){
      const holder=new THREE.Group(),visual=model.clone(true),dyes=[];
      visual.traverse(mesh=>{
        if(!mesh.isMesh)return;
        mesh.castShadow=true;mesh.receiveShadow=true;
        const clone=m=>{const mat=m.clone();materials.push(mat);dyes.push(mat);return mat};
        mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
      });
      prepareBodyGradient(visual,{value:gradientStart},.12,0xa9a9a9);
      holder.add(visual);formation.add(holder);actors.push({holder,dyes});
    }
  }
  function paint(profile,thumb){
    const count=thumb?4:Math.max(1,Math.min(40,Math.round(profile.count)||1)),positions=hordeFormation(count,thumb);
    let radius=.8;
    for(const [i,{holder,dyes}] of actors.entries()){
      holder.visible=i<count;
      if(!holder.visible)continue;
      const [x,z]=positions[i];holder.position.set(x,0,z);radius=Math.max(radius,Math.hypot(x,z)+.55);
      for(const mat of dyes){
        mat.color?.setHex(profile.tint);
        mat.userData.chPrimaryUniform?.value.setHex(profile.tint);
        mat.userData.chSecondaryUniform?.value.setHex(profile.secondary);
      }
    }
    return radius;
  }
  function draw(profile,w,h,thumb=false){
    init();
    const radius=paint(profile,thumb),aspect=w/h;
    formation.rotation.y=thumb?0:angle;
    const size=thumb?1.08:Math.max(1.1,radius*.68+.64,(radius+.4)/Math.max(.5,aspect));
    camera.left=-size*aspect;camera.right=size*aspect;
    camera.top=size;camera.bottom=-size;
    camera.position.set(4,3.7,7);camera.lookAt(0,.55,0);
    camera.updateProjectionMatrix();
    const ratio=thumb?1:Math.min(devicePixelRatio||1,1.65),key=[w,h,ratio].join(":");
    if(buffer!==key){renderer.setDrawingBufferSize(w,h,ratio);buffer=key}
    renderer.render(scene,camera);
  }
  function schedule(){
    if(frame||!current)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(!current||!canvas.clientWidth||!canvas.clientHeight)return;
      try{draw(current,canvas.clientWidth,canvas.clientHeight)}catch{canvas.dispatchEvent(new Event("previewerror"))}
    });
  }
  canvas.addEventListener("pointerdown",e=>{
    if(!current||!e.isPrimary)return;
    pointer={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId);
  },eventOptions);
  canvas.addEventListener("pointermove",e=>{
    if(!pointer||!e.isPrimary)return;
    angle=pointer.angle+(e.clientX-pointer.x)*5/Math.max(1,canvas.clientWidth);schedule();
  },eventOptions);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,()=>{pointer=null},eventOptions);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();canvas.dispatchEvent(new Event("previewerror"))},eventOptions);
  return {
    thumbnail(profile){draw(profile,344,200,true);return canvas.toDataURL("image/png")},
    show(profile){current=profile;angle=0;schedule()},
    hide(){current=null;pointer=null;if(frame)cancelAnimationFrame(frame);frame=0},
    rotate(){if(current){angle+=Math.PI/2;schedule()}},
    dispose(){current=null;if(frame)cancelAnimationFrame(frame);frame=0;pointer=null;observer.disconnect();handlers.abort();
      for(const mat of materials)mat.dispose();floor?.geometry.dispose();floor?.material.dispose();sun?.shadow.dispose();renderer?.dispose();
      renderer=null;actors=[];materials=[];
    }
  };
}
