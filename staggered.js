export const cells=24;
function generator(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Target counts refer to whole slabs, not the number of occupied grid cells.
// Wrap candidates across both seams to avoid a regular border around the map.
export function staggeredLayout(b){
  const random=generator(b.gridSeed),used=new Uint8Array(cells*cells),blocks=[];
  const index=(x,y)=>(y%cells)*cells+x%cells;
  const mix=b.pavingMix/100,wide=b.pavingWide/100;
  const shapes=[[2,2,7*mix],[3,1,3*mix],[2,1,35*mix*wide],[1,2,35*mix*(1-wide)],[1,1,100-45*mix]];
  const area=shapes.reduce((acc,[w,h,weight])=>acc+w*h*weight,0);
  for(const [w,h,weight] of shapes){
    let left=w*h===1?used.length:Math.round(weight*used.length/area);
    const bag=Array.from(used.keys());
    candidates:while(left&&bag.length){
      const k=Math.floor(random()*bag.length),p=bag[k];
      bag[k]=bag[bag.length-1];bag.pop();
      const x=p%cells,y=Math.floor(p/cells);
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(used[index(i,j)])continue candidates;
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)used[index(i,j)]=1;
      blocks.push({x,y,w,h});
      left--;
    }
  }
  return blocks;
}

// One static canvas map. Lighting and seam opacity vary per slab.
export function paintStaggered(ctx,b){
  const step=ctx.canvas.width/cells;
  const random=generator(b.gridSeed+17);
  const hex=c=>"#"+c.toString(16).padStart(6,"0");
  const seam=hex(b.gridColor),soft=.035+b.gridSoftness*.001;
  ctx.save();
  ctx.scale(step,step);
  const fade=colour=>{
    const g=ctx.createLinearGradient(0,0,0,soft);
    g.addColorStop(0,colour);g.addColorStop(.26,colour+"80");g.addColorStop(1,colour+"00");
    return g;
  };
  const light=fade("#fffbe8"),shade=fade("#202329");
  for(const {x,y,w,h} of staggeredLayout(b)){
    const tone=(random()-.5)*b.gridVariation/100;
    const relief=b.gridDepth/100*(.5+random());
    const strength=.16+random()*.35;
    const coverage=random()*100,wear=random()*100;
    const worn=coverage<b.stoneMaster&&wear<b.stoneWear;
    const corner=Math.floor(random()*4),chip=.075+random()*.15;
    const moss=random()*100<b.stoneMoss;
    for(const dx of x+w>cells?[0,-cells]:[0])for(const dy of y+h>cells?[0,-cells]:[0]){
      ctx.save();ctx.translate(x+dx,y+dy);
      ctx.fillStyle=tone>0?"#fff8e4":"#25262a";ctx.globalAlpha=Math.abs(tone)*.29;
      ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
      for(let side=0;side<4;side++){
        const len=side%2?h:w,lit=side===0||side===3;
        if(b.showGridLines){
          const line=ctx.createLinearGradient(0,0,len,0);
          line.addColorStop(0,seam);line.addColorStop(.35,seam+"85");line.addColorStop(1,seam);
          ctx.fillStyle=line;ctx.globalAlpha=strength;
          ctx.fillRect(0,0,len,.018);
        }
        ctx.fillStyle=lit?light:shade;
        ctx.globalAlpha=Math.min(.75,relief*(lit?b.gridHighlight:b.gridShadow)/12);
        ctx.fillRect(0,0,len,soft);
        if(side===corner&&worn){
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(chip,0);ctx.lineTo(chip*.56,chip*.32);
          ctx.lineTo(chip*.4,chip*.63);ctx.lineTo(0,chip*.84);ctx.closePath();
          ctx.globalAlpha=.4;ctx.fillStyle=moss?"#65753d":"#393632";ctx.fill();
          ctx.strokeStyle="#fffae6";ctx.lineWidth=.012;ctx.globalAlpha=.29;ctx.stroke();
        }
        ctx.translate(len,0);ctx.rotate(Math.PI/2);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
