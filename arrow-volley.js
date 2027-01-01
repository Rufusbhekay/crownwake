import {weaponTargetAllowed} from "./weapon-profile.js?v=a8db4b576a9b";
import {timeArrow,blockedArrowTile,arrowDefaults} from "./arrow-projectile.js?v=506bbadb0b68";


// Observe actual motion before detection, without reading the player's destination.
const history=new WeakMap();
export function observeMovement(unit,point,now){
  const old=history.get(unit),dt=now-old?.now;
  if(dt===0)return;
  const sample={x:point.x,z:point.z,now,vx:0,vz:0};
  if(dt>0&&dt<=.25){
    const vx=(point.x-old.x)/dt,vz=(point.z-old.z)/dt;
    if(Math.hypot(vx,vz)<25){
      const weight=vx*old.vx+vz*old.vz<=0?1:1-Math.exp(-dt/.08);
      sample.vx=old.vx+(vx-old.vx)*weight;
      sample.vz=old.vz+(vz-old.vz)*weight;
    }
  }
  history.set(unit,sample);
}

export function leadVolley(aim,foes,origin,cfg,cell,range,bounds,height=0){
  if(!aim)return null;
  const group=foes.filter(p=>p.group===aim.group&&!p.enemyHorde);
  if(!group.length)return aim;
  // Median rejects isolated lunges and stragglers.
  const median=key=>{
    const values=group.map(p=>history.get(p.unit)?.[key]??0).sort((a,b)=>a-b);
    return (values[(values.length-1)>>1]+values[values.length>>1])/2;
  };
  const vx=median("vx"),vz=median("vz"),speed=Math.hypot(vx,vz);
  if(speed<.45)return aim;
  const settings={...arrowDefaults,...cfg,arrowSpread:0};
  const from={x:origin.x,z:origin.z,y:.7};
  let target=aim;
  // Estimate the middle of the volley using real arc, warning and stagger timing.
  for(let i=0;i<3;i++){
    const shot=planVolley([from],[{...target,y:height}],settings,()=>.5,cell,true)[0]?.shot;
    if(!shot)return null;
    const seconds=Math.min(shot.delay+shot.duration,range*.65/speed);
    const x=Math.max(bounds.minX,Math.min(bounds.maxX,aim.x+vx*seconds));
    const z=Math.max(bounds.minZ,Math.min(bounds.maxZ,aim.z+vz*seconds));
    if(blockedArrowTile({x,z},origin,cell,2*Math.round(settings.arrowNoFireSize/2)))return null;
    const scale=Math.min(1,range/Math.hypot(x-origin.x,z-origin.z));
    target={...aim,x:origin.x+(x-origin.x)*scale,z:origin.z+(z-origin.z)*scale};
  }
  return target;
}

// Positions and targets are in world units. The campaign grid is 18 units / 10 cells.
export const playerWindup=.2;
export function planVolley(origins,targets,cfg,random,cell=1.8,enemy=false){
  // Reserve the landing disk immediately. Repeated shots inherit the lead once.
  const warning=enemy ? .5 : playerWindup;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Match the visible ring, centred on each shooter for this eligibility check.
  const inRange=(from,to)=>weaponTargetAllowed(from,to,cfg,cell);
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
    const arc=cfg.weapon==="dagger"?cfg.arrowArc:low+(cfg.arrowArc-low)*blend;
    const repeat=n>=eligible.length;
    const delay=repeat?shots[n-eligible.length].shot.delay+.08:warning+random()*cfg.arrowStagger;
    const shot=timeArrow({from,to,arc,delay,arrowCurve:cfg.arrowCurve,
      arrowStrength:cfg.arrowStrength,damage:cfg.arrowDamage,...(cfg.weapon==="dagger"?{weapon:"dagger"}:{})},cfg.arrowSpeed);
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

// A perfect wave must personally eliminate every living member of one horde
// that was present when it launched. A mixed or partial defeat never refunds,
// and clearing multiple hordes cannot refund the same spent arrows twice.
export function createPerfectVolley(spent,groups){
  const membership=new Map();
  for(const group of groups){
    const members=new Set(group);
    for(const member of members)membership.set(member,members);
  }
  let rewarded=false;
  return {
    recordKill(member,groupDefeated){
      if(rewarded)return 0;
      const remaining=membership.get(member);
      if(!remaining||!remaining.delete(member)||remaining.size||!groupDefeated)return 0;
      rewarded=true;
      return spent;
    }
  };
}

export function arrowCounter(){
  let previous,previousRefunds,lastShown,gain=null;
  const pending=[];
  function show(amount,time,seconds,refunds=0){
    const refunded=previousRefunds===undefined?0:Math.max(0,refunds-previousRefunds);
    const gained=previous===undefined?0:Math.max(0,amount-previous);
    previousRefunds=refunds;
    if(refunded||gained){
      // Count both pickups and perfect kills up from the post-spend balance,
      // even if a previous decrement had not visually caught up yet.
      const base=amount-(refunded||gained);
      const start=gain?Math.min(lastShown??base,base):base;
      gain={from:Math.max(0,start),to:amount,start:time,duration:Math.max(.65,Math.min(1.3,seconds||.8)),perfect:!!refunded||gain?.perfect===true};
      pending.length=0;
    }else if(gain&&amount!==previous){
      gain=null;
    }
    if(gain){
      const t=Math.max(0,Math.min(1,(time-gain.start)/gain.duration));
      show.direction=t<1?1:0;show.refunding=t<1&&gain.perfect;
      previous=amount;
      const shown=Math.round(gain.from+(gain.to-gain.from)*(1-(1-t)**2));
      if(t===1)gain=null;
      return lastShown=shown;
    }
    show.refunding=false;
    // Each wave has its own hold so rapid shots never restart an earlier countdown.
    if(!seconds||previous===undefined){
      pending.length=0;
    }else if(amount<previous){
      pending.push({spent:previous-amount,start:time+1,duration:seconds});
    }
    const instantLoss=previous!==undefined&&amount<previous&&!seconds;
    previous=amount;
    let shown=amount;
    for(let i=pending.length-1;i>=0;i--){
      const {spent,start,duration}=pending[i];
      const progress=Math.max(0,(time-start)/duration);
      if(progress>=1)pending.splice(i,1);
      else shown+=spent*(1-progress*progress);
    }
    show.direction=pending.length||instantLoss?-1:0;
    return lastShown=Math.round(shown);
  }
  show.refunding=false;show.direction=0;
  return show;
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
