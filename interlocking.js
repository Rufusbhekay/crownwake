// Periodic polyomino paving. Each slab owns several cells but only its
// exterior edges receive seams and directional lighting.
export const span=28;
const wrap=n=>(n+span)%span;
const slot=(x,y)=>wrap(y)*span+wrap(x);
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
const shapes=[
  ["###",".#.",".#."],["##.","###",".#."],["###","#..","#.."],
  [".##","##.","#.."],["##.",".##"],["##","##","#."],
  ["#..","###","..#"],["###",".#."],["##","#."]
];
export function interlockingLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const owners=new Array(span*span),slabs=[];
  const order=Array.from(owners.keys());
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  function assign(cells){
    const id=slabs.length;
    for(const k of cells)owners[k]=id;
    slabs.push(cells);
  }
  for(const length of [5,4,3]){
    for(const k of order){
      if(owners[k]!=null)continue;
      const template=shapes[Math.floor(rand()*shapes.length)];
      const turn=Math.floor(rand()*4),flip=rand()<.5?-1:1;
      const cells=[];
      template.forEach((row,y)=>[...row].forEach((ch,x)=>{
        if(ch!=="#")return;
        let u=x*flip,v=y;
        for(let r=0;r<turn;r++)[u,v]=[-v,u];
        cells.push([u,v]);
      }));
      if(cells.length<length)continue;
      const [a,b]=cells[Math.floor(rand()*cells.length)];
      const keys=cells.map(([u,v])=>slot(k%span+u-a,Math.floor(k/span)+v-b));
      if(keys.every(i=>owners[i]==null))assign(keys);
    }
  }
  // Fit leftover pockets to the neighbouring slab with the most shared edge.
  const near=k=>directions.map(([dx,dy])=>slot(k%span+dx,Math.floor(k/span)+dy));
  for(const k of order){
    if(owners[k]!=null)continue;
    const adjacent=near(k).map(i=>owners[i]).filter(id=>id!=null&&slabs[id].length<8);
    if(!adjacent.length){assign([k]);continue}
    const score=id=>adjacent.filter(n=>n===id).length-.16*slabs[id].length;
    const id=adjacent.reduce((best,n)=>score(n)>score(best)?n:best);
    owners[k]=id;slabs[id].push(k);
  }
  // Shared broad relief plus a seeded per-slab offset. Sliders never
  // regenerate the outlines or split the surface of an individual slab.
  const phase=rand()*Math.PI*2,noise=pavingNoise/100;
  const stones=slabs.map(cells=>{
    const x=cells[0]%span*2*Math.PI/span,y=Math.floor(cells[0]/span)*2*Math.PI/span;
    const field=(Math.sin(2*x+y+phase)+Math.cos(3*y-x-phase))*.5;
    const height=Math.tanh(2*(field*Math.max(0,1-noise)+(rand()*2-1)*noise));
    return {height,tint:rand()-.5,wear:rand(),moss:rand(),chip:cells[Math.floor(rand()*cells.length)]};
  });
  return Array.from(owners,(id,k)=>({id,stone:stones[id],edges:near(k).map(i=>owners[i]===id?null:stones[owners[i]].height)}));
}

let cached,key;
export function paintInterlocking(ctx,b){
  const next=b.gridSeed+":"+b.pavingNoise;
  if(next!==key){cached=interlockingLayout(b);key=next}
  const step=ctx.canvas.width/span,soft=.055+b.gridSoftness*.00155;
  const seam="#"+(b.gridColor===0x606955?0x404138:b.gridColor).toString(16).padStart(6,"0");
  const relief=b.gridVariation/100*Math.min(1.6,Math.sqrt(b.gridDepth/12));
  ctx.save();ctx.scale(step,step);
  const fade=colour=>{
    const g=ctx.createLinearGradient(0,0,0,soft);
    g.addColorStop(0,colour);g.addColorStop(.26,colour+"78");g.addColorStop(1,colour+"00");
    return g;
  };
  const light=fade("#fffbe8"),shade=fade("#23221f");
  const paths=new Map();
  cached.forEach(({id,stone},k)=>{
    if(!paths.has(id))paths.set(id,{stone,path:new Path2D()});
    const x=k%span,y=Math.floor(k/span),snap=v=>Math.round(v*step)/step;
    paths.get(id).path.rect(snap(x),snap(y),snap(x+1)-snap(x),snap(y+1)-snap(y));
  });
  for(const {stone,path} of paths.values()){
    const tone=.17*relief*stone.height+.04*stone.tint;
    ctx.fillStyle=tone>0?"#fff8e4":"#25262a";
    ctx.globalAlpha=Math.abs(tone);ctx.fill(path);
  }
  cached.forEach(({stone,edges},k)=>{
    ctx.save();ctx.translate(k%span,Math.floor(k/span));
    for(let side=0;side<4;side++){
      const neighbour=edges[side];
      if(neighbour!==null){
        const delta=(stone.height-neighbour)*relief;
        const lit=side===0||side===3;
        if(delta){
          const bright=delta>0&&lit;
          ctx.fillStyle=bright?light:shade;
          ctx.globalAlpha=Math.min(.7,Math.abs(delta)*(bright ? b.gridHighlight*.065 : b.gridShadow*(lit ? .041 : .014)));
          ctx.fillRect(0,0,1,soft);
        }
        if(b.showGridLines){
          ctx.globalAlpha=.38;ctx.fillStyle=seam;ctx.fillRect(0,0,1,.019);
        }
        if(k===stone.chip&&edges[(side+3)%4]!==null&&stone.wear*10000<b.stoneMaster*b.stoneWear){
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.14,0);ctx.lineTo(.07,.04);ctx.lineTo(0,.12);
          ctx.globalAlpha=.38;ctx.fillStyle=stone.moss*100<b.stoneMoss?"#65753d":"#393632";ctx.fill();
        }
      }
      ctx.translate(1,0);ctx.rotate(Math.PI/2);
    }
    ctx.restore();
  });
  ctx.restore();
}
