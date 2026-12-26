import * as THREE from "./vendor/three.module.js";
import {campaignMatch} from "./campaign-match.js?v=f3093c1dca7c";
import {heroKey} from "./horde-roster.js?v=fd6753a0843f";
import {arrowSizeFactor,visibleArrowPoint} from "./arrow-view.js?v=a0e34e300ab7";
import {createArrowTrails} from "./arrow-trail.js?v=0d77b1012480";

// Standalone, command-free match. No profile, wallet, relay or live battle objects.
export function homeMatch(settings,random=Math.random){
  const seed=Math.floor(random()*0x7fffffff);
  const pickup=["health","speed","invincible"][Math.floor(random()*3)];
  const config={...settings,squareCount:2,crateCount:0,tallCount:0,bombCount:0,refillCount:0,
    healthCount:0,energyCount:0,invincibleCount:0,shieldCount:0,roundSeconds:30,
    lootBoxHealth:65,invincibleDuration:3,energyDuration:5};
  config[pickup==="speed"?"energyCount":pickup+"Count"]=1;
  for(let i=1;i<=6;i++)config[heroKey(i,"chSoldierCount")]=7+Math.floor(random()*3);
  const game=campaignMatch([],seed,config,2);
  const lane=random()>.5?1:-1;
  for(const [i,b] of game.items.entries()){
    const sign=i===0?-1:1;
    Object.assign(b,{alive:true,renew:false,x:b.box?sign*(38+Math.round(random()*26)):0,
      z:b.box?sign*lane*32:lane*(10+Math.round(random()*22))});
  }
  return game;
}

// Use a new seat so the surviving horde keeps its real damage and recruits.
// This is confined to the attract screen. An eliminated player never respawns.
export function advanceHome(game,tick){
  while(game.tick<Math.min(game.limit,tick)){
    game.advance(game.tick+1,[]);
    if(game.reserve)continue;
    const living=game.units.filter(u=>u.hp);
    if(living.length!==1)continue;
    const survivor=living[0],source=game.units[0];
    const side=survivor.x>0?-1:1;
    const home={x:side*135,z:225};
    game.reserve={
      i:game.units.length,id:source.id,bot:true,stats:source.stats,life:source.life,
      speed:source.speed,damage:source.damage,rate:source.rate,count:8,volleys:1,
      hp:0,members:[],kills:0,earned:0,home,...home,respawn:game.tick+5,nextDecision:game.tick+5
    };
    game.units.push(game.reserve);
    game.items.push({kind:"box",box:true,alive:true,renew:false,hp:65,id:-1,x:side*40,z:58,collectAt:0});
    if(!game.items.some(b=>!b.box&&b.alive)){
      game.items.push({kind:survivor.hp<survivor.max?"health":"speed",alive:true,renew:false,id:-2,x:0,z:26,collectAt:0});
    }
  }
}

export function homeBattle({renderer,camera,zoom,grid,tileSize,skyLight,sun,settings,load,arrow}){
  const scene=new THREE.Scene(),eye=camera.clone(),key=sun.clone();
  key.position.set(-16,36,14);
  Object.assign(key.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.5,far:80});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(512,512);
  scene.add(key,skyLight.clone());
  const surface=grid.clone();
  surface.map=grid.map.clone();
  surface.map.repeat.set(16,16);
  surface.map.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(tileSize*16,tileSize*16),surface);
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  scene.add(floor);
  const geometry=new THREE.BoxGeometry(1,1,1);
  const pose=new THREE.Object3D(),color=new THREE.Color();
  const owned=[],batches=[];
  function batch(shape,material,count,shadow=false){
    const mesh=new THREE.InstancedMesh(shape,material,count);
    mesh.castShadow=shadow;mesh.frustumCulled=false;mesh.count=0;
    scene.add(mesh);batches.push(mesh);
    return mesh;
  }
  function blocks(mat,n,shadow){
    owned.push(mat);
    return batch(geometry,mat,n,shadow);
  }
  function block(mesh,x,y,z,w,h,d,tint,yaw=0){
    if(mesh.count===mesh.instanceMatrix.count)return;
    pose.position.set(x,y,z);pose.rotation.set(0,yaw,0);pose.scale.set(w,h,d);
    pose.updateMatrix();mesh.setMatrixAt(mesh.count,pose.matrix);
    mesh.setColorAt(mesh.count++,color.setHex(tint));
  }
  const soldiers=blocks(new THREE.MeshStandardMaterial(),64,true);
  soldiers.material.onBeforeCompile=shader=>{
    shader.vertexShader="varying float heightMix;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nheightMix=position.y+.5;");
    shader.fragmentShader="varying float heightMix;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.105,.12,.115),diffuseColor.rgb,smoothstep(.0,.95,heightMix));");
  };
  const chips=blocks(new THREE.MeshBasicMaterial(),128,false);
  const items=new Map(),templates=new Map();
  let disposed=false,dirty=true;
  for(const kind of ["box","health","speed","invincible"]){
    load(kind).then(source=>{
      if(disposed)return;
      const model=source.clone(true),bounds=new THREE.Box3().setFromObject(model);
      const scale=(kind==="box"?1.75:1.05)/Math.max(.01,bounds.getSize(new THREE.Vector3()).y);
      const center=bounds.getCenter(new THREE.Vector3());
      model.position.sub(center.setY(bounds.min.y));model.position.multiplyScalar(scale);
      model.scale.multiplyScalar(scale);
      model.traverse(m=>{if(m.isMesh)m.castShadow=true});
      templates.set(kind,model);dirty=true;
    }).catch(()=>{});
  }
  const arrows=new WeakMap(),trails=createArrowTrails(32),arrowParts=[];
  scene.add(trails.mesh);
  arrow.updateMatrixWorld(true);
  arrow.traverseVisible(part=>{
    if(part.isMesh)arrowParts.push([batch(part.geometry,part.material,32),part.matrixWorld.clone()]);
  });
  const transform=new THREE.Matrix4(),view=new THREE.Vector3(),axis=new THREE.Vector3(),cross=new THREE.Vector3();
  let game,time=0,last=-Infinity,finish=Infinity;
  function reset(){
    for(const obj of items.values())scene.remove(obj);
    items.clear();
    game=homeMatch(settings);
    time=0;finish=Infinity;
  }
  const focus=new THREE.Vector3(),left=new THREE.Vector3(-18,0,11).normalize();
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const mobile=matchMedia("(pointer:coarse)");
  function render(now){
    const resized=eye.aspect!==camera.aspect||eye.zoom!==camera.zoom;
    if(!dirty&&!resized&&(motion.matches||now-last<1000/(mobile.matches?20:30)-.6))return;
    if(!game||time>=finish||time>27)reset();
    if(!motion.matches)time+=Math.min(.1,(now-last)/1000);
    last=now;dirty=false;
    advanceHome(game,Math.floor(time*10)+1);
    if(!game.units.some(u=>u.hp)||(game.reserve&&game.tick>=game.reserve.respawn&&game.units.filter(u=>u.hp).length<2))finish=Math.min(finish,time+1.2);
    eye.copy(camera);
    focus.set(0,.4,0);
    if(eye.aspect>1.2)focus.addScaledVector(left,3.5/zoom);
    else focus.z=2/zoom;
    eye.position.set(11,18,18).multiplyScalar(1/zoom).add(focus);eye.position.y-=.4;
    eye.lookAt(focus);eye.updateMatrixWorld();
    view.set(0,0,1).applyQuaternion(eye.quaternion);
    for(const mesh of batches)mesh.count=0;
    const k=time*60%6,index=Math.floor(k)*4,f=k%1;
    for(const u of game.units)for(const s of u.members){
      const p=s.motion;
      const at=(i,fallback)=>p?p[index+i]*(1-f)+p[index+i+4]*f:fallback;
      const size=settings.enSize||.8,h=size*1.22;
      const tint=game.tick-s.hurt<2?0xffffff:game.tick<u.invincibleUntil?0xff3127:
        game.tick-s.healthAt<5?0x46ed88:game.tick<u.energyUntil?0x00bbff:u===game.reserve?0x8951eb:
        u.i>1?0xff932b:u.i?0x00c5c1:0xec183e;
      block(soldiers,at(0,s.x/10),h/2,at(1,s.z/10),size*.4,h,size*.4,tint,at(2,s.yaw||0));
    }
    for(const [b,obj] of items)if(!b.alive){scene.remove(obj);items.delete(b)}
    for(const b of game.items){
      if(!b.alive||!templates.has(b.kind))continue;
      if(!items.has(b)){
        const obj=new THREE.Group();obj.add(templates.get(b.kind).clone(true));
        scene.add(obj);items.set(b,obj);
      }
      const obj=items.get(b);
      obj.position.set(b.x/10,b.box?0:.23+.09*Math.sin(time*3),b.z/10);
      obj.rotation.y=b.box?0:time;
      obj.scale.setScalar(game.tick-b.hit<2 ? .92 : 1);
    }
    for(const burst of game.bursts){
      const age=(game.tick-burst.t)/7;
      for(let j=0;j<7;j++){
        const r=age*(1+j%3),size=.145*(1-age);
        block(chips,burst.x/10+r*Math.cos(j),.1+3*age*(1-age),burst.z/10+r*Math.sin(j),size,size,size,burst.kind==="box"?0xe2a247:0x342f2a,j);
      }
    }
    for(const coin of game.coins)block(chips,coin.x/10,coin.y||.13,coin.z/10,.17,.17,.05,0xffc142,time*3);
    trails.begin(settings);
    let n=0;
    for(const shot of game.arrows){
      if(n>=32)break;
      const p=visibleArrowPoint(shot,time-shot.born/10,eye,.015);
      if(!p.visible)continue;
      let obj=arrows.get(shot);
      if(!obj){obj=new THREE.Object3D();arrows.set(shot,obj)}
      obj.position.set(p.x,p.y,p.z).lerp(eye.position,p.pull||0);
      axis.set(p.dx,p.dy,p.dz).projectOnPlane(view).normalize();
      cross.crossVectors(axis,view);
      obj.quaternion.setFromRotationMatrix(transform.makeBasis(cross,axis,view));
      const size=settings.arrowScale*arrowSizeFactor(obj.position,focus,eye);
      obj.scale.set(size,size*settings.arrowLength,size);
      obj.updateMatrix();
      for(const [mesh,matrix] of arrowParts)mesh.setMatrixAt(mesh.count++,transform.multiplyMatrices(obj.matrix,matrix));
      trails.add(obj,view,.4456);
      n++;
    }
    trails.end();
    for(const mesh of batches)if(mesh.count){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,eye);
  }
  return {render,dispose(){
    disposed=true;key.shadow.dispose();geometry.dispose();surface.map.dispose();surface.dispose();floor.geometry.dispose();
    for(const mesh of batches)mesh.dispose();
    for(const m of owned)m.dispose();
    trails.mesh.geometry.dispose();trails.mesh.material.dispose();
  }};
}
