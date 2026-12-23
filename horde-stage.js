import * as THREE from "./vendor/three.module.js";
import { prepareBodyGradient } from "./soldier-feedback.js?v=effect-preview2";

// A menu-only diorama. Geometry and the grid material belong to the game.
// Keep simulation objects, the game camera and editor settings out of the preview.
export function mountStage(canvas, {soldier, grid, loader, boxURL, bombURL, skyLight, sun, exposure}) {
  const modelScale=1.3;
  const soldierSpacing=.24*modelScale;
  const crateContact=.38*modelScale;
  const bombContact=.34*modelScale;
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

  const base=paint(0x293e45), rim=paint(0x52666b), accent=paint(0x38d7c4);
  block(world,13.68,.36,9.68,base,0,-.46,0);
  block(world,13.85,.2,9.85,rim,0,-.21,0);
  const surface=grid.clone();
  surface.map=grid.map.clone();
  surface.map.repeat.x=1.4;
  surface.map.needsUpdate=true;
  textures.add(surface.map);materials.add(surface);
  const floor=block(world,14,.14,10,surface,0,-.07,0);
  floor.receiveShadow=true;
  for(const side of [-1,1]){
    for(const x of [-3.9,3.9]){
      block(world,.8,.09,.035,accent,x*1.5,-.41,4.84*side);
      block(world,.035,.09,.8,accent,6.84*side,-.41,x);
    }
  }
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
    actor.position.set(5.5*Math.sin(i*4.2+.4),0,3.8*Math.cos(i*2.47));
    return {actor,dyes,velocity:new THREE.Vector3(),goal:actor.position.clone(),wait:0,retreat:0};
  });
  const chips=[paint(0xf4ae55),paint(0x81461c),paint(0xd88335)];
  const debris=Array.from({length:15},(_,i)=>block(world,.08,.08,.08,chips[i%3],0,0,0));
  // Props belong to this preview only. Reuse the game assets without spawning gameplay entities.
  function prop(url, height, x, z){
    const root=new THREE.Group();
    root.position.set(x,0,z);
    world.add(root);
    if(url)loader.load(url,({scene:model})=>{
      const bounds=new THREE.Box3().setFromObject(model);
      const center=bounds.getCenter(new THREE.Vector3());
      model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
      root.scale.setScalar(height/Math.max(.01,bounds.max.y-bounds.min.y));
      model.traverse(part=>{
        if(!part.isMesh)return;
        part.castShadow=true;
        geometries.add(part.geometry);
        for(const m of [part.material].flat()){
          materials.add(m);
          for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
        }
      });
      if(stopped){release();return}
      root.add(model);
      dirty=true;
    });
    return root;
  }
  const bomb=prop(bombURL,.38*modelScale,3.6,-2.25);
  const blast=new THREE.Group();
  blast.scale.setScalar(.46*modelScale);
  blast.position.copy(bomb.position);
  world.add(blast);
  const sparks=[0xff6b00,0xffc314,0xfff69d].map(color=>{
    const m=paint(color);
    m.emissive.setHex(color);
    m.emissiveIntensity=1.75;
    return m;
  });
  const smoke=paint(0x505366);
  const puffShape=new THREE.DodecahedronGeometry(.48);
  geometries.add(puffShape);
  const burst=Array.from({length:22},(_,i)=>{
    if(i<16)return block(blast,.42,.42,.42,sparks[i%3],0,0,0);
    const puff=new THREE.Mesh(puffShape,smoke);
    blast.add(puff);
    return puff;
  });
  function animateBlast(age){
    blast.visible=age<1.6;
    if(!blast.visible)return;
    burst.forEach((mesh,i)=>{
      const puff=i>=16;
      const p=THREE.MathUtils.clamp((age-(puff ? .12:0)-i%4*.035)/(puff?1.36:.81),0,1);
      const angle=i*2.4, r=(puff ? .55:1.85)*p*(.5+i%5*.22);
      mesh.position.set(Math.cos(angle)*r,.16+(puff?2.75*p:Math.sin(p*Math.PI)*(.55+i%4*.42)),Math.sin(angle)*r);
      mesh.rotation.set(p*3,angle,p*4);
      mesh.scale.setScalar(Math.sin(Math.PI*p)*(puff?1.2:.65+i%3*.4));
    });
  }
  let dirty=true, last=-Infinity, turn=0, target=0, frame, state={};
  const touchDisplay=matchMedia("(pointer:coarse)");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setDrawingBufferSize(w,h,Math.min(touchDisplay.matches?1.35:1.75,devicePixelRatio));
    const scale=Math.max(17.9/w,10.35/h);
    camera.left=-w*scale/2;camera.right=-camera.left;
    camera.top=h*scale/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    dirty=true;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const observerState=new MutationObserver(sync);
  observerState.observe(canvas,{attributes:true,attributeFilter:["data-unit","data-secondary","data-count","data-speed","data-peer","data-view"]});
  function sync(){
    state={...canvas.dataset};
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
  // Steer independently between waypoints. Impacts depend on actual distance,
  // so changing horde size or speed cannot set off an unattended bomb.
  let bombDelay=0,boxDelay=0,hits=0,age=Infinity,chipAge=Infinity;
  const impact=new THREE.Vector3();
  function stepIsland(dt){
    const room=state.view==="room";
    bombDelay=Math.max(0,bombDelay-dt);
    boxDelay=Math.max(0,boxDelay-dt);
    age+=dt;
    chipAge+=dt;
    crate.visible=!room&&!boxDelay&&crate.children.length>0;
    bomb.visible=!room&&!bombDelay&&bomb.children.length>0;
    const speed=.85+.34*Number(state.speed);
    const count=Number(state.count);
    for(const [i,unit] of squad.entries()){
      const {actor,velocity,goal}=unit;
      if(!actor.visible)continue;
      const p=actor.position;
      const raider=crate.visible&&i<Math.min(3,Math.max(1,count-1));
      const scout=bomb.visible&&i===count-1&&(!raider||count===1&&hits>=3);
      let pace=speed*(.63+.09*(i%4));
      unit.wait-=dt;
      if(scout){
        goal.copy(bomb.position);
        pace=speed*1.28;
      }else if(raider){
        const a=i*2.094+.53*hits;
        const r=unit.retreat>0?1.25:.27*modelScale;
        goal.set(crate.position.x+r*Math.cos(a),0,crate.position.z+r*Math.sin(a));
        pace=unit.retreat>0?speed:3.2*speed;
        unit.retreat=Math.max(0,unit.retreat-dt);
      }else if(unit.wait<=0||p.distanceToSquared(goal)<.06){
        goal.set((Math.random()-.5)*12.4,0,(Math.random()-.5)*8.4);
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
      p.x=THREE.MathUtils.clamp(p.x,-6.6,6.6);
      p.z=THREE.MathUtils.clamp(p.z,-4.6,4.6);
      if(crate.visible&&p.distanceToSquared(crate.position)<crateContact**2){
        p.sub(crate.position).setLength(crateContact).add(crate.position);
        if(raider&&!unit.retreat){
          unit.retreat=.56+.15*Math.random();
          chipAge=0;
          impact.copy(crate.position);
          if(++hits>=8){hits=0;boxDelay=2.3;crate.visible=false}
        }
      }
      if(bomb.visible&&p.distanceToSquared(bomb.position)<bombContact**2){
        age=0;bombDelay=7;bomb.visible=false;
        for(const friend of squad){
          const delta=friend.actor.position.clone().sub(bomb.position);
          if(delta.length()<1.7){
            friend.velocity.copy(delta).setLength(5);
            friend.wait=0;
          }
        }
      }
    }
    if(boxDelay>0&&chipAge>.7&&crate.position.equals(impact)){
      crate.position.set(-4+Math.random()*5.5,0,-2.8+Math.random()*5.6);
    }
    crate.scale.y=1+(chipAge<.28 ? .11*Math.sin(chipAge*23)*Math.exp(-chipAge*8):0);
    animateBlast(room?Infinity:age);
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
