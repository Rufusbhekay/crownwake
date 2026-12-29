// Blender's two leaf origins sit on their front hinges. Cover the full
// opening until the leaves are flush again. Positions are in world units.
export function hingedGrate(model,scene){
  const leaves=["GateLeft","GateRight"].map(name=>scene.getObjectByName(name));
  const data=model.userData;
  let time=0,blocked=false;
  const barriers=leaves.map(()=>({position:{x:0,z:0},userData:{obstacle:{}}}));
  function pose(progress){
    const angle=progress*progress*(3-2*progress)*77*Math.PI/180;
    for(const leaf of leaves)leaf.rotation.x=angle;
  }
  function align(){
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
  function step(dt,allies,enemies,enabled){
    let next=enabled?(time+dt)%8:0;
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
