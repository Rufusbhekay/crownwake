// Repeating concrete squares. Keep the colour field independent of relief.
export const concreteSpan=20;
const n=concreteSpan;
export function concreteLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const phase=rand()*Math.PI*2,noise=pavingNoise/100;
  return Array.from({length:n*n},(_,i)=>{
    const x=i%n*2*Math.PI/n,y=Math.floor(i/n)*2*Math.PI/n;
    const broad=(Math.sin(2*x+y+phase)+Math.cos(3*y-x-phase))*.5;
    const height=Math.tanh(2*(broad*Math.max(0,1-noise)+(rand()*2-1)*noise));
    return {height,tint:(rand()+rand()-1),radius:.068+.06*rand(),
      wear:rand(),corner:Math.floor(rand()*4),moss:rand()};
  });
}

export function paintConcrete(ctx,b,normals){
  const tiles=concreteLayout(b),step=ctx.canvas.width/n;
  const mix=b.pavingMix/100,relief=b.gridVariation/100*Math.sqrt(b.gridDepth/12);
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
  const base=b.pavingGrey===0x848278?0x818181:b.pavingGrey;
  ctx.fillStyle="#"+base.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  if(b.showGridLines){
    ctx.globalAlpha=.32;ctx.fillStyle="#"+seam.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  }
  tiles.forEach((tile,i)=>{
    const x=i%n,y=Math.floor(i/n);
    const neighbours=[i-n,(x+1)%n+y*n,i+n,(x+n-1)%n+y*n];
    const tone=Math.round(tile.tint*10*mix);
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
        const bevel=normals.createLinearGradient(0,gap,0,gap+soft);
        bevel.addColorStop(0,"rgb("+[128+dx*slope,128+dz*slope,128].join(",")+")");
        bevel.addColorStop(1,"rgba(128,128,128,0)");
        normals.fillStyle=bevel;normals.fillRect(0,gap,1,soft);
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
