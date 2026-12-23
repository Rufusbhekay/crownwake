import * as THREE from "./vendor/three.module.js";
import { prepareBodyGradient } from "./soldier-feedback.js?v=effect-preview2";

// A menu-only diorama. Geometry and the grid material belong to the game.
// Keep simulation objects, the game camera and editor settings out of the preview.
export function mountStage(canvas, {soldier, grid, loader, boxURL, skyLight, sun, exposure}) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-8,8,6,-6,.1,80);
  camera.position.set(10,14,17);
  camera.lookAt(0,.12,0);
  scene.add(world, skyLight.clone());
  const key = new THREE.DirectionalLight(sun.color,sun.intensity);
  key.position.set(-6,10,6);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:36});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(256,256);
  key.shadow.bias=-.0005;
  key.shadow.normalBias=.018;
  scene.add(key);

  const materials = new Set(), geometries = new Set(), textures = new Set();
  function paint(color) {
    const mat = new THREE.MeshStandardMaterial({color,roughness:.84});
    materials.add(mat);
    return mat;
  }
  function block(parent,w,h,d,mat,x,y,z) {
    const shape = new THREE.BoxGeometry(w,h,d);
    geometries.add(shape);
    const mesh = new THREE.Mesh(shape,mat);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }

  const base=paint(0x293e45), rim=paint(0x52666b), accent=paint(0x38d7c4);
  block(world,9.68,.36,9.68,base,0,-.46,0);
  block(world,9.85,.2,9.85,rim,0,-.21,0);
  const floor=block(world,10,.14,10,grid,0,-.07,0);
  floor.receiveShadow=true;
  for(const side of [-1,1]){
    for(const x of [-3.9,3.9]){
      block(world,.8,.09,.035,accent,x,-.41,4.84*side);
      block(world,.035,.09,.8,accent,4.84*side,-.41,x);
    }
  }
  const crate=new THREE.Group();
  crate.position.set(1.85,0,-.65);
  world.add(crate);
  let stopped=false;
  loader.load(boxURL, ({scene:model})=>{
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    const size=bounds.getSize(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(1.42/size.x);
    model.traverse(part=>{
      if(!part.isMesh)return;
      part.castShadow=part.receiveShadow=true;
      geometries.add(part.geometry);
      for(const m of [part.material].flat()){
        materials.add(m);
        for(const prop of Object.values(m))if(prop?.isTexture)textures.add(prop);
      }
    });
    if(stopped) { release(); return; }
    crate.add(holder);
    dirty=true;
  },undefined,()=>{crate.visible=false;dirty=true});
  const barBase = new THREE.MeshBasicMaterial({color:0x142029});
  const barFill = new THREE.MeshBasicMaterial({color:0x53d3d7});
  materials.add(barBase); materials.add(barFill);
  function healthBar(parent, height, fraction) {
    const pivot=new THREE.Group();
    parent.add(pivot);
    pivot.position.y=height;
    block(pivot,1.06,.14,.01,barBase,0,0,0);
    const fill=block(pivot,.94,.073,.01,barFill,0,0,.014);
    pivot.fill = value => {fill.scale.x=value;fill.position.x=-.47*(1-value)};
    pivot.fill(fraction);
    return pivot;
  }
  const boxBar=healthBar(crate,1.95,.74);
  const slots=[[-2.95,-1.36],[-1.86,-2.72],[-.62,-1.43],[-2.42,.29],[-1.11,1.26],[-2.1,2.78],[.14,2.49],[.22,-.14],[1.45,1.47],[3.56,.24]];
  const squad = slots.map(([x,z],i)=>{
    const actor = new THREE.Group();
    const visual = soldier.clone(true);
    const dyes=[];
    visual.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const clone=m=>{const next=m.clone(); materials.add(next); dyes.push(next);return next};
      mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
    });
    prepareBodyGradient(visual,{value:.02},.12,0x636a69);
    actor.add(visual);
    world.add(actor);
    const bar=[2,4,7,9].includes(i)?healthBar(actor,1.58,.5+i*.035):null;
    return {actor,x,z,dyes,bar};
  });
  const chips=[paint(0xf4ae55),paint(0x81461c),paint(0xd88335)];
  const debris=Array.from({length:15},(_,i)=>block(world,.08,.08,.08,chips[i%3],0,0,0));
  let dirty=true, last=-Infinity, turn=0, target=0, frame, state={};
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
    renderer.setSize(w,h,false);
    const scale=Math.max(14.65/w,10.1/h);
    camera.left=-w*scale/2;camera.right=-camera.left;
    camera.top=h*scale/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    dirty=true;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const observerState=new MutationObserver(sync);
  observerState.observe(canvas,{attributes:true,attributeFilter:["data-unit","data-peer","data-view"]});
  function sync(){
    if (state.unit===canvas.dataset.unit && state.peer===canvas.dataset.peer && state.view===canvas.dataset.view) return;
    state={...canvas.dataset};
    const color=Number(state.unit);
    for(const [i,unit] of squad.entries()){
      const tint=state.peer&&i>4?Number(state.peer):color;
      for(const m of unit.dyes) {
        m.color.setHex(tint);
        m.userData.chPrimaryUniform.value.setHex(tint);
      }
    }
    dirty=true;
  }
  function rotate(delta){target+=delta*Math.PI/2;dirty=true}
  let pointer;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    pointer={x:e.clientX,angle:turn};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!pointer||!e.isPrimary)return;
    target=pointer.angle+(e.clientX-pointer.x)*4/canvas.clientWidth;
    dirty=true;
  };
  canvas.onlostpointercapture=()=>{pointer=null};
  function render(now){
    frame=requestAnimationFrame(render);
    if(reduced.matches&&!dirty)return;
    if(!reduced.matches&&now-last<1000/30)return;
    const t=reduced.matches ? .45 : now/1000;
    turn=reduced.matches?target:THREE.MathUtils.lerp(turn,target,1-Math.exp(-.014*(now-last)));
    dirty=Math.abs(turn-target)>.001;
    last=now;
    world.rotation.y=turn;
    const looting=state.view!=="room";
    crate.visible=looting&&crate.children.length>1;
    const cycle=t*1.35;
    const phase=cycle%1;
    const impact=Math.exp(-phase*8);
    crate.scale.y=1+.065*impact*Math.sin(phase*22);
    const facing=new THREE.Quaternion().setFromAxisAngle(world.up,-turn).multiply(camera.quaternion);
    boxBar.quaternion.copy(facing);
    boxBar.fill(.92-.08*(Math.floor(cycle)%8));
    for(const [i,{actor,x,z,bar}] of squad.entries()){
      let px=x,pz=z;
      if(looting&&i>=7){
        const a=(cycle+(i-7)/3)%1;
        const d=1.05+.96*(a<.74?Math.sin(a/.74*1.57):Math.cos((a-.74)/.26*1.57));
        const angle=[2.89,1.67,.27][i-7]+.14*Math.sin(a*6.28);
        px=crate.position.x+Math.cos(angle)*d;pz=crate.position.z+Math.sin(angle)*d;
      }else{
        if(!looting&&state.peer){
          const group=i<5?-1:1;
          px=group*(2.15+Math.cos(i*2.51)*1.19);
          pz=1.72*Math.sin(i*2.51);
        }else if(!looting){
          const radius=i<3?1.05:2.78;
          const angle=i<3?i*2.094:i*.898;
          px=radius*Math.cos(angle);pz=radius*Math.sin(angle);
        }
        px+=.27*Math.sin(t*.73+i*7);pz+=.3*Math.cos(t*.87+i*2);
      }
      actor.position.set(px,0,pz);
      if(bar){bar.visible=looting;bar.quaternion.copy(facing)}
    }
    debris.forEach((piece,i)=>{
      piece.visible=crate.visible;
      const p=(cycle*3+i*.07)%1,angle=i*2.4;
      const r=.82+p*.91;
      piece.position.set(crate.position.x+r*Math.sin(angle),.06+(1-p)*(.48+Math.abs(Math.sin(p*6))*.35),crate.position.z+r*Math.cos(angle));
      piece.rotation.set(i+p*5,angle,p*3);
      piece.scale.setScalar((1-p)*1.5);
    });
    renderer.render(scene,camera);
  }
  sync();resize();frame=requestAnimationFrame(render);
  function release(){
    for(const resources of [textures, materials, geometries]){
      for(const resource of resources)resource.dispose();
      resources.clear();
    }
  }
  return {
    rotate,
    dispose(){
      stopped=true;cancelAnimationFrame(frame);
      observer.disconnect();observerState.disconnect();
      canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
      release();key.shadow.dispose();renderer.dispose();
    }
  };
}
