// Repeating concrete squares. Keep the colour field independent of relief.
export const concreteSpan=20;
const n=concreteSpan;
export const concreteFinish={
  pavingGrey:0x7e7f80,pavingMix:100,floorLight:1,floorRoughness:.96,
  gridColor:0x444444,gridHighlight:10,gridShadow:15,gridSoftness:60
};
export function concreteRelief(variation,depth){
  const amount=variation/100;
  return amount*(1.18+.3*(1-amount))*Math.sqrt(depth/12);
}
export function concreteLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const phase=rand()*Math.PI*2,noise=pavingNoise/100;
  const tiles=Array.from({length:n*n},(_,i)=>{
    const x=i%n*2*Math.PI/n,y=Math.floor(i/n)*2*Math.PI/n;
    const broad=(Math.sin(2*x+y+phase)+Math.cos(3*y-x-phase))*.5;
    const roll=rand()*2-1;
    return {roll,broad,tint:(rand()+rand()-1),radius:.068+.06*rand(),
      wear:rand(),corner:Math.floor(rand()*4),moss:rand()};
  });
  // Use neighbouring samples across repeat boundaries for short runs of
  // related stones. Preserve each tile's own colour when relief changes.
  return tiles.map(({roll,broad,tint,...tile},i)=>{
    const x=i%n,y=Math.floor(i/n);
    const near=[tiles[(i+n*n-n)%(n*n)],tiles[y*n+(x+n-1)%n]];
    const group=(near[0].roll+near[1].roll)*.5;
    const local=.77*roll+.23*group;
    const height=Math.tanh(2*(Math.max(0,1-noise)*(.55*broad+.45*group)+noise*local));
    const shade=.84*tint+.08*(near[0].tint+near[1].tint);
    return {...tile,height,tint:Math.tanh(1.5*shade)};
  });
}

export function paintConcrete(ctx,b,normals){
  const tiles=concreteLayout(b),step=ctx.canvas.width/n;
  const mix=b.pavingMix/100,relief=concreteRelief(b.gridVariation,b.gridDepth);
  const soft=.045+b.gridSoftness*.0015;
  const seam=b.gridColor===0x606955?0x444444:b.gridColor;
  ctx.save();
  ctx.scale(step,step);
  // Non-colour data only. Mid-grey RG represents a flat surface.
  if(normals){
    normals.save();
    const scale=normals.canvas.width/n;
    normals.scale(scale,scale);
    normals.fillStyle="#808080";normals.fillRect(0,0,n,n);
  }
  const base=b.pavingGrey===0x848278?concreteFinish.pavingGrey:b.pavingGrey;
  ctx.fillStyle="#"+base.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  if(b.showGridLines){
    ctx.globalAlpha=.32;ctx.fillStyle="#"+seam.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  }
  tiles.forEach((tile,i)=>{
    const x=i%n,y=Math.floor(i/n);
    const neighbours=[i-n,(x+1)%n+y*n,i+n,(x+n-1)%n+y*n];
    const tone=Math.round(tile.tint*11*mix);
    const rgb=[16,8,0].map(shift=>((base>>shift)&255)+tone);
    const gap=b.showGridLines ? .009:0;
    const shape=new Path2D();
    shape.roundRect(gap,gap,1-2*gap,1-2*gap,tile.radius);
    ctx.save();ctx.translate(x,y);ctx.clip(shape);
    ctx.globalAlpha=1;ctx.fillStyle="rgb("+rgb.join(",")+")";ctx.fillRect(0,0,1,1);
    if(normals){
      normals.save();normals.translate(x,y);normals.clip(shape);
      neighbours.forEach((index,side)=>{
        const delta=tile.height-tiles[(index+n*n)%(n*n)].height;
        const slope=Math.min(120,Math.round(100*relief*(.22+Math.max(0,delta))));
        const dx=[0,1,0,-1][side],dz=[-1,0,1,0][side];
        const width=soft*(1+.4*Math.min(1,relief*Math.max(0,delta)));
        const bevel=normals.createLinearGradient(0,gap,0,gap+width);
        bevel.addColorStop(0,"rgb("+[128+dx*slope,128+dz*slope,128].join(",")+")");
        bevel.addColorStop(1,"rgba(128,128,128,0)");
        normals.fillStyle=bevel;normals.fillRect(0,gap,1,width);
        normals.translate(1,0);normals.rotate(Math.PI/2);
      });
      normals.restore();
    }
    for(let side=0;side<4;side++){
      if(side===tile.corner&&tile.wear*10000<b.stoneMaster*b.stoneWear){
        ctx.fillStyle=tile.moss*100<b.stoneMoss?"#687449":"#403e45";
        ctx.globalAlpha=.36;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.16,0);
        ctx.lineTo(.07,.055);ctx.lineTo(0,.14);ctx.fill();
      }
      ctx.translate(1,0);ctx.rotate(Math.PI/2);
    }
    ctx.restore();
  });
  normals?.restore();
  ctx.restore();
}
