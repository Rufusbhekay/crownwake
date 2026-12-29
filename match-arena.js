import {framing} from "./battlefield-input.js?v=e34d2fa4a7f2";
import {fieldView} from "./match-view.js?v=03101de3790e";
import {earnCoins} from "./horde-roster.js?v=8c6aa88db922";
import * as THREE from "./vendor/three.module.js";
import {createArena} from "./match-sim.js?v=af7641874780";

export function playMatch(session,{renderer,grid,skyLight,sun,heroes,...assets}){
  const {mode,players,me,send,moves}=session;
  const game=createArena(mode,players,session.seed??(players.length===1?Date.now():0)),mine=game.units[me];
  const gems=mode==="gem",shared=players.length>1;
  const el=id=>document.getElementById(id);
  const hud=el("arena"),status=el("arena-info"),canvas=renderer.domElement;
  hud.hidden=false;
  document.body.classList.add("matching");
  el("arena-name").textContent=gems?"Gem Grab":"Showdown";
  const scene=new THREE.Scene(),cam=assets.camera.clone();
  const offset=new THREE.Vector3(11,18,18).multiplyScalar(1/assets.cameraZoom);
  const focus=new THREE.Vector3(mine.x/10,0,mine.z/10);
  cam.position.copy(focus).add(offset);

  const key=new THREE.DirectionalLight(sun.color,sun.intensity);
  key.position.set(-10,25,8);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:70});
  key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0005;
  scene.add(key,key.target,skyLight.clone());
  const mesh=(geo,mat)=>{
    const m=new THREE.Mesh(geo,mat);scene.add(m);return m;
  };
  const flat=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const ground=grid.clone();ground.map=grid.map.clone();ground.map.repeat.set(200/(3*assets.TILE_SIZE),200/(3*assets.TILE_SIZE));ground.map.needsUpdate=true;
  const floor=mesh(new THREE.PlaneGeometry(200,200),ground);
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  const ring=(radius,width,color)=>{
    const r=mesh(new THREE.RingGeometry(radius-width,radius,96),flat(color));
    r.rotation.x=-Math.PI/2;r.position.y=.035;return r;
  };
  const border=gems?ring(1,.012,0x91f8db):null,cursor=ring(.64,.09,0xffda83);
  cursor.visible=false;
  if(gems)ring(2.6,.08,0x9bfae2);
  const field=fieldView(scene,game,assets);
  const edge=gems?null:squareMask(scene,ground);
  let credited=0;
  const wallet=document.createElement("span");
  wallet.style.color="#955606";wallet.textContent="● 0";
  hud.querySelector("header").append(wallet);
  const prism=new THREE.BoxGeometry(.32,1.08,.32);
  const shade=[];
  for(let i=0;i<prism.attributes.position.count;i++){
    const v=prism.attributes.position.getY(i)>0?1:.16;shade.push(v,v,v);
  }
  prism.setAttribute("color",new THREE.Float32BufferAttribute(shade,3));
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3();
  const teams=game.units.map(u=>{
    const tint=heroes[u.id-1].tint;
    const colour=u===mine?tint:game.units.some(v=>(v.i<u.i||v===mine)&&v.id===u.id)?
      new THREE.Color().setHSL((.06+u.i*.618)%1,.72,.55):tint;
    const group=new THREE.InstancedMesh(prism,new THREE.MeshStandardMaterial({vertexColors:true}),40);
    group.userData.base=new THREE.Color(colour);
    group.castShadow=true;group.frustumCulled=false;scene.add(group);
    const tag=document.createElement("div");
    tag.className="arena-tag"+(u===mine?" mine":"");
    tag.innerHTML="<b></b><i></i>";hud.append(tag);
    return {group,tag,x:u.x/10,z:u.z/10};
  });
  const jewels=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.72),new THREE.MeshStandardMaterial({color:0x41ffda,emissive:0x05d6ad,flatShading:true}),64);
  jewels.frustumCulled=false;scene.add(jewels);
  const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  let pending=null,ended=false,disconnected=false,lastSync=performance.now();
  const started=lastSync-session.tick*100;
  function layout(){
    const w=innerWidth,h=innerHeight;
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,1.5));
    cam.aspect=w/h;cam.zoom=framing(w,h);
    cam.setViewOffset(w,h,0,assets.cameraVerticalOffset*h,w,h);
    cam.lookAt(focus.x,.4,focus.z);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  layout();window.addEventListener("resize",layout);
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||ended||!mine.hp)return;
    e.stopImmediatePropagation();
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
    ray.ray.intersectPlane(plane,point);
    const limit=gems?150:450,bound=n=>Math.round(Math.max(-limit,Math.min(limit,n*10)));
    pending=[bound(point.x),bound(point.z)];
    cursor.position.set(pending[0]/10,.05,pending[1]/10);cursor.visible=true;
    if(!shared){moves.push([game.tick+1,me,...pending]);pending=null}
  },true);
  function finish(title){
    if(ended)return;
    ended=true;
    if(shared)send("leave").catch(()=>{});
    el("arena-result").textContent=title;
    el("arena-result").hidden=false;
    el("arena-exit").textContent="Home";
  }
  el("arena-exit").onclick=()=>{finish("Left match");location.reload()};
  window.addEventListener("pagehide",()=>finish("Match ended"),{once:true});
  async function sync(){
    if(ended)return;
    const move=pending;pending=null;
    try{
      const data=await send("sync",{move,offset:moves.length});
      if(ended)return;
      moves.push(...data.moves);
      game.advance(data.tick,moves);
      lastSync=performance.now();disconnected=false;
    }catch{
      disconnected=true;
      pending??=move;
      if(performance.now()-lastSync>5500)return finish("Connection lost");
    }
    setTimeout(sync,170);
  }
  game.advance(session.tick,moves);
  if(shared)sync();
  let last=started;
  function render(now){
    if(ended)return;
    const ease=1-Math.exp(-Math.max(0,now-last)/95);last=now;
    if(!shared)game.advance(Math.floor((now-started)/100),moves);
    if(edge)edge.value=game.radius/10;
    else border.scale.setScalar(game.radius/10);
    focus.lerp(point.set(mine.x/10,0,mine.z/10),ease*.5);
    cam.position.copy(focus).add(offset);cam.lookAt(focus.x,.4,focus.z);cam.updateMatrixWorld();
    key.target.position.copy(focus);key.position.set(focus.x-10,22.5,focus.z+8.75);
    field.draw(now);
    if(mine.earned>credited){
      earnCoins(mine.earned-credited);credited=mine.earned;
      wallet.textContent="● "+credited;
    }
    const labels=[];
    let alive=0;
    game.units.forEach((u,i)=>{
      const row=teams[i],{group,tag}=row;
      tag.hidden=!u.hp;group.visible=!!u.hp;
      if(!u.hp)return;
      alive++;
      row.x+=(u.x/10-row.x)*ease;row.z+=(u.z/10-row.z)*ease;
      if(u===mine&&(!u.target||Math.hypot(row.x-cursor.position.x,row.z-cursor.position.z)<.5))cursor.visible=false;
      const count=u.members.length;
      field.soldiers(u,group,ease);
      const below=row.z>6;
      point.set(row.x,below?0:1.9,row.z+(below?1:-1)*Math.sqrt(count)*.46).project(cam);
      if(Math.abs(point.x)>1||Math.abs(point.y)>1||point.z>1){tag.hidden=true;return}
      const x=Math.max(28,Math.min(innerWidth-28,(point.x+1)*innerWidth/2));
      const y=(1-point.y)*innerHeight/2+(below?26:0);
      labels.push({tag,x,y,below,priority:u===mine?2:u.bot?0:1});
      tag.firstChild.textContent=(u===mine?"YOU":u.bot?"AI":"P"+(i+1))+"  "+(gems?"◆ "+u.gems:count);
      tag.lastChild.style.width=u.hp/u.max*100+"%";
    });
    // Keep the player's marker closest to their formation during crowded fights.
    labels.sort((a,b)=>b.priority-a.priority);
    const gap=innerWidth<530?21:28;
    labels.forEach((label,i)=>{
      const {x,tag,below}=label;
      let y=label.y;
      for(let n=0;n<i;n++){
        if(!labels.some((v,k)=>k<i&&Math.abs(v.x-x)<gap*2.5&&Math.abs(v.y-y)<gap))break;
        y+=below?gap:-gap;
      }
      label.y=y;
      tag.style.left=x+"px";tag.style.top=y+"px";
    });
    field.flush();
    jewels.count=game.drops.length;
    game.drops.forEach((g,i)=>{
      matrix.makeRotationY(now/480+i);matrix.setPosition(g.x/10,.64+.12*Math.sin(now/300+i),g.z/10);
      jewels.setMatrixAt(i,matrix);
    });
    jewels.instanceMatrix.needsUpdate=true;
    const seconds=Math.max(0,Math.ceil((game.limit-game.tick)/10));
    el("arena-clock").textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
    const leader=game.units.find(u=>u.hold);
    const bots=game.units.filter(u=>u.bot).length;
    status.textContent=disconnected?"Reconnecting…":mine.respawn>game.tick?"Respawning in "+Math.ceil((mine.respawn-game.tick)/10):
      game.tick<30?(players.length+" online · "+bots+" AI").replace("1 online","You"):
      gems?(leader?(leader===mine?"Hold":"Stop the leader")+" · "+Math.ceil((150-leader.hold)/10)+"s":"Collect 10 gems · Hold for 15s"):
      alive+" hordes left · Stay inside the square";
    renderer.render(scene,cam);
    if(game.winner!==null)finish(game.winner===me?"Victory":game.winner===-1?"Draw":"Defeat");
    else if(!gems&&!mine.hp)finish("Eliminated");
    else requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}
// Test each rendered fragment against the same square as the simulation.
function squareMask(scene,ground){
  const edge={value:45},seen=new WeakSet();
  function prepare(obj){
    if(!obj.isMesh)return;
    for(const mat of [].concat(obj.material)){
      if(seen.has(mat)||mat.isShaderMaterial)continue;
      seen.add(mat);
      const floor=mat===ground;
      mat.customProgramCacheKey=()=>floor?"zone-ground":"zone-object";
      mat.onBeforeCompile=shader=>{
        shader.uniforms.safeEdge=edge;
        shader.vertexShader="varying vec2 zoneXZ;\n"+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
          vec4 zonePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            zonePoint=instanceMatrix*zonePoint;
          #endif
          zoneXZ=(modelMatrix*zonePoint).xz;`);
        shader.fragmentShader="varying vec2 zoneXZ; uniform float safeEdge;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          float outsideZone=max(abs(zoneXZ.x),abs(zoneXZ.y))-safeEdge;
          if(outsideZone>=0.) outgoingLight=${floor?"vec3(.115,.075,.085)":"vec3(.38,.38,.38)"};
          ${floor?"if(abs(outsideZone)<.12) outgoingLight=vec3(1.,.28,.05);":""}
          #include <opaque_fragment>`);
      };
    }
  }
  scene.add=function(...objects){for(const obj of objects)obj.traverse(prepare);return THREE.Scene.prototype.add.apply(this,objects)};
  scene.traverse(prepare);
  return edge;
}
