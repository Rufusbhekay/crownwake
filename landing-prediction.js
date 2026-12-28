// Incremental enclosing disk. Fit the fixed aim points once per command.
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

// Each shot is sampled within spread of one aim, or falls back to that aim.
export function landingDisk(aims,spread,cell=1.8){
  const disk=fit(aims,0);
  disk.radius=Math.max(cell*.1,disk.radius+spread);
  return disk;
}
