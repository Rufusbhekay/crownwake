import {timeArrow,blockedArrowTile,arrowDefaults} from "./arrow-projectile.js?v=11b767f4abea";

// Positions and targets are in world units. The campaign grid is 18 units / 10 cells.
export function planVolley(origins,targets,cfg,random,cell=1.8,enemy=false){
  // Reserve the landing disk immediately. Repeated shots inherit the lead once.
  const warning=enemy ? .5 : 0;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Match the visible ring, centred on each shooter for this eligibility check.
  const diameter=2*Math.round((cfg.arrowNoFireSize??arrowDefaults.arrowNoFireSize)/2);
  const inRange=(from,to)=>!blockedArrowTile(to,from,cell,diameter);
  const eligible=origins.map((from,i)=>({from,i,aims:targets.filter(to=>inRange(from,to))}))
    .filter(s=>s.aims.length);
  if(!eligible.length)return [];
  const shots=[];
  for(let n=0;n<origins.length;n++){
    const {from,i,aims}=eligible[n%eligible.length];
    const aim=aims.length===1?aims[0]:aims[Math.floor(random()*aims.length)];
    const angle=random()*2*Math.PI,spread=Math.sqrt(random())*cfg.arrowSpread;
    const landing={x:aim.x+Math.cos(angle)*spread,y:aim.y,z:aim.z+Math.sin(angle)*spread};
    const to=inRange(from,landing)?landing:aim;
    const range=distance(from,to),tiles=range/cell;
    const t=Math.min(1,Math.max(0,(tiles-4)/3));
    const blend=t*t*(3-2*t);
    const low=Math.min(cfg.arrowArc,.14*range);
    const arc=low+(cfg.arrowArc-low)*blend;
    const repeat=n>=eligible.length;
    const delay=repeat?shots[n-eligible.length].shot.delay+.08:warning+random()*cfg.arrowStagger;
    const shot=timeArrow({from,to,arc,delay,arrowCurve:cfg.arrowCurve,
      arrowStrength:cfg.arrowStrength,damage:cfg.arrowDamage},cfg.arrowSpeed);
    // Soften only the short-flight discount. Fast starts cover more ground
    // in the first frames, so retain more of the normal 600 ms minimum.
    const fastStart=shot.arrowCurve===2?(shot.arrowStrength??arrowDefaults.arrowStrength)/100:0;
    const discount=.6-.25*fastStart;
    const short=Math.max(.22,Math.hypot(range,to.y-from.y,4*arc/Math.sqrt(3))/cfg.arrowSpeed);
    shot.duration-=Math.max(0,shot.duration-short)*(1-blend)*discount;
    shots.push({index:i,shot});
  }
  return shots;
}

// Charge each wave when it actually launches, including a partial last wave.
export function spendArrows(volley,available){
  volley.length=Math.min(volley.length,Math.max(0,Math.floor(available)));
  return available-volley.length;
}

export function arrowCounter(){
  let previous;
  const pending=[];
  return (amount,time,seconds)=>{
    // Each wave has its own hold so rapid shots never restart an earlier countdown.
    if(!seconds||previous===undefined||amount>previous){
      pending.length=0;
    }else if(amount<previous){
      pending.push({spent:previous-amount,start:time+1,duration:seconds});
    }
    previous=amount;
    let shown=amount;
    for(let i=pending.length-1;i>=0;i--){
      const {spent,start,duration}=pending[i];
      const progress=Math.max(0,(time-start)/duration);
      if(progress>=1)pending.splice(i,1);
      else shown+=spent*(1-progress*progress);
    }
    return Math.round(shown);
  };
}

// Follow-ups run on simulation time
// so pausing, frame rate and multiplayer replay do not change the cadence.
export function createVolleyQueue(){
  const pending=[];
  function fire(cfg,enemy,launch,prediction){
    const damage=enemy?(cfg.enArrowDamage??cfg.arrowDamage):cfg.arrowDamage;
    const count=Math.min(4,Math.round((enemy?cfg.enArrowWaves:cfg.arrowWaves)??1));
    const interval=(enemy?cfg.enArrowWaveDelay:cfg.arrowWaveDelay)??1;
    if(!launch(damage))return false;
    if(count>1)pending.push({launch,prediction,damage,remaining:count-1,interval,wait:interval});
    return true;
  }
  function advance(dt){
    for(let i=0;i<pending.length;){
      const wave=pending[i];
      wave.wait-=dt;
      while(wave.wait<=1e-8&&wave.remaining>0){
        if(!wave.launch(wave.damage)){wave.remaining=0;break}
        wave.remaining--;
        wave.wait+=wave.interval;
      }
      if(!wave.remaining)pending.splice(i,1);
      else i++;
    }
  }
  // A gap between waves can be longer than the flight of every active arrow.
  function collectPending(disks){
    for(const wave of pending)if(wave.prediction)disks.add(wave.prediction);
  }
  return {fire,advance,collectPending,clear(){pending.length=0}};
}
