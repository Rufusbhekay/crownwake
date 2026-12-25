export const embeddedSeconds=15;
export const arrowDefaults={arrowCurve:1,arrowStrength:80,arrowScale:2,arrowLength:1,arrowSpeed:18,arrowArc:5,arrowSpread:.5,arrowDamage:10,arrowStagger:.7};
export const arrowBounds={arrowCurve:[0,3],arrowStrength:[0,100],arrowScale:[.25,5],arrowLength:[.5,3],arrowSpeed:[4,50],arrowArc:[0,15],arrowSpread:[0,3],arrowDamage:[1,50],arrowStagger:[0,3]};

// Apply easing to distance along the arc, including steep shots.
const arcLengths=new WeakMap();
const segments=64;
function pathLengths(shot){
  let lengths=arcLengths.get(shot);
  if(!lengths){
    lengths=new Float64Array(segments+1);
    const horizontal=Math.hypot(shot.to.x-shot.from.x,shot.to.z-shot.from.z)/segments;
    const rise=shot.to.y-shot.from.y;
    for(let i=1;i<=segments;i++){
      const vertical=(rise+4*shot.arc*(1-(2*i-1)/segments))/segments;
      lengths[i]=lengths[i-1]+Math.hypot(horizontal,vertical);
    }
    arcLengths.set(shot,lengths);
  }
  return lengths;
}
export function timeArrow(shot,speed){
  shot.duration=Math.max(.6,pathLengths(shot)[segments]/speed);
  return shot;
}
function flightProgress(shot,t){
  if(t===0||t===1)return t;
  const lengths=pathLengths(shot);
  const curve=shot.arrowCurve??arrowDefaults.arrowCurve;
  const strength=(shot.arrowStrength??arrowDefaults.arrowStrength)/100;
  const eased=curve===1?t*t:curve===2?t*(2-t):curve===3?t*t*(3-2*t):t;
  const distance=lengths[segments]*(t+strength*(eased-t));
  let lo=0,hi=segments;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(lengths[mid]<distance)lo=mid;
    else hi=mid;
  }
  const span=lengths[hi]-lengths[lo];
  return span?(lo+(distance-lengths[lo])/span)/segments:t;
}

// Coordinates and arc height use world units, time uses seconds.
export function arrowPoint(shot,elapsed){
  const t=Math.max(0,Math.min(1,(elapsed-shot.delay)/shot.duration));
  const progress=flightProgress(shot,t);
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
