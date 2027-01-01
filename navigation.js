// Routes around rectangular obstacle footprints expanded by the soldier's clearance.
export function expandedObstacle(box, clearance = 0) {
  return { minX: box.minX-clearance, maxX: box.maxX+clearance, minZ: box.minZ-clearance, maxZ: box.maxZ+clearance };
}
export function pointInsideObstacle(point, box) {
  return point.x>box.minX && point.x<box.maxX && point.z>box.minZ && point.z<box.maxZ;
}
export function segmentHitsObstacle(a,b,box) {
  let first=0,last=1;
  for(const [start,delta,min,max] of [[a.x,b.x-a.x,box.minX,box.maxX],[a.z,b.z-a.z,box.minZ,box.maxZ]]){
    if(Math.abs(delta)<1e-9){if(start<=min||start>=max)return false;continue}
    const t1=(min-start)/delta,t2=(max-start)/delta;
    first=Math.max(first,Math.min(t1,t2));last=Math.min(last,Math.max(t1,t2));
    if(first>=last)return false;
  }
  return last>0&&first<1;
}
function nearestOutside(point,box,pad=.05){
  const options=[{x:box.minX-pad,z:point.z},{x:box.maxX+pad,z:point.z},{x:point.x,z:box.minZ-pad},{x:point.x,z:box.maxZ+pad}];
  return options.reduce((best,p)=>Math.hypot(p.x-point.x,p.z-point.z)<Math.hypot(best.x-point.x,best.z-point.z)?p:best);
}
// Project a blocked formation slot independently of the soldier's start.
// An escape waypoint is never the final destination of a move order.
export function projectDestination(goal,boxes){
  const inside=p=>boxes.some(box=>pointInsideObstacle(p,box));
  if(!inside(goal))return {x:goal.x,z:goal.z};
  let best=null,distance=Infinity;
  for(const b of boxes){
    for(const x of [goal.x,b.minX-.05,b.maxX+.05])for(const z of [goal.z,b.minZ-.05,b.maxZ+.05]){
      const d=(x-goal.x)**2+(z-goal.z)**2;
      if(d>0&&d<distance&&!inside({x,z})){best={x,z};distance=d}
    }
  }
  return best;
}
export function findObstaclePath(start,goal,obstacles,clearance=.3){
  const boxes=obstacles.map(box=>expandedObstacle(box,clearance));
  const startBox=boxes.find(box=>pointInsideObstacle(start,box));
  if(startBox)return [projectDestination(start,boxes)];
  const destination=projectDestination(goal,boxes);
  if(!destination)return [];
  const clear=(a,b)=>!boxes.some(box=>segmentHitsObstacle(a,b,box));
  if(clear(start,destination))return [destination];
  const nodes=[{x:start.x,z:start.z},destination];
  for(const box of boxes)for(const x of [box.minX-.05,box.maxX+.05])for(const z of [box.minZ-.05,box.maxZ+.05]){
    const point={x,z};if(!boxes.some(other=>pointInsideObstacle(point,other)))nodes.push(point);
  }
  const distance=nodes.map(()=>Infinity),previous=nodes.map(()=>-1),visited=new Set();distance[0]=0;
  for(let count=0;count<nodes.length;count++){
    let current=-1;
    for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(current<0||distance[i]<distance[current]))current=i;
    if(current<0||!Number.isFinite(distance[current])||current===1)break;
    visited.add(current);
    for(let i=1;i<nodes.length;i++){
      if(i===current||visited.has(i)||!clear(nodes[current],nodes[i]))continue;
      const cost=distance[current]+Math.hypot(nodes[i].x-nodes[current].x,nodes[i].z-nodes[current].z);
      if(cost<distance[i]){distance[i]=cost;previous[i]=current}
    }
  }
  if(!Number.isFinite(distance[1]))return [];
  const route=[];for(let i=1;i>0;i=previous[i])route.unshift(nodes[i]);return route;
}

// The permanent gem opening is a navigation-only obstacle, never a loot box.
// Rotated openings use their conservative world-space rectangular envelope.
export function gemShaftNavigation(position,half,c=1,s=0){
  if(!(half>0))return null;
  const extent=half*(Math.abs(c)+Math.abs(s));
  return {position,userData:{gemShaftNavigation:true,obstacle:{halfX:extent,halfZ:extent}}};
}
export function gemShaftBlocks(point,obstacles){
  return obstacles.some(({position,userData:{obstacle:o}})=>
    Math.abs(point.x-position.x)<=o.halfX&&Math.abs(point.z-position.z)<=o.halfZ);
}
// Protect against crossing a narrow hole in one simulation step (dash,
// lunge, crowd collision). Use the soldier's actual collision half extents.
export function stopAtGemShaft(start,end,shaft,half){
  const {position,userData:{obstacle:o}}=shaft;
  const box={minX:position.x-o.halfX-half.x-.015,maxX:position.x+o.halfX+half.x+.015,
    minZ:position.z-o.halfZ-half.z-.015,maxZ:position.z+o.halfZ+half.z+.015};
  if(pointInsideObstacle(start,box))return pointInsideObstacle(end,box)?nearestOutside(end,box,.015):null;
  if(!segmentHitsObstacle(start,end,box))return null;
  let entry=0;
  const dx=end.x-start.x,dz=end.z-start.z;
  if(Math.abs(dx)>1e-9)entry=Math.max(entry,Math.min((box.minX-start.x)/dx,(box.maxX-start.x)/dx));
  if(Math.abs(dz)>1e-9)entry=Math.max(entry,Math.min((box.minZ-start.z)/dz,(box.maxZ-start.z)/dz));
  const t=Math.max(0,entry-.015/Math.max(.015,Math.hypot(dx,dz)));
  // Keep the tangential part of the movement when the crowd pushes
  // against a face. Never project through the opening on a diagonal.
  const contact={x:start.x+dx*t,z:start.z+dz*t};
  if(contact.x<=box.minX||contact.x>=box.maxX)return {x:contact.x,z:end.z,slide:"z"};
  return {x:end.x,z:contact.z,slide:"x"};
}
