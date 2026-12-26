export const startingVolleys=10;
export const enemyVolleys=3;
export const embeddedSeconds=15;
export const arrowDefaults={arrowNoFireSize:6,arrowNoFireOpacity:100,arrowGridVisible:true,arrowRingVisible:true,arrowGridWidth:1,arrowRingWidth:1,refillCount:3,refillAmount:2,refillRadius:1.5,refillSize:1,refillFloat:.14,refillGlow:.12,refillDelayMin:15,refillDelayMax:30,"arrowHeadSize":1,"arrowHeadWidth":1,"arrowHeadLength":1,"arrowHeadThickness":1,"arrowHeadMetalness":0.44,"arrowHeadRoughness":0.37,"arrowHeadEmission":0,"headTint":15726335,"arrowShaftLength":1,"arrowShaftThickness":1,"shaftTint":16777215,"arrowFrontBandWidth":1,"arrowFrontBandThickness":1,"arrowFrontBandMetalness":0.32,"frontBandTint":16756248,"arrowRearBandWidth":1,"arrowRearBandThickness":1,"arrowRearBandMetalness":0.32,"rearBandTint":16756248,featherRows:3,featherWidth:1,featherHeight:1,featherSpacing:1,featherPrimary:0xdb1938,featherSecondary:0xdb1938,arrowWobbleAngle:8,arrowWobbleDuration:0.45,arrowWobbleFrequency:12,arrowWobbleDamping:4,arrowCurve:1,arrowStrength:80,arrowScale:2,arrowLength:1,arrowSpeed:18,arrowArc:5,arrowSpread:.5,arrowDamage:10,arrowStagger:.7};
export const arrowBounds={arrowNoFireSize:[2,12],arrowNoFireOpacity:[0,100],arrowGridWidth:[.25,3],arrowRingWidth:[.25,3],refillCount:[0,10],refillAmount:[1,5],refillRadius:[.25,6],refillSize:[.25,3],refillFloat:[0,1],refillGlow:[0,2],refillDelayMin:[0,59],refillDelayMax:[1,60],"arrowHeadSize":[0.5,3],"arrowHeadWidth":[0.5,3],"arrowHeadLength":[0.5,3],"arrowHeadThickness":[0.5,3],"arrowHeadMetalness":[0,1],"arrowHeadRoughness":[0,1],"arrowHeadEmission":[0,3],"headTint":[0,16777215],"arrowShaftLength":[0.5,3],"arrowShaftThickness":[0.5,3],"shaftTint":[0,16777215],"arrowFrontBandWidth":[0.5,3],"arrowFrontBandThickness":[0.5,3],"arrowFrontBandMetalness":[0,1],"frontBandTint":[0,16777215],"arrowRearBandWidth":[0.5,3],"arrowRearBandThickness":[0.5,3],"arrowRearBandMetalness":[0,1],"rearBandTint":[0,16777215],featherRows:[1,3],featherWidth:[.25,3],featherHeight:[.25,1.5],featherSpacing:[.5,1.5],featherPrimary:[0,16777215],featherSecondary:[0,16777215],arrowWobbleAngle:[0,20],arrowWobbleDuration:[0,2],arrowWobbleFrequency:[1,20],arrowWobbleDamping:[0,10],arrowCurve:[0,3],arrowStrength:[0,100],arrowScale:[.25,5],arrowLength:[.5,3],arrowSpeed:[4,50],arrowArc:[0,15],arrowSpread:[0,3],arrowDamage:[1,50],arrowStagger:[0,3]};

// Variation is derived from the landing point so replaying a volley uses no extra random draws.
export function impactWobble(age,variation,settings){
  const t=age/settings.arrowWobbleDuration;
  if(age<=0||t>=1||!settings.arrowWobbleAngle)return 0;
  const phase=age*settings.arrowWobbleFrequency*(1+.08*variation)*2*Math.PI;
  const envelope=Math.exp(-settings.arrowWobbleDamping*t)*(1-t*t);
  return settings.arrowWobbleAngle*Math.PI/180*Math.sin(phase)*envelope;
}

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
  // Keep the editor arc for close shots. Add half that height per 10 extra
  // ground units before measuring the path, so speed follows the actual curve.
  const range=Math.hypot(shot.to.x-shot.from.x,shot.to.z-shot.from.z);
  shot.baseArc??=shot.arc;
  shot.arc=shot.baseArc*(1+Math.max(0,range-10)/20);
  arcLengths.delete(shot);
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

// Test the tap before tile snapping so the visible circle is the exact cutoff.
export function blockedArrowTile(point,origin,cell,size=arrowDefaults.arrowNoFireSize){
  const radius=size*cell/2;
  return (point.x-origin.x)**2+(point.z-origin.z)**2<=radius*radius;
}

// Both simulations pass visible, vulnerable opponents in world coordinates.
// Aim at a tile, never at a tracking target. Wait briefly for a better cluster.
const sightings=new WeakMap();
export function planEnemyVolley(state,now,origin,foes,range,cell,size,settings=arrowDefaults,roll=Math.random){
  if(!state.volleys)return null;
  // A continuous engagement gets one decision, even across many AI checks.
  if(now-(state.lastOpportunity??-Infinity)>1){
    state.volleyDecided=false;
    state.aimSince=null;
  }
  size=2*Math.round(size/2);
  // Lead steady motion by at most one tile. Never adjust the aim after launch.
  const previous=sightings.get(state),samples=new Map();
  sightings.set(state,{now,samples});
  const targets=[];
  for(const p of foes){
    const distance=Math.hypot(p.x-origin.x,p.z-origin.z);
    if(distance>range||blockedArrowTile(p,origin,cell,size))continue;
    const last=previous?.samples.get(p.key);
    if(p.key!=null)samples.set(p.key,{x:p.x,z:p.z});
    if(!last||now<=previous.now||now-previous.now>.5){targets.push(p);continue}
    const dx=p.x-last.x,dz=p.z-last.z;
    const lead=Math.min(cell/Math.max(.001,Math.hypot(dx,dz)),
      (Math.max(.6,distance/settings.arrowSpeed)+settings.arrowStagger*.5)/(now-previous.now));
    targets.push({x:p.x+dx*lead,z:p.z+dz*lead});
  }
  let best=null,score=0;
  for(const p of targets){
    const x=(Math.floor(p.x/cell)+.5)*cell,z=(Math.floor(p.z/cell)+.5)*cell;
    const distance=Math.hypot(x-origin.x,z-origin.z);
    if(distance>range||blockedArrowTile({x,z},origin,cell,size))continue;
    let value=0;
    for(const q of targets){
      const miss=Math.hypot(q.x-x,q.z-z);
      if(miss<1.5)value+=1-.35*miss;
    }
    if(value>score){score=value;best={x,z}}
  }
  if(!best){state.aimSince=null;return null}
  state.lastOpportunity=now;
  if(state.volleyDecided||now<(state.nextVolley??0))return null;
  state.aimSince??=now;
  const wait=score>=1.5 ? .35 : state.volleys===1?1.8:.8;
  if(now-state.aimSince<wait)return null;
  state.aimSince=null;
  state.volleyDecided=true;
  const halfway=(size*cell/2+range)/2;
  const far=Math.hypot(best.x-origin.x,best.z-origin.z)>=halfway;
  if(roll()>=(far ? .8 : .2))return null;
  state.nextVolley=now+3.5;
  return best;
}

// Stable burial depth for ground impacts, independent of camera and frame rate.
export function burialFraction({from,to,id=0}){
  let hash=id|0;
  for(const n of [from.x,from.z,to.x,to.z]){
    hash=Math.imul(hash^Math.round(n*1000),0x45d9f3b);
    hash^=hash>>>16;
  }
  return .2+.55*((hash>>>0)/4294967296);
}
