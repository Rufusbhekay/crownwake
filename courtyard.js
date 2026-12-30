// Pack on a torus so stones can cross either edge of the repeating floor.
export function pavingBlocks(random,n=32){
  const used=new Uint8Array(n*n),blocks=[];
  const index=(x,y)=>(y%n)*n+x%n;
  function place(x,y,w,h){
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(used[index(i,j)])return;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)used[index(i,j)]=1;
    blocks.push({x,y,w,h});
  }
  for(const [w,h] of [[5,3],[4,4],[3,3],[4,2],[3,2],[2,3],[2,2],[3,1],[2,1],[1,2],[1,1]]){
    const candidates=Array.from({length:n*n},(_,i)=>i);
    for(let i=candidates.length-1;i>=0;i--){
      const k=Math.floor(random()*(i+1)),p=candidates[k];
      candidates[k]=candidates[i];
      place(p%n,Math.floor(p/n),w,h);
      if(w*h>=12&&i<n*n-20)break;
    }
  }
  return blocks;
}

export function paintCourtyard(ctx,b){
  const n=32,size=ctx.canvas.width,step=size/n;
  let seed=b.gridSeed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const blocks=pavingBlocks(rand,n);
  const hex=c=>"#"+c.toString(16).padStart(6,"0");
  const base=hex(b.pavingColor),depth=b.gridDepth/100;
  const joint=b.showGridLines?1.2+depth*2:.25;
  const highlight=.15+b.gridHighlight*.008+depth*.18;
  const shadow=.12+b.gridShadow*.005+depth*.26;
  function poly(points,color,alpha){
    ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  ctx.save();
  ctx.fillStyle=base;ctx.fillRect(0,0,size,size);
  ctx.fillStyle=hex(b.gridColor);ctx.globalAlpha=b.showGridLines ? .66+b.gridShadow*.003:.23;
  ctx.fillRect(0,0,size,size);
  for(const block of blocks){
    const {x,y,w,h}=block,W=w*step,H=h*step;
    const start=seed;
    for(const dx of x+w>=n?[0,-size]:[0])for(const dy of y+h>=n?[0,-size]:[0]){
      seed=start;
      ctx.save();ctx.translate(x*step+dx,y*step+dy);
      const wear=rand()*100<b.stoneMaster?b.stoneWear/100:0;
      const cut=()=>2+rand()*Math.min(W,H,75)*(.08+.18*wear);
      const a=cut(),c=cut(),d=cut(),e=cut(),j=joint;
      const p=[[a+j,j],[W*.54,j+rand()*2],[W-j-c,j],[W-j,j+c],[W-j-rand()*2,H*.56],[W-j,H-j-d],[W-j-d,H-j],[W*.44,H-j-rand()*2],[j+e,H-j],[j,H-j-e],[j+rand()*2,H*.4],[j,j+a]];
      const bevel=1.2+depth*4+rand()*1.7;
      const q=p.map(([u,v])=>[u+(1-2*u/W)*bevel,v+(1-2*v/H)*bevel]);
      ctx.save();poly(p,base,1);ctx.clip();
      poly(p,rand()<.5?"#fff6d2":"#563f36",rand()*b.gridVariation*.0035);
      for(let k=0;k<6;k++){
        const u=rand()*W,v=rand()*H,r=10+rand()*24;
        poly([[u-r,v],[u,v-r*.7],[u+r,v-3],[u+r*.6,v+r*.6],[u-4,v+r]],k%2?"#fff8df":"#816449",.018+b.gridSoftness*.0005);
      }
      for(let k=0;k<p.length;k++){
        const l=(k+1)%p.length,lit=k<3||k>=9;
        poly([p[k],p[l],q[l],q[k]],lit?"#fffae2":"#453934",(lit?highlight:shadow)*(.65+rand()*.65));
      }
      const u=rand()*W,v=rand()*H;
      for(let k=0;k<6;k++){
        const t=u+k*3,r=rand()*8+3;
        poly([[t,v],[t+1.5,v],[t+5,v+r],[t+4,v+r]],"#fff8db",rand()*.23);
      }
      ctx.restore();
      ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
      if(rand()<b.stoneMoss/100){
        const mx=rand()<.5?0:W,my=rand()<.5?0:H;
        for(let k=0;k<14;k++){
          const sx=mx+(rand()-.5)*24,sy=my+(rand()-.5)*19,r=2+rand()*6;
          poly([[sx-r,sy],[sx,sy-r],[sx+r,sy-2],[sx+2,sy+r]],k%2?"#819344":"#586f38",.75);
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
