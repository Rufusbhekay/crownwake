import {GRATE_HALF} from "./grate-floor.js?v=0e28598dde6d";

// The two V3 parts share a top-centre pivot. The outer frame never moves.
export const squareGrateDefaults={grateFrameWidth:.32,grateGap:.09,grateFrameDepth:.48};
export const squareGrateBounds={grateFrameWidth:[.12,.95],grateGap:[0,.5],grateFrameDepth:[.1,2]};

export function squareGrateParts(content){
  const frame=content.getObjectByName("SquareFrame"),grid=content.getObjectByName("SquareGrid");
  const loops=[];
  frame.traverse(mesh=>{
    if(!mesh.isMesh)return;
    // Only the inside bevel moves. Keep the template immutable for other placements.
    const original=mesh.geometry.attributes.position;
    mesh.geometry=mesh.geometry.clone();
    const inside=[];
    for(let i=0;i<original.count;i++){
      const x=Math.abs(original.getX(i)),z=Math.abs(original.getZ(i));
      if(Math.hypot(Math.max(0,x-3.092),Math.max(0,z-3.092))<.45)inside.push(i);
    }
    loops.push({geometry:mesh.geometry,original,inside});
  });
  let lastWidth;
  return settings=>{
    const half=GRATE_HALF-settings.grateFrameWidth;
    if(lastWidth!==settings.grateFrameWidth){
      for(const {geometry,original,inside} of loops){
        const pos=geometry.attributes.position;
        for(const i of inside){
          pos.setX(i,original.getX(i)*half/3.28);
          pos.setZ(i,original.getZ(i)*half/3.28);
        }
        pos.needsUpdate=true;
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
      lastWidth=settings.grateFrameWidth;
    }
    frame.scale.y=settings.grateFrameDepth/.48;
    grid.scale.x=grid.scale.z=(half-settings.grateGap)/3.19;
    grid.scale.y=settings.grateDepth;
  };
}
