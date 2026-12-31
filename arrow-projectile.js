

export const embeddedSeconds=15;
export const arrowDefaults={arrowTrailVisible:true,arrowTrailLength:2.4,arrowTrailWidth:.07,arrowTrailOpacity:55,arrowTrailColor:0xfff4da,arrowNoFireSize:6,arrowNoFireOpacity:100,arrowGridVisible:true,arrowRingVisible:true,arrowGridWidth:1,arrowRingWidth:1,refillCount:3,enStartingArrows:10,startingArrows:120,arrowsPerPickup:60,arrowCountdown:1.5,refillRadius:1.5,refillSize:1,refillFloat:.14,refillGlow:.12,refillDelayMin:15,refillDelayMax:30,"arrowHeadSize":1,"arrowHeadWidth":1,"arrowHeadLength":1,"arrowHeadThickness":1,"arrowHeadMetalness":0.44,"arrowHeadRoughness":0.37,"arrowHeadEmission":0,"headTint":15726335,"arrowShaftLength":1,"arrowShaftThickness":1,"shaftTint":16777215,"arrowFrontBandWidth":1,"arrowFrontBandThickness":1,"arrowFrontBandMetalness":0.32,"frontBandTint":16756248,"arrowRearBandWidth":1,"arrowRearBandThickness":1,"arrowRearBandMetalness":0.32,"rearBandTint":16756248,featherRows:3,featherWidth:1,featherHeight:1,featherSpacing:1,featherPrimary:0xdb1938,featherSecondary:0xdb1938,arrowWobbleAngle:8,arrowWobbleDuration:0.45,arrowWobbleFrequency:12,arrowWobbleDamping:4,arrowCurve:1,arrowStrength:80,arrowScale:2,arrowLength:1,arrowSpeed:18,arrowArc:5,arrowSpread:.5,arrowDamage:10,enArrowRangeBonus:15,enArrowDamage:10,arrowWaves:1,enArrowWaves:1,arrowWaveDelay:1,enArrowWaveDelay:1,arrowStagger:.7};
export const arrowBounds={arrowTrailLength:[.25,16],arrowTrailWidth:[.01,.4],arrowTrailOpacity:[0,100],arrowTrailColor:[0,16777215],arrowNoFireSize:[2,12],arrowNoFireOpacity:[0,100],arrowGridWidth:[.025,3],arrowRingWidth:[.25,3],refillCount:[0,10],enStartingArrows:[0,500],startingArrows:[1,500],arrowsPerPickup:[1,500],arrowCountdown:[0,5],refillRadius:[.25,6],refillSize:[.25,3],refillFloat:[0,1],refillGlow:[0,2],refillDelayMin:[0,59],refillDelayMax:[1,60],"arrowHeadSize":[0.5,3],"arrowHeadWidth":[0.5,3],"arrowHeadLength":[0.5,3],"arrowHeadThickness":[0.5,3],"arrowHeadMetalness":[0,1],"arrowHeadRoughness":[0,1],"arrowHeadEmission":[0,3],"headTint":[0,16777215],"arrowShaftLength":[0.5,3],"arrowShaftThickness":[0.5,3],"shaftTint":[0,16777215],"arrowFrontBandWidth":[0.5,3],"arrowFrontBandThickness":[0.5,3],"arrowFrontBandMetalness":[0,1],"frontBandTint":[0,16777215],"arrowRearBandWidth":[0.5,3],"arrowRearBandThickness":[0.5,3],"arrowRearBandMetalness":[0,1],"rearBandTint":[0,16777215],featherRows:[1,3],featherWidth:[.25,3],featherHeight:[.25,1.5],featherSpacing:[.5,1.5],featherPrimary:[0,16777215],featherSecondary:[0,16777215],arrowWobbleAngle:[0,20],arrowWobbleDuration:[0,2],arrowWobbleFrequency:[1,20],arrowWobbleDamping:[0,10],arrowCurve:[0,3],arrowStrength:[0,100],arrowScale:[.25,5],arrowLength:[.5,6],arrowSpeed:[4,50],arrowArc:[0,15],arrowSpread:[0,3],arrowDamage:[1,150],enArrowRangeBonus:[0,50],enArrowDamage:[1,150],arrowWaves:[1,4],enArrowWaves:[1,4],arrowWaveDelay:[.1,5],enArrowWaveDelay:[.1,5],arrowStagger:[0,3]};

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
// One opening volley per opposing horde. Only record shots that actually launch.
const firedAt=new WeakMap();
export function recordEnemyVolley(state,aim,now){
  if(!firedAt.has(state))firedAt.set(state,new Set());
  firedAt.get(state).add(aim.group);
  state.nextVolley=now+3.5;
}
export function planEnemyVolley(state,now,origin,foes,range,cell,size=arrowDefaults.arrowNoFireSize,bonus=arrowDefaults.enArrowRangeBonus){
  if(!state.volleys||now<(state.nextVolley??0))return null;
  size=2*Math.round(size/2);
  const reach=p=>p.enemyHorde?range*(1+bonus/100):range;
  // A nearby rival calls for melee, even if its rear ranks are in bow range.
  if(foes.some(p=>p.enemyHorde&&blockedArrowTile(p,origin,cell,size)))return null;
  const targets=foes.filter(p=>!firedAt.get(state)?.has(p.group)&&
    Math.hypot(p.x-origin.x,p.z-origin.z)<=reach(p)&&!blockedArrowTile(p,origin,cell,size));
  let best=null,score=0;
  for(const p of targets){
    const x=(Math.floor(p.x/cell)+.5)*cell,z=(Math.floor(p.z/cell)+.5)*cell;
    if(Math.hypot(x-origin.x,z-origin.z)>reach(p)||blockedArrowTile({x,z},origin,cell,size))continue;
    let value=0;
    for(const q of targets){
      if(q.group!==p.group)continue;
      const miss=Math.hypot(q.x-x,q.z-z);
      if(miss<1.5)value+=1-.35*miss;
    }
    if(value>score){score=value;best={x,z,group:p.group}}
  }
  return best;
}
