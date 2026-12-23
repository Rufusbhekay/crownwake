import * as THREE from "./vendor/three.module.js";
import { prepareBodyGradient } from "./soldier-feedback.js?v=070f7903e7c0";

// A menu-only diorama. Geometry and the grid material belong to the game.
// Keep simulation objects, the game camera and editor settings out of the preview.
export function mountStage(canvas, {soldier, grid, loader, boxURL, skyLight, sun, exposure}) {
  const modelScale=1.3;
  const soldierSpacing=.24*modelScale;
  const crateContact=.38*modelScale;
  const width=14*.7, depth=10;
  const limitX=width/2-.4,limitZ=depth/2-.4;
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:!matchMedia("(pointer: coarse)").matches});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-8,8,6,-6,.1,80);
  camera.position.set(10,12,17);
  camera.lookAt(0,.12,0);
  scene.add(world, skyLight.clone());
  const key = new THREE.DirectionalLight(sun.color,sun.intensity);
  key.position.set(-6,10,6);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:36});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(512,512);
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

  // Keep the side walls flush with the grid, including when the board turns.
  const wall=block(world,width,1,depth,paint(0x417480),0,0,0);
  const edge=paint(0x48d7c5);
  edge.emissive.setHex(0x136159);
  block(world,width,.055,depth,edge,0,-.1675,0);
  const surface=grid.clone();
  surface.map=grid.map.clone();
  surface.map.repeat.x=width/depth;
  surface.map.needsUpdate=true;
  textures.add(surface.map);materials.add(surface);
  const floor=block(world,width,.14,depth,surface,0,-.07,0);
  floor.receiveShadow=true;
  const crate=new THREE.Group();
  crate.position.set(.32,0,.35);
  world.add(crate);
  let stopped=false;
  loader.load(boxURL, ({scene:model})=>{
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    const size=bounds.getSize(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(.47*modelScale/size.x);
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
  const squad = Array.from({length:40},(_,i)=>{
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
    actor.scale.setScalar(.3*modelScale);
    actor.position.set((limitX-.6)*Math.sin(i*4.2+.4),0,(limitZ-.6)*Math.cos(i*2.47));
    return {actor,dyes,velocity:new THREE.Vector3(),goal:actor.position.clone(),wait:0,retreat:0};
  });
  const chips=[paint(0xf4ae55),paint(0x81461c),paint(0xd88335)];
  const debris=Array.from({length:15},(_,i)=>block(world,.08,.08,.08,chips[i%3],0,0,0));
  let dirty=true, last=-Infinity, turn=0, target=0, frame, state={};
  const touchDisplay=matchMedia("(pointer:coarse)");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  // Frame the playable surface using its own layout box. Extend only the
  // lower edge of the camera so the extra wall never shrinks the soldiers.
  const stage=canvas.parentElement, body=stage.closest(".hq-body");
  let bufferReady=false;
  function resize(){
    const w=stage.clientWidth, topHeight=stage.clientHeight;
    if(!w||!topHeight)return;
    const h=body.getBoundingClientRect().bottom-stage.getBoundingClientRect().top;
    if(h<=0)return;
    canvas.style.height=h+"px";
    // Reallocating a live WebGL buffer on a menu switch can blank it on
    // mobile WebKit. Keep the touch buffer and reframe via the camera below.
    if(!touchDisplay.matches||!bufferReady){
      renderer.setDrawingBufferSize(w,h,Math.min(touchDisplay.matches?1.35:1.75,devicePixelRatio));
      bufferReady=true;
    }
    const scale=Math.max(17.9/w,10.35/topHeight);
    camera.left=-w*scale/2;camera.right=-camera.left;
    camera.top=topHeight*scale/2;camera.bottom=camera.top-h*scale;
    // Account for the far corner and the viewing angle at any rotation.
    wall.scale.y=(Math.hypot(width,depth)/2-camera.bottom)*1.3;
    wall.position.y=-.195-wall.scale.y/2;
    camera.far=50+wall.scale.y;
    camera.updateProjectionMatrix();
    dirty=true;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  observer.observe(body);
  observer.observe(stage.parentElement);
  const observerState=new MutationObserver(sync);
  observerState.observe(canvas,{attributes:true,attributeFilter:["data-unit","data-secondary","data-count","data-speed","data-peer","data-view"]});
  function sync(){
    const viewChanged=state.view!==canvas.dataset.view;
    state={...canvas.dataset};
    if(viewChanged)resize();
    const peer=state.view==="room"&&state.peer;
    for(const [i,unit] of squad.entries()){
      const tint=Number(peer&&i>=5?state.peer:state.unit);
      unit.actor.visible=i<(peer?10:Number(state.count));
      for(const m of unit.dyes) {
        m.color.setHex(tint);
        m.userData.chPrimaryUniform.value.setHex(tint);
        m.userData.chSecondaryUniform.value.setHex(Number(state.secondary));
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
  let boxDelay=0,hits=0,chipAge=Infinity;
  const impact=new THREE.Vector3();
  function stepIsland(dt){
    const room=state.view==="room";
    if(!room&&boxDelay>0){
      boxDelay=Math.max(0,boxDelay-dt);
      if(!boxDelay){
        crate.position.set((Math.random()*2-1)*(limitX-1.3),0,(Math.random()*2-1)*(limitZ-1.3));
      }
    }
    chipAge+=dt;
    crate.visible=!room&&!boxDelay&&crate.children.length>0;
    const speed=.85+.34*Number(state.speed);
    const count=Number(state.count);
    for(const [i,unit] of squad.entries()){
      const {actor,velocity,goal}=unit;
      if(!actor.visible)continue;
      const p=actor.position;
      const raider=crate.visible&&i<Math.min(3,count);
      let pace=speed*(.63+.09*(i%4));
      unit.wait-=dt;
      if(raider){
        const a=i*2.094+.53*hits;
        const r=unit.retreat>0?1.25:.27*modelScale;
        goal.set(crate.position.x+r*Math.cos(a),0,crate.position.z+r*Math.sin(a));
        pace=unit.retreat>0?speed:3.2*speed;
        unit.retreat=Math.max(0,unit.retreat-dt);
      }else if(unit.retreat||unit.wait<=0||p.distanceToSquared(goal)<.06){
        unit.retreat=0;
        goal.set((Math.random()*2-1)*(limitX-.4),0,(Math.random()*2-1)*(limitZ-.4));
        if(room&&state.peer)goal.x=(i<5?-1:1)*(.55+.88*Math.abs(goal.x));
        unit.wait=2.5+Math.random()*4;
      }
      const dx=goal.x-p.x,dz=goal.z-p.z;
      const d=Math.max(.01,Math.hypot(dx,dz));
      const ease=1-Math.exp(-(raider?14:4)*dt);
      velocity.x+=(pace*dx/d-velocity.x)*ease;
      velocity.z+=(pace*dz/d-velocity.z)*ease;
      p.addScaledVector(velocity,dt);
      for(let j=0;j<i;j++){
        const other=squad[j].actor.position;
        const x=p.x-other.x,z=p.z-other.z,len=Math.hypot(x,z);
        if(len>0&&len<soldierSpacing){
          p.x+=x*(soldierSpacing-len)/len;
          p.z+=z*(soldierSpacing-len)/len;
        }
      }
      p.x=THREE.MathUtils.clamp(p.x,-limitX,limitX);
      p.z=THREE.MathUtils.clamp(p.z,-limitZ,limitZ);
      if(crate.visible&&p.distanceToSquared(crate.position)<crateContact**2){
        p.sub(crate.position).setLength(crateContact).add(crate.position);
        if(raider&&!unit.retreat){
          unit.retreat=.56+.15*Math.random();
          chipAge=0;
          impact.copy(crate.position);
          if(++hits>=8){
            hits=0;boxDelay=2.3;crate.visible=false;
            for(const member of squad)member.wait=0;
          }
        }
      }
    }
    crate.scale.y=1+(chipAge<.28 ? .11*Math.sin(chipAge*23)*Math.exp(-chipAge*8):0);
    debris.forEach((piece,i)=>{
      const p=chipAge/(.35+i%3*.09),angle=i*2.4;
      piece.visible=!room&&p<1;
      if(!piece.visible)return;
      const r=modelScale*(.19+p*(.32+i%4*.11));
      piece.position.set(impact.x+r*Math.sin(angle),modelScale*(.04+(1-p)*(.19+Math.sin(p*Math.PI)*.3)),impact.z+r*Math.cos(angle));
      piece.rotation.set(i+p*5,angle,p*3);
      piece.scale.setScalar((1-p)*.72*modelScale);
    });
  }
  function render(now){
    frame=requestAnimationFrame(render);
    if(document.hidden||(reduced.matches&&!dirty))return;
    if(!dirty&&now-last<1000/(touchDisplay.matches?24:30)-.5)return;
    const dt=reduced.matches?0:Math.min(.065,(now-last)/1000);
    turn=reduced.matches?target:THREE.MathUtils.lerp(turn,target,1-Math.exp(-.014*(now-last)));
    dirty=Math.abs(turn-target)>.001;
    last=now;
    world.rotation.y=turn;
    stepIsland(dt);
    renderer.render(scene,camera);
  }
  sync();frame=requestAnimationFrame(render);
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
