// Only the staging is specific to Home. Campaign owns every actor, action,
// effect, item, timer and frame of the battle.
export function openingPositions(positions,focus,right,detection,random=Math.random){
  // Stage a crossing on the camera's horizontal axis with some depth variation.
  const radius=Math.min(10,Math.max(8,detection*.5+3));
  const angle=(random()-.5)*.75;
  const x=radius*(right.x*Math.cos(angle)-right.z*Math.sin(angle));
  const z=radius*(right.z*Math.cos(angle)+right.x*Math.sin(angle));
  const at=sign=>({x:focus.x+sign*x,z:focus.z+sign*z});
  return [at(-1),at(1),...positions.slice(2)];
}

// Idle groups can cross the camera's field of view again. The ordinary
// Campaign AI still interrupts this journey for opponents, loot and recovery.
export function homeWaypoint(focus,random){
  const angle=random()*Math.PI*2,radius=2+random()*4;
  return {x:focus.x+Math.cos(angle)*radius,z:focus.z+Math.sin(angle)*radius};
}

// Saved slots can be identical. Pick once per Home horde so reinforcements
// match their team and surviving teams never change colour mid-fight.
const homeColours=[
  0xf28528,0x00c3ad,0xe33453,0x8bd530,0xab51ec,0xffcf36,
  0x24303c,0x2bb5ff,0xfa75bb,0x228248,0xf4f2e7,0x983e26,
  0x3446a5,0x74642d,0x622e75,0x158092
];
export function homeHordeColour(preferred,hordes){
  const used=hordes.map(h=>h.color);
  const contrast=colour=>Math.min(...used.map(other=>
    ((colour>>16)-(other>>16))**2+
    (((colour>>8)&255)-((other>>8)&255))**2+
    ((colour&255)-(other&255))**2));
  let best=preferred,score=-1;
  for(const colour of [preferred,...homeColours]){
    const distance=contrast(colour);
    if(distance>=100**2)return colour;
    if(distance>score){best=colour;score=distance}
  }
  // Extra rivals from loot can temporarily exceed the wave size.
  while(used.includes(best))best=(best+0x9e3779)&0xffffff;
  return best;
}
