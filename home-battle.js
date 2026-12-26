// Only the staging is specific to Home. Campaign owns every actor, action,
// effect, item, timer and frame of the battle.
export function openingPositions(positions,focus,right,detection){
  const radius=Math.min(7,detection*.45);
  const at=sign=>({x:focus.x+sign*radius*right.x,z:focus.z+sign*radius*right.z});
  return [at(-1),at(1),...positions.slice(2)];
}

// Idle groups can cross the camera's field of view again. The ordinary
// Campaign AI still interrupts this journey for opponents, loot and recovery.
export function homeWaypoint(focus,random){
  const angle=random()*Math.PI*2,radius=2+random()*4;
  return {x:focus.x+Math.cos(angle)*radius,z:focus.z+Math.sin(angle)*radius};
}
