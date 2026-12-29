// Blender's two leaf origins sit on their front hinges. Cover the full
// opening until the leaves are flush again. Positions are in world units.
export function hingedGrate(model,scene,downward=false){
  const leaves=scene.dropLeaves??["GateLeft","GateRight"].map(name=>scene.getObjectByName(name));
  const data=model.userData;
  let time=0,blocked=false;
  const barriers=leaves.map(()=>({position:{x:0,z:0},userData:{obstacle:{}}}));
  function pose(progress){
    const angle=progress*progress*(3-2*progress)*77*Math.PI/180;
    for(const leaf of leaves)leaf.rotation.x=downward?-angle:angle;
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
  function checkFalls(allies,enemies,fall){
    scene.updateWorldMatrix(true,false);
    const m=scene.matrixWorld.elements;
    const det=m[0]*m[10]-m[8]*m[2];
    if(Math.abs(det)<1e-9)return;
    for(const units of [allies,enemies])for(const unit of units){
      if(!unit.userData.alive)continue;
      const dx=unit.position.x-m[12],dz=unit.position.z-m[14];
      const z=(dz*m[0]-dx*m[2])/det;
      const x=(dx*m[10]-dz*m[8])/det;
      for(const leaf of leaves){
        if(Math.abs(x-leaf.position.x)<(leaf.userData.halfX??1)&&
           Math.abs(z-(leaf.userData.centerZ??0))<(leaf.userData.halfZ??.92)){
          // Each contact holds this panel open, including a second horde.
          leaf.userData.trapTime=Math.max(leaf.userData.trapTime||0,1.95);
          fall(unit);
          break;
        }
      }
    }
  }
  function step(dt,allies,enemies,enabled,fall,speed=1){
    let next=enabled?(time+dt)%8:0;
    if(downward){
      for(const leaf of leaves){
        const state=leaf.userData;
        state.trapTime=enabled?Math.max(0,(state.trapTime||0)-dt):0;
      }
      if(enabled&&fall&&dt>0)checkFalls(allies,enemies,fall);
      for(const leaf of leaves){
        const state=leaf.userData;
        const goal=Math.min(1,state.trapTime/.45);
        const p=enabled?Math.min(goal,(state.openFraction||0)+dt*speed/.16):0;
        state.openFraction=p;
        leaf.rotation.x=-p*p*(3-2*p)*77*Math.PI/180;
      }
      return false;
    }
    if(!blocked&&next>2.5){
      align();
      if(allies.some(occupied)||enemies.some(occupied))next=2.5;
    }
    time=next;
    const open=time>2.5;
    pose(Math.max(0,Math.min(1,time-2.5,8-time)));
    if(open===blocked)return false;
    blocked=open;
    data.barriers=open?barriers:null;
    return true;
  }
  return {step,align,pose,frame:scene.getObjectByName("SquareFrame")};
}
