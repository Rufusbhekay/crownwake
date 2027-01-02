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
  const move=[0,0],best=[Infinity,Infinity],align=[0,0];
  for(const b of others){
    const r=relative(a,b);if(!r)continue;
    for(const i of [0,1]){
      const j=1-i,span=(i?a.hz:a.hx)+r[i+2];
      const gap=Math.abs(r[i])-span;
      if(Math.abs(gap)>reach||Math.abs(gap)>=best[i])continue;
      if(Math.abs(r[j])>=(j?a.hz:a.hx)+r[j+2]-reach)continue;
      move[i]=Math.sign(r[i])*gap;best[i]=Math.abs(gap);
      // Recover a centred connector when the pointer lands just off-axis.
      align[j]=Math.abs(r[j])<Math.min(.18,reach)?r[j]:0;
    }
  }
  for(const i of [0,1])if(!Number.isFinite(best[i]))move[i]=align[i];
  const c=Math.cos(a.rotation),s=Math.sin(a.rotation);
  return {x:a.x+move[0]*c+move[1]*s,z:a.z-move[0]*s+move[1]*c};
}

// Each exposed corner owns two arms. A T junction turns the transverse
// arm out along the adjoining rim. A straight continuation has no corner.
export function grateJoints(panels){
  const links=new Map();
  const result=panels.map(a=>{
    const contacts=[[],[],[],[]],neighbors=[];
    links.set(a,neighbors);
    const turns=[0,0,0,0],sides=[false,false,false,false];
    const h=[a.hx,a.hz],eps=1e-4;
    for(const b of panels){
      if(a===b)continue;
      const r=relative(a,b);if(!r)continue;
      for(const i of [0,1]){
        const j=1-i,side=Math.sign(r[i]);
        if(Math.abs(Math.abs(r[i])-h[i]-r[i+2])>eps||Math.abs(r[j])>=h[j]+r[j+2]-eps)continue;
        const edge=2*i+Number(side>0);
        sides[edge]=true;
        contacts[edge].push([Math.max(-h[j],r[j]-r[j+2]),Math.min(h[j],r[j]+r[j+2])]);
        neighbors.push(b);
        for(const end of [-1,1]){
          const far=end*r[j]+r[j+2],near=far-2*r[j+2];
          if(near>=h[j]-eps||far<h[j]-eps)continue;
          const k=i?2*Number(end>0)+Number(side>0):2*Number(side>0)+Number(end>0);
          turns[k]|=far>h[j]+eps?1<<i:3;
        }
      }
    }
    return {turns,sides,contacts};
  });
  // Anchor pitch to the trap panel so its moving leaves remain on their hinges.
  const offsets=new Map(),roots=new Map();
  for(const root of [...panels.filter(g=>g.moving),...panels.filter(g=>g.shaft),...panels.filter(g=>g.drop),...panels]){
    if(offsets.has(root))continue;
    const queue=[root];
    offsets.set(root,[0,0]);roots.set(root,root);
    for(const a of queue)for(const b of links.get(a)){
      if(offsets.has(b))continue;
      offsets.set(b,relative(b,root).slice(0,2));roots.set(b,root);
      queue.push(b);
    }
  }
  // Fit complete cells between the actual panel boundaries, in shared
  // component coordinates. Every member sees the same transverse lines.
  const members=new Map();
  for(const p of panels){const root=roots.get(p);if(!members.has(root))members.set(root,[]);members.get(root).push(p)}
  return result.map((j,i)=>{
    const panel=panels[i],root=roots.get(panel),limits=[[],[]];
    for(const p of members.get(root)){
      const [x,z,hx,hz]=relative(panel,p);
      limits[0].push(x-hx,x+hx);limits[1].push(z-hz,z+hz);
    }
    return {...j,origin:offsets.get(panel),spacing:root?.latticeSpacing,bar:root?.latticeBar,limits};
  });
}

// Work only on the portions of each side which remain on the exterior.
export function exposedEdges(contacts,hx,hz,emit){
  contacts.forEach((ranges,i)=>{
    const limit=i<2?hz:hx;
    let lo=-limit;
    for(const [a,b] of ranges.slice().sort((a,b)=>a[0]-b[0])){
      if(a>lo+1e-5)emit(i,lo,a);
      lo=Math.max(lo,b);
    }
    if(limit>lo+1e-5)emit(i,lo,limit);
  });
}

// Divide each interval into whole cells. Unlike clipping an infinite
// lattice, this avoids a narrow sliver or unusually wide last opening.
export function fittedLineOffsets(limits,spacing){
  const edges=limits.slice().sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-5);
  const lines=[];
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i],count=Math.max(1,Math.round((b-a)/spacing));
    for(let n=0;n<count;n++)lines.push(a+(b-a)*n/count);
  }
  if(edges.length)lines.push(edges.at(-1));
  return lines;
}

// Emit common grid lines, clipped at exterior edges. Leave the centre of
// a trap panel to the original split-rib and moving-door generator.
export function joinedLattice({contacts,origin,limits},hx,hz,spacing,bar,inset,emit,coreX=0,coreZ=0){
  const h=[hx,hz],core=[coreX,coreZ];
  for(const axis of [0,1]){
    const j=1-axis;
    const phase=origin[axis]-Math.round(origin[axis]/spacing)*spacing;
    const lines=limits?fittedLineOffsets(limits[axis],spacing):null;
    const first=Math.ceil((-h[axis]-phase-bar/2)/spacing);
    const last=Math.ceil((h[axis]+bar/2-phase)/spacing);
    const offsets=lines??Array.from({length:Math.max(0,last-first)},(_,i)=>phase+(first+i)*spacing);
    for(const at of offsets){
      if(lines&&(at<-h[axis]-1e-6||at>h[axis]+1e-6))continue;
      const open=(side,q)=>contacts[side].some(([lo,hi])=>q>=lo-1e-6&&q<=hi+1e-6);
      const lo=-h[j]+(open(j*2,at)?0:inset),hi=h[j]-(open(j*2+1,at)?0:inset);
      const edge=axis*2+Number(at>0);
      function line(a,b){
        if(b-a<1e-6)return;
        const left=Math.max(-h[axis],at-bar/2),right=Math.min(h[axis],at+bar/2);
        if(right-left<1e-6)return;
        const mid=(right+left)/2,w=right-left;
        if(axis===0)emit(mid,(a+b)/2,w,b-a,axis);
        else emit((a+b)/2,mid,b-a,w,axis);
      }
      if(Math.abs(at)>h[axis]-inset){
        for(const [a,b] of contacts[edge])line(Math.max(lo,a),Math.min(hi,b));
      }else if(core[j]&&Math.abs(at)<=core[axis]+1e-6){
        line(lo,-core[j]);line(core[j],hi);
      }else line(lo,hi);
    }
  }
}

// Preserve the actual contact graph when a gap/frame/size control changes
// panel dimensions. All coordinates are computed from the old layout, so
// changing a slider back to its previous value cannot accumulate drift.
export function reflowGrateContacts(before,after,{reference=null,repair=false}={}){
  const links=after.map(()=>[]);
  function contact(a,b,tolerance,repairing=false){
    const r=relative(a,b);if(!r)return;
    for(const i of [0,1]){
      const j=1-i,side=Math.sign(r[i]),h=[a.hx,a.hz];
      if(!side||Math.abs(Math.abs(r[i])-h[i]-r[i+2])>tolerance)continue;
      if(Math.abs(r[j])>=h[j]+r[j+2]-1e-4)continue;
      // A walkway can meet a wider rim anywhere along its length.
      // Require the narrower edge to fit, so near-miss corners stay separate.
      if(repairing&&Math.abs(r[j])>Math.abs(h[j]-r[j+2])+.01)continue;
      return {i,side,tangent:r[j]};

    }
  }
  // A saved connector can be flush at one end but short at the other
  // after a frame resize. Use the placement snap reach only for a bridge
  // with another matching end. A translated bridge has equal and opposite
  // errors and should stay where the editor put it.
  function bridge(a,b){
    const pair=contact(a,b,.55,true);
    if(!pair)return false;
    const {i,side}=pair,j=1-i,r=relative(a,b),h=[a.hx,a.hz];
    if(h[i]<=h[j]||h[j]>=r[j+2])return false;
    const gap=Math.abs(r[i])-h[i]-r[i+2];
    return before.some(c=>{
      if(!c||c===a||c===b)return false;
      const end=contact(a,c,.55,true);
      if(!end||end.i!==i||end.side!==-side)return false;
      const q=relative(a,c),other=Math.abs(q[i])-h[i]-q[i+2];
      return h[j]<q[j+2]&&(Math.abs(other)<1e-4||gap*other>0);
    });
  }
  for(let i=0;i<before.length;i++)for(let j=i+1;j<before.length;j++){
    const a=before[i],b=before[j];
    if(!a||!b||!after[i]||!after[j])continue;
    let pair=contact(a,b,1e-4),priority=0;
    // Old saves may carry positions from the default gap but a newer
    // appearance setting. Recognise those exact former joins.
    if(!pair&&reference?.[i]&&reference?.[j]){pair=contact(reference[i],reference[j],1e-4);priority=1}
    if(!pair&&repair){
      const edited=a.edited||b.edited;
      pair=contact(a,b,edited ? .15 : .65,true);priority=2;
      if(!pair&&edited&&(bridge(a,b)||bridge(b,a)))pair=contact(a,b,.55,true);
    }
    if(!pair)continue;
    const r=relative(after[i],after[j]);if(!r)continue;
    const c=Math.cos(a.rotation),s=Math.sin(a.rotation),axis=pair.i;
    const extent=axis?(after[i].hz+r[3]):(after[i].hx+r[2]);
    // Retain the centre offset along the joined edge; normal contact is exact.
    const u=axis?pair.tangent:pair.side*extent,v=axis?pair.side*extent:pair.tangent;
    const dx=u*c+v*s,dz=-u*s+v*c;
    links[i].push({j,dx,dz,priority});links[j].push({j:i,dx:-dx,dz:-dz,priority});
  }
  const result=after.map(p=>p&&{x:p.x,z:p.z}),seen=new Set();
  const order=after.map((p,i)=>i).filter(i=>after[i]).sort((i,j)=>
    Number(!!after[j].shaft)-Number(!!after[i].shaft)||Number(!!after[j].drop)-Number(!!after[i].drop)||
    Math.hypot(after[i].x,after[i].z)-Math.hypot(after[j].x,after[j].z));
  for(const root of order){
    if(seen.has(root))continue;
    const queue=[root];seen.add(root);
    for(let k=0;k<queue.length;k++){
      const i=queue[k],p=result[i];
      for(const {j,dx,dz} of links[i].sort((a,b)=>a.priority-b.priority)){
        if(seen.has(j))continue;
        seen.add(j);queue.push(j);result[j]={x:p.x+dx,z:p.z+dz};
      }
    }
  }
  return result;
}
