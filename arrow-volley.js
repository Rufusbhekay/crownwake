import {timeArrow} from "./arrow-projectile.js?v=d34f1d48b6d8";

// Positions and targets are in world units. The campaign grid is 18 units / 10 cells.
export function planVolley(origins,targets,cfg,random,cell=1.8){
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const minimum=2*cell;
  const eligible=origins.map((from,i)=>({from,i,aims:targets.filter(to=>distance(from,to)>=minimum)}))
    .filter(s=>s.aims.length);
  if(!eligible.length)return [];
  const shots=[];
  for(let n=0;n<origins.length;n++){
    const {from,i,aims}=eligible[n%eligible.length];
    const aim=aims.length===1?aims[0]:aims[Math.floor(random()*aims.length)];
    const angle=random()*2*Math.PI,spread=Math.sqrt(random())*cfg.arrowSpread;
    const landing={x:aim.x+Math.cos(angle)*spread,y:aim.y,z:aim.z+Math.sin(angle)*spread};
    const to=distance(from,landing)<minimum?aim:landing;
    const range=distance(from,to),tiles=range/cell;
    const t=Math.min(1,Math.max(0,(tiles-4)/3));
    const blend=t*t*(3-2*t);
    const low=Math.min(cfg.arrowArc,.14*range);
    const arc=low+(cfg.arrowArc-low)*blend;
    const repeat=n>=eligible.length;
    const delay=repeat?shots[n-eligible.length].shot.delay+.08:random()*cfg.arrowStagger;
    const shot=timeArrow({from,to,arc,delay,arrowCurve:cfg.arrowCurve,
      arrowStrength:cfg.arrowStrength,damage:cfg.arrowDamage},cfg.arrowSpeed);
    // Relax the usual 600 ms floor for nearby shots, respecting slow speed settings.
    const short=Math.max(.22,Math.hypot(range,to.y-from.y,4*arc/Math.sqrt(3))/cfg.arrowSpeed);
    shot.duration-=Math.max(0,shot.duration-short)*(1-blend);
    shots.push({index:i,shot});
  }
  return shots;
}
