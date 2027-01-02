// Blender's two leaf origins sit on their front hinges. Cover the full
// opening until the leaves are flush again. Positions are in world units.
const swing=77*Math.PI/180;
const easeOpen=p=>p*p*(3-2*p);
const closeAngle=(p,strength)=>swing*((1-strength)*easeOpen(p)+strength*p*(2-p));
// Swing back from the hard stop without rotating through the frame.
// Fade into the closing pose while leaving the physical opening unchanged.
function dangle(age,remaining){
  const amplitude=(2+6*Math.exp(-1.35*age))*Math.PI/180;
  const fade=easeOpen(Math.min(1,(remaining-.45)/.24));
  return amplitude*fade*Math.sin(Math.PI*age/.56)**2;
}
function rebound(seconds,strength,duration,settings){
  if(seconds>=duration||!strength)return 0;
  const t=seconds/duration;
  const amplitude=(settings.grateSlamAngle??4)*Math.PI/180*strength;
  const angle=amplitude*(1-t)**2*Math.sin(2*(settings.grateSlamCycles??2)*Math.PI*t);
  return Math.abs(angle)<1e-10?0:angle;
}

export function hingedGrate(model,scene,downward=false){
  const leaves=scene.dropLeaves??["GateLeft","GateRight"].map(name=>scene.getObjectByName(name));
  const data=model.userData;
  let time=0,blocked=false,cycled=false;
  const barriers=leaves.map(()=>({position:{x:0,z:0},userData:{obstacle:{}}}));
  // Allow flush seams by retracting the projecting edge during a swing.
  function fitLeaf(leaf){
    const {span,railHeight,centerZ}=leaf.userData;
    if(!span)return;
    const angle=leaf.rotation.x,shift=railHeight*Math.sin(angle);
    if(leaf.cutRim)leaf.cutRim.visible=Math.abs(angle)>1e-5;
    leaf.position.z=centerZ+span/2-Math.max(0,shift);
    leaf.scale.z=Math.min(1,(span-Math.abs(shift))/(span*Math.cos(angle)));
  }
  function pose(progress){
    const angle=easeOpen(progress)*swing;
    for(const leaf of leaves){
      leaf.rotation.x=downward?-angle:angle;
      if(downward)fitLeaf(leaf);
    }
  }
  function align(){
    if(downward)return;
    scene.updateWorldMatrix(true,false);
    const m=scene.matrixWorld.elements;
    barriers.forEach((barrier,i)=>{
      const x=leaves[i].position.x;
      barrier.position.x=m[12]+m[0]*x;
      barrier.position.z=m[14]+m[2]*x;
      const o=barrier.userData.obstacle;
      o.halfX=Math.abs(m[0])+Math.abs(m[8])*.94;
      o.halfZ=Math.abs(m[2])+Math.abs(m[10])*.94;
    });
  }
  function occupied(unit){
    if(!unit.visible||!unit.userData.alive)return false;
    const half=unit.userData.collisionHalf;
    return barriers.some(({position,userData:{obstacle:o}})=>
      Math.abs(unit.position.x-position.x)<o.halfX+half.x&&Math.abs(unit.position.z-position.z)<o.halfZ+half.z);
  }
  // Transform feet into the grate plane so rotation and non-uniform scale
  // never turn the bridge or the solid frame into a hazard.
  // The margin is in world units even on rotated, stretched or scaled placements.
  function margin(distance,m){
    return {x:distance/Math.hypot(m[0],m[2]),z:distance/Math.hypot(m[8],m[10])};
  }
  function previewBounds(distance,draw){
    scene.updateWorldMatrix(true,false);
    const pad=margin(distance,scene.matrixWorld.elements);
    for(const leaf of leaves){
      const {halfX=1,halfZ=.92,centerZ=0}=leaf.userData;
      draw(scene,leaf.position.x,centerZ,halfX,halfZ,pad);
    }
  }
  function checkFalls(dt,allies,enemies,fall,speed,distance){
    scene.updateWorldMatrix(true,false);
    const m=scene.matrixWorld.elements;
    const det=m[0]*m[10]-m[8]*m[2];
    if(Math.abs(det)<1e-9)return;
    const pad=margin(distance,m);
    for(const units of [allies,enemies])for(const unit of units){
      if(!unit.userData.alive)continue;
      const dx=unit.position.x-m[12],dz=unit.position.z-m[14];
      const z=(dz*m[0]-dx*m[2])/det;
      const x=(dx*m[10]-dz*m[8])/det;
      for(const leaf of leaves){
        const state=leaf.userData;
        const edgeX=Math.abs(x-leaf.position.x)-(state.halfX??1);
        const edgeZ=Math.abs(z-(state.centerZ??0))-(state.halfZ??.92);
        if(edgeX>=pad.x||edgeZ>=pad.z)continue;
        state.trapTime=1.95;
        // A nearby soldier opens the door, but only unsupported feet can fall.
        const open=(state.openFraction||0)+dt*speed/.16;
        if(edgeX<0&&edgeZ<0&&(distance===0||open>=.5)){
          fall(unit);
          break;
        }
      }
    }
  }
  function step(dt,allies,enemies,enabled,fall,speed=1,distance=0,settings={}){
    const strength=(settings.grateSlamStrength??100)/100;
    const duration=settings.grateSlamDuration??.3;
    let next=enabled?(time+dt)%8:0;
    if(downward){
      for(const leaf of leaves){
        const state=leaf.userData;
        const remaining=(state.trapTime||0)-dt;
        state.trapTime=enabled?Math.max(0,remaining):0;
        // Carry the part of this frame after contact into the visual bounce.
        if(!enabled)state.settleAge=undefined;
        else if(remaining<=0&&state.openFraction)state.settleAge=-remaining;
        else if(state.settleAge!=null)state.settleAge+=dt;
        if(state.settleAge>=duration)state.settleAge=undefined;
      }
      if(enabled&&fall&&dt>0)checkFalls(dt,allies,enemies,fall,speed,distance);
      for(const leaf of leaves){
        const state=leaf.userData;
        const goal=Math.min(1,state.trapTime/.45);
        const p=enabled?Math.min(goal,(state.openFraction||0)+dt*speed/.16):0;
        const previous=state.openFraction||0;
        state.openFraction=p;
        if(!enabled||!state.trapTime){
          leaf.rotation.x=rebound(state.settleAge??duration,strength,duration,settings);
        }else if(p===goal&&goal<1){
          leaf.rotation.x=-closeAngle(p,strength);
        }else if(p>=1){
          // A soldier lingering on the trigger extends the hold without restarting the swing.
          state.dangleAge=previous<1?Math.max(0,dt-(1-previous)*.16/speed):(state.dangleAge??0)+dt;
          leaf.rotation.x=-swing+dangle(state.dangleAge,state.trapTime);
        }else if(p>previous){
          // Resume from the visible angle if a soldier interrupts the return.
          const fraction=1-easeOpen(1-p)/easeOpen(1-previous);
          leaf.rotation.x+=(-swing-leaf.rotation.x)*fraction;
        }
        fitLeaf(leaf);
      }
      return false;
    }
    if(!blocked&&next>2.5){
      align();
      if(allies.some(occupied)||enemies.some(occupied))next=2.5;
    }
    cycled=enabled&&(cycled||next<time||dt>=8);
    time=next;
    const open=time>2.5;
    if(enabled&&time>7)for(const leaf of leaves)leaf.rotation.x=closeAngle(8-time,strength);
    else if(enabled&&time<duration&&cycled)for(const leaf of leaves)leaf.rotation.x=-rebound(time,strength,duration,settings);
    else pose(Math.max(0,Math.min(1,time-2.5,8-time)));
    if(open===blocked)return false;
    blocked=open;
    data.barriers=open?barriers:null;
    return true;
  }
  function openingAt(point){
    scene.updateWorldMatrix(true,false);
    const p=scene.worldToLocal(point.clone());
    return leaves.some(({position,userData:d})=>(d.trapTime||d.openFraction)&&
      Math.abs(p.x-position.x)<(d.halfX??1)+.35&&Math.abs(p.z-(d.centerZ??0))<(d.halfZ??.92)+.35);
  }
  return {step,align,pose,previewBounds,openingAt,frame:scene.getObjectByName("SquareFrame")};
}
