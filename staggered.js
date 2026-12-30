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

// Each side is walked clockwise in the same order as the canvas transform.
// Keep one neighbour per unit: a long slab can meet several different levels.
export function staggeredGroups(b){
  const random=generator(b.gridSeed+713);
  const blocks=staggeredLayout(b),owners=new Array(cells*cells);
  const index=(x,y)=>((y+cells)%cells)*cells+(x+cells)%cells;
  for(const block of blocks){
    const {x,y,w,h}=block;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)owners[index(i,j)]=block;
    block.height=0;
  }
  for(const block of blocks){
    const {x,y,w,h}=block;
    block.edges=[
      Array.from({length:w},(_,i)=>owners[index(x+i,y-1)]),
      Array.from({length:h},(_,i)=>owners[index(x+w,y+i)]),
      Array.from({length:w},(_,i)=>owners[index(x+w-1-i,y+h)]),
      Array.from({length:h},(_,i)=>owners[index(x-1,y+h-1-i)])
    ];
  }
  // Grow compact three-to-six-stone patches. Unfilled pockets stay at floor level.
  const bag=blocks.slice();
  while(bag.length){
    const i=Math.floor(random()*bag.length),root=bag[i];
    bag[i]=bag[bag.length-1];bag.pop();
    if(root.height)continue;
    const patch=new Set([root]),frontier=new Map();
    let last=root;
    const target=3+Math.floor(random()*4);
    while(patch.size<target){
      for(const side of last.edges)for(const next of side){
        if(!next.height&&!patch.has(next))frontier.set(next,(frontier.get(next)??0)+1);
      }
      if(!frontier.size)break;
      let best=0;
      for(const [candidate,contact] of frontier){
        const score=contact+random();
        if(score>best){best=score;last=candidate}
      }
      frontier.delete(last);patch.add(last);
    }
    if(patch.size>=3){
      const height=(random()<.5?-1:1)*(.6+random()*.4);
      for(const member of patch)member.height=height;
    }
  }
  return blocks;
}

let cachedLayout,layoutKey;

export function paintStaggered(ctx,b){
  const step=ctx.canvas.width/cells;
  const random=generator(b.gridSeed+17);
  const hex=c=>"#"+c.toString(16).padStart(6,"0");
  const seam=hex(b.gridColor===0x606955?0x404138:b.gridColor),soft=.049+b.gridSoftness*.0014;
  ctx.save();
  ctx.scale(step,step);
  const fade=colour=>{
    const g=ctx.createLinearGradient(0,0,0,soft);
    g.addColorStop(0,colour);g.addColorStop(.26,colour+"80");g.addColorStop(1,colour+"00");
    return g;
  };
  const light=fade("#fffbe8"),shade=fade("#202329");
  const key=[b.gridSeed,b.pavingMix,b.pavingWide].join(":");
  if(layoutKey!==key){
    cachedLayout=staggeredGroups(b);
    layoutKey=key;
  }
  const variation=b.gridVariation/100,depth=b.gridDepth/100;
  for(const {x,y,w,h,height,edges} of cachedLayout){
    const tone=height*variation;
    const strength=.235+random()*.14;
    // Keep surface mottling independent of relief and of the wear sequence.
    const wash=ctx.createLinearGradient(0,0,w,h);
    const tint=((x*17+y*13+b.gridSeed)%7<3)?"#fff8e4":"#25262a";
    wash.addColorStop(0,tint);wash.addColorStop(1,tint+"00");
    const coverage=random()*100,wear=random()*100;
    const worn=coverage<b.stoneMaster&&wear<b.stoneWear;
    const corner=Math.floor(random()*4),chip=.075+random()*.15;
    const moss=random()*100<b.stoneMoss;
    for(const dx of x+w>cells?[0,-cells]:[0])for(const dy of y+h>cells?[0,-cells]:[0]){
      ctx.save();ctx.translate(x+dx,y+dy);
      ctx.fillStyle=tone>0?"#fff8e4":"#25262a";ctx.globalAlpha=Math.abs(tone)*Math.min(.14,depth*.63);
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle=wash;ctx.globalAlpha=.022;ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
      for(let side=0;side<4;side++){
        const len=side%2?h:w,lit=side===0||side===3;
        if(b.showGridLines){
          const line=ctx.createLinearGradient(0,0,len,0);
          line.addColorStop(0,seam);line.addColorStop(.35,seam+"85");line.addColorStop(1,seam);
          ctx.fillStyle=line;ctx.globalAlpha=strength;
          ctx.fillRect(0,0,len,.028);
        }
        for(let i=0;i<len;i++){
          const delta=(height-edges[side][i].height)*variation;
          if(!delta)continue;
          // A raised lip catches light on its upper and left edges.
          // Give the lower stone a contact shadow below the opposite lip.
          const bright=delta>0&&lit;
          const amount=Math.abs(delta)*depth*(bright?b.gridHighlight:b.gridShadow);
          ctx.fillStyle=bright?light:shade;
          ctx.globalAlpha=Math.min(.72,amount*(bright ? .23 : lit ? .22 : .08));
          ctx.fillRect(i,0,1,soft);
        }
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
