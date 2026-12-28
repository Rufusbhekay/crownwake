// Keep the first landing point fixed as staggered arrows arrive and leave.
export function createLandingPredictions(cell){
  const groups=[];
  const radius=2*cell;
  function begin(){
    for(const group of groups)group.active=false;
  }
  function track(shot,elapsed,enemy){
    if(elapsed<shot.delay||elapsed-shot.delay>=shot.duration)return;
    const {x,z}=shot.to;
    let group=groups.find(g=>g.enemy===enemy&&(x-g.x)**2+(z-g.z)**2<=cell*cell);
    if(!group){
      group={x,z,enemy,radius};
      groups.push(group);
    }
    group.active=true;
  }
  function end(){
    for(let i=groups.length-1;i>=0;i--)if(!groups[i].active)groups.splice(i,1);
    return groups;
  }
  return {begin,track,end};
}
