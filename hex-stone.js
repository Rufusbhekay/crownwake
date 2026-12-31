// Flat-top hexagons. The even column count preserves parity at the repeat seam.
// 28 x 24 gives a nearly square repeat without stretching the world UVs.
export const columns=28,rows=24;
const wrap=(v,n)=>(v%n+n)%n;
const index=(x,y)=>wrap(y,rows)*columns+wrap(x,columns);
const root3=Math.sqrt(3);
const corners=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)]);

export function hexLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Sample continuous periodic fields at cell centres, then terrace them.
  // A low frequency field keeps the smaller features connected.
  function field(n){
    const values=Array.from({length:n*n},()=>2*roll()-1);
    const at=(x,y)=>values[(y%n)*n+x%n];
    const smooth=t=>t*t*(3-2*t);
    const mix=(a,b,t)=>a+(b-a)*t;
    return (u,v)=>{
      const x=Math.floor(u*n),y=Math.floor(v*n),a=smooth(u*n-x),b=smooth(v*n-y);
      return mix(mix(at(x,y),at(x+1,y),a),mix(at(x,y+1),at(x+1,y+1),a),b);
    };
  }
  const broad=field(4),medium=field(9),fine=field(17),noise=pavingNoise/100;
  const tiles=Array.from({length:columns*rows},(_,k)=>{
    const x=k%columns,y=Math.floor(k/columns),odd=x%2;
    const u=x/columns,v=(y+odd*.5)/rows;
    const value=broad(u,v)*Math.max(0,.95-.5*noise)+medium(u,v)*(.18+.55*noise)+fine(u,v)*noise*.45;
    const height=Math.max(-2,Math.min(2,Math.round(value*2.35)));
    const near=[index(x+1,y+odd),index(x,y+1),index(x-1,y+odd),
      index(x-1,y+odd-1),index(x,y-1),index(x+1,y+odd-1)];
    return {x,y,near,height,tint:roll()-.5,wear:roll(),corner:Math.floor(roll()*6),moss:roll()};
  });
  // Flatten isolated spikes without erasing narrow connected ridges.
  const levels=tiles.map(t=>t.height);
  for(const t of tiles){
    if(t.near.some(i=>levels[i]===t.height))continue;
    t.height=Math.round(t.near.reduce((sum,i)=>sum+levels[i],0)/6);
  }
  return tiles;
}

export function paintHex(ctx,b){
  const tiles=hexLayout(b),radius=ctx.canvas.width/(columns*1.5);
  const depth=b.gridDepth*b.gridVariation/10000;
  const width=.09+b.gridSoftness*.002;
  const seam="#"+b.gridColor.toString(16).padStart(6,"0");
  const fade=colour=>{
    const g=ctx.createLinearGradient(0,0,0,width);
    g.addColorStop(0,colour);g.addColorStop(.35,colour+"70");g.addColorStop(1,colour+"00");
    return g;
  };
  const light=fade("#fffbe7"),shadow=fade("#272526");
  const shape=new Path2D();
  for(const [x,y] of corners)shape.lineTo(x,y);
  shape.closePath();
  ctx.save();
  ctx.scale(radius,ctx.canvas.height/(rows*root3));
  for(const tile of tiles){
    const {x,y,height,near}=tile;
    // Only the first row and column straddle a texture boundary.
    for(const col of x?[x]:[0,columns])for(const row of y||x%2?[y]:[0,rows]){
      ctx.save();
      ctx.translate(col*1.5,(row+x%2*.5)*root3);
      const tone=tile.tint*.035+height*Math.min(.06,depth*.34);
      ctx.globalAlpha=Math.abs(tone);
      ctx.fillStyle=tone>0?"#fff7e1":"#272526";ctx.fill(shape);
      if(b.showGridLines){
        ctx.globalAlpha=.50;ctx.strokeStyle=seam;ctx.lineWidth=.056;ctx.stroke(shape);
      }
      for(let i=0;i<6;i++){
        const delta=height-tiles[near[i]].height;
        if(!delta||!depth)continue;
        const lit=i>=2&&i<=4;
        const bright=delta>0&&lit;
        ctx.save();
        ctx.translate(...corners[i]);ctx.rotate((i+2)*Math.PI/3);
        ctx.globalAlpha=Math.min(.58,Math.abs(delta)*depth*(bright?b.gridHighlight*.30:b.gridShadow*(lit ? .26:.08)));
        ctx.fillStyle=bright?light:shadow;
        ctx.fillRect(0,0,1,width);
        ctx.restore();
      }
      if(tile.wear*10000<b.stoneMaster*b.stoneWear){
        ctx.rotate(tile.corner*Math.PI/3);
        ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(.92,-.133);ctx.lineTo(.855,.02);ctx.lineTo(.94,.102);ctx.closePath();
        ctx.fillStyle=tile.moss*100<b.stoneMoss?"#71834c":"#403e38";ctx.globalAlpha=.32;ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
