// Work in the first panel's horizontal axes. Quarter turns swap the extents.
function relative(a,b){
  const angle=b.rotation-a.rotation;
  if(Math.abs(Math.sin(2*angle))>1e-5)return;
  const turn=Math.abs(Math.sin(angle))>.5,c=Math.cos(a.rotation),s=Math.sin(a.rotation);
  const x=b.x-a.x,z=b.z-a.z;
  return [x*c-z*s,x*s+z*c,turn?b.hz:b.hx,turn?b.hx:b.hz];
}

// Only a new placement moves. Existing panels have no parent or persistent constraint.
export function snapPlacement(a,others,reach=.55){
  const move=[0,0],best=[Infinity,Infinity];
  for(const b of others){
    const r=relative(a,b);if(!r)continue;
    for(const i of [0,1]){
      const j=1-i,span=(i?a.hz:a.hx)+r[i+2];
      const gap=Math.abs(r[i])-span;
      if(Math.abs(gap)>reach||Math.abs(gap)>=best[i])continue;
      if(Math.abs(r[j])>=(j?a.hz:a.hx)+r[j+2]-reach)continue;
      move[i]=Math.sign(r[i])*gap;best[i]=Math.abs(gap);
    }
  }
  const c=Math.cos(a.rotation),s=Math.sin(a.rotation);
  return {x:a.x+move[0]*c+move[1]*s,z:a.z-move[0]*s+move[1]*c};
}

// Each exposed corner owns two arms. A T junction turns the transverse
// arm out along the adjoining rim. A straight continuation has no corner.
export function grateJoints(panels){
  return panels.map(a=>{
    const turns=[0,0,0,0],sides=[false,false,false,false];
    const h=[a.hx,a.hz],eps=1e-4;
    for(const b of panels){
      if(a===b)continue;
      const r=relative(a,b);if(!r)continue;
      for(const i of [0,1]){
        const j=1-i,side=Math.sign(r[i]);
        if(Math.abs(Math.abs(r[i])-h[i]-r[i+2])>eps||Math.abs(r[j])>=h[j]+r[j+2]-eps)continue;
        sides[2*i+Number(side>0)]=true;
        for(const end of [-1,1]){
          const far=end*r[j]+r[j+2],near=far-2*r[j+2];
          if(near>=h[j]-eps||far<h[j]-eps)continue;
          const k=i?2*Number(end>0)+Number(side>0):2*Number(side>0)+Number(end>0);
          turns[k]|=far>h[j]+eps?1<<i:3;
        }
      }
    }
    return {turns,sides};
  });
}
