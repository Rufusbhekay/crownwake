import {battlefieldCorners} from "./map-window.js?v=5e53faee3176";
import {onGrate} from "./grate-pickups.js?v=97bafc69900d";

// Sample in the same axes as the playable border, including rotated square maps.
export function campaignSpawn(bounds,grates,radius,enemies,clearance,random=Math.random){
  const [a,b,,d]=battlefieldCorners(bounds);
  const width=Math.hypot(b.x-a.x,b.z-a.z),depth=Math.hypot(d.x-a.x,d.z-a.z);
  const inset=radius+0.5;
  if(Math.min(width,depth)<2*inset)return null;
  let best=null,score=-1;
  function tryPoint(u,v){
    u=(inset+u*(width-2*inset))/width;
    v=(inset+v*(depth-2*inset))/depth;
    const p={x:a.x+(b.x-a.x)*u+(d.x-a.x)*v,z:a.z+(b.z-a.z)*u+(d.z-a.z)*v};
    if(onGrate(grates,p,radius))return false;
    let nearest=Infinity;
    for(const enemy of enemies)nearest=Math.min(nearest,Math.hypot(enemy.x-p.x,enemy.z-p.z));
    if(nearest>score){best=p;score=nearest}
    return nearest>=clearance+radius;
  }
  for(let i=0;i<128;i++)if(tryPoint(random(),random()))return best;
  // Crowded maps may lack full enemy clearance. Never relax grate exclusion.
  if(!best){
    for(let x=0;x<=64;x++)for(let z=0;z<=64;z++){
      if(tryPoint(x/64,z/64))return best;
    }
  }
  return best;
}
