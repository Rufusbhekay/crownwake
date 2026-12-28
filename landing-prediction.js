// Incremental enclosing disk. Only refit when the set of landing points changes.
function fit(points,minRadius){
  let x=0,z=0,r2=-1;
  const distance2=p=>(p.x-x)**2+(p.z-z)**2;
  for(let i=0;i<points.length;i++){
    const a=points[i];
    if(distance2(a)<=r2+1e-10)continue;
    x=a.x;z=a.z;r2=0;
    for(let j=0;j<i;j++){
      const b=points[j];
      if(distance2(b)<=r2+1e-10)continue;
      x=(a.x+b.x)/2;z=(a.z+b.z)/2;r2=distance2(a);
      for(let k=0;k<j;k++){
        const c=points[k];
        if(distance2(c)<=r2+1e-10)continue;
        const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z;
        const d=2*(u*t-v*s);
        if(!d)continue;
        x=a.x+((u*u+v*v)*t-(s*s+t*t)*v)/d;
        z=a.z+((s*s+t*t)*u-(u*u+v*v)*s)/d;
        r2=distance2(a);
      }
    }
  }
  return {x,z,radius:Math.max(minRadius,Math.sqrt(r2))};
}

export function createLandingPredictions(cell){
  const groups=new Map(),visible=[];
  function begin(){
    visible.length=0;
    for(const g of groups.values()){g.count=0;g.active=false}
  }
  function track(shot,elapsed,enemy){
    if(elapsed-shot.delay>=shot.duration)return;
    const id=shot.predictionId;
    let g=groups.get(id);
    if(!g){
      g={points:[],count:0,dirty:true,active:false};
      groups.set(id,g);
    }
    if(g.points[g.count]!==shot.to)g.dirty=true;
    g.points[g.count++]=shot.to;
    g.enemy=enemy;
    if(elapsed>=shot.delay)g.active=true;
  }
  function end(){
    for(const [id,g] of groups){
      if(!g.count){groups.delete(id);continue}
      if(!g.active)continue;
      if(g.dirty||g.points.length!==g.count){
        g.points.length=g.count;
        g.disk=fit(g.points,cell*.1);
        g.dirty=false;
      }
      g.disk.enemy=g.enemy;
      visible.push(g.disk);
    }
    return visible;
  }
  return {begin,track,end};
}
