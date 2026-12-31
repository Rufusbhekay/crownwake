// Repeating concrete squares. Keep the colour field independent of relief.
export const concreteSpan=20;
const n=concreteSpan;
export function concreteLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const phase=rand()*Math.PI*2,noise=pavingNoise/100;
  return Array.from({length:n*n},(_,i)=>{
    const x=i%n*2*Math.PI/n,y=Math.floor(i/n)*2*Math.PI/n;
    const cool=Math.pow(.5+.32*Math.cos(y+phase)+.18*Math.sin(x-y),2);
    const broad=(Math.sin(2*x+y+phase)+Math.cos(3*y-x-phase))*.5;
    const height=Math.tanh(2*(broad*(1-noise)+(rand()*2-1)*noise));
    return {cool,height,tint:(rand()+rand()-1),radius:.068+.06*rand(),
      wear:rand(),corner:Math.floor(rand()*4),moss:rand(),slope:rand()-.5};
  });
}

export function paintConcrete(ctx,b){
  const tiles=concreteLayout(b),step=ctx.canvas.width/n;
  const mix=b.pavingMix/100,relief=b.gridVariation/100*Math.sqrt(b.gridDepth/12);
  const soft=.045+b.gridSoftness*.0015;
  const seam=b.gridColor===0x606955?0x45434a:b.gridColor;
  ctx.save();
  ctx.scale(step,step);
  function fade(color){
    const g=ctx.createLinearGradient(0,0,0,soft);
    g.addColorStop(0,color);g.addColorStop(.25,color+"55");g.addColorStop(1,color+"00");
    return g;
  }
  const light=fade("#fff4df"),dark=fade("#202333");
  const base=b.pavingGrey===0x848278?0x847f80:b.pavingGrey;
  ctx.fillStyle="#"+base.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  if(b.showGridLines){
    ctx.globalAlpha=.32;ctx.fillStyle="#"+seam.toString(16).padStart(6,"0");ctx.fillRect(0,0,n,n);
  }
  tiles.forEach((tile,i)=>{
    const x=i%n,y=Math.floor(i/n);
    const neighbours=[i-n,(x+1)%n+y*n,i+n,(x+n-1)%n+y*n];
    const tone=tile.tint*12*mix+tile.height*Math.min(relief,.85)*8;
    const rgb=[16,8,0].map((shift,j)=>((base>>shift)&255)+tone+[-13,-7,6][j]*tile.cool*mix);
    const colour=d=>"rgb("+rgb.map(v=>Math.round(v+d)).join(",")+")";
    ctx.save();ctx.translate(x,y);
    const gap=b.showGridLines ? .009:0;
    ctx.beginPath();ctx.roundRect(gap,gap,1-2*gap,1-2*gap,tile.radius);ctx.clip();
    const face=ctx.createLinearGradient(0,0,.35+tile.slope,1);
    face.addColorStop(0,colour(4*mix));face.addColorStop(1,colour(-3*mix));
    ctx.globalAlpha=1;ctx.fillStyle=face;ctx.fillRect(0,0,1,1);
    neighbours.forEach((index,side)=>{
      const delta=(tile.height-tiles[(index+n*n)% (n*n)].height)*relief;
      const lit=side===0||side===3;
      const bright=lit&&delta>=0;
      ctx.fillStyle=bright?light:dark;
      const strength=bright?b.gridHighlight*.049:b.gridShadow*(lit ? .033:.017);
      ctx.globalAlpha=Math.min(.65,strength*(Math.abs(delta)+.12*relief));
      ctx.fillRect(0,gap,1,soft);
      if(side===tile.corner&&tile.wear*10000<b.stoneMaster*b.stoneWear){
        ctx.fillStyle=tile.moss*100<b.stoneMoss?"#687449":"#403e45";
        ctx.globalAlpha=.36;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.16,0);
        ctx.lineTo(.07,.055);ctx.lineTo(0,.14);ctx.fill();
      }
      ctx.translate(1,0);ctx.rotate(Math.PI/2);
    });
    ctx.restore();
  });
  ctx.restore();
}
