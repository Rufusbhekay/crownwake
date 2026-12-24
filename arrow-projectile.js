export const embeddedSeconds=8,embeddedLimit=80;
export const arrowDefaults={arrowScale:2,arrowSpeed:18,arrowArc:5,arrowSpread:.5,arrowDamage:10,arrowStagger:.7};
export const arrowBounds={arrowScale:[.25,5],arrowSpeed:[4,50],arrowArc:[0,15],arrowSpread:[0,3],arrowDamage:[1,50],arrowStagger:[0,3]};

// Coordinates and arc height use world units, time uses seconds.
export function arrowPoint(shot,elapsed){
  const t=Math.max(0,Math.min(1,(elapsed-shot.delay)/shot.duration));
  const progress=Math.pow(t,1.3);
  return {
    x:shot.from.x+(shot.to.x-shot.from.x)*progress,
    y:shot.from.y+(shot.to.y-shot.from.y)*progress+4*shot.arc*progress*(1-progress),
    z:shot.from.z+(shot.to.z-shot.from.z)*progress,
    dx:shot.to.x-shot.from.x,
    dy:shot.to.y-shot.from.y+4*shot.arc*(1-2*progress),
    dz:shot.to.z-shot.from.z,
    visible:elapsed>=shot.delay,done:t>=1
  };
}
