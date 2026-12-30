export const columns=24,rows=36,period=30;
const wrap=(x,n)=>(x%n+n)%n;
const tau=Math.PI*2;

// Shared half-brick knots ensure adjacent rows trace exactly the same curve.
export function sweptLayout({gridSeed,pavingCurve,pavingFrequency,pavingNoise}){
  let seed=gridSeed;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const [a,b,c,d,e]=Array.from({length:5},()=>tau*roll());
  const frequency=Math.max(1,Math.round(pavingFrequency));
  const amplitude=pavingCurve/100*3.65/frequency;
  const noise=pavingNoise/100;
  const cells=Array.from({length:columns*rows},(_,i)=>{
    const x=tau*(i%columns)/columns,y=tau*Math.floor(i/columns)/rows;
    // Long shelves follow the sweep but occasionally cut across courses.
    const field=Math.sin(3*y+.34*Math.sin(x+c)+d)+.32*Math.cos(2*x-y+a)
      +noise*(.28*Math.sin(3*x+2*y+b)+.13*Math.cos(5*x-3*y+e));
    return {height:field<-.48?0:field>.48?2:1,tint:roll()-.5,
      wear:roll(),moss:roll(),corner:Math.floor(roll()*4)};
  });
  const at=(x,y)=>cells[wrap(y,rows)*columns+wrap(x,columns)];
  function point(u,v){
    const x=tau*u/columns,y=tau*v/rows;
    const wave=Math.sin(frequency*x+a+.42*Math.sin(y+b))+.22*Math.sin(x-y+c);
    return [u,(v+amplitude*wave)*columns/rows];
  }
  function outline(x,y){
    const left=x+wrap(y,2)*.5,points=[];
    for(let j=0;j<=4;j++)points.push(point(left+j/4,y));
    for(let j=4;j>=0;j--)points.push(point(left+j/4,y+1));
    return points;
  }
  return {at,outline};
}

// Round only the four corners. Intermediate knots keep the curved joints
// coincident even where two shorter edges meet a staggered neighbour.
function stonePath(points,radius){
  const path=new Path2D();
  path.moveTo(...points[2]);
  for(let k=3;k<=12;k++){
    const i=k%10,[x,y]=points[i];
    if(i===0||i===4||i===5||i===9){
      const [px,py]=points[(i+9)%10],[nx,ny]=points[(i+1)%10];
      const t=radius/Math.hypot(px-x,py-y),u=radius/Math.hypot(nx-x,ny-y);
      path.lineTo(x+(px-x)*t,y+(py-y)*t);
      path.quadraticCurveTo(x,y,x+(nx-x)*u,y+(ny-y)*u);
    }else path.lineTo(x,y);
  }
  path.closePath();
  return path;
}

export function paintSwept(ctx,b){
  const {at,outline}=sweptLayout(b);
  const scale=ctx.canvas.width/columns;
  const relief=b.gridVariation/100*Math.min(1.3,Math.sqrt(b.gridDepth/12));
  const rise=.205*relief,soft=b.gridSoftness/100;
  const colour=n=>"#"+n.toString(16).padStart(6,"0");
  const base=colour(b.pavingGrey),seam=colour(b.gridColor===0x606955?0x423d36:b.gridColor);
  const layers=Array.from({length:3},()=>({mass:new Path2D(),faces:[],joints:new Path2D()}));
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const tile=at(x,y),points=outline(x,y),ys=points.map(p=>p[1]);
    const offsets=[0];
    if(Math.min(...ys)<2)offsets.push(columns);
    if(Math.max(...ys)>columns-2)offsets.push(-columns);
    const sides=x<2?[0,columns]:x>=columns-2?[0,-columns]:[0];
    for(const dx of sides)for(const dy of offsets){
      const p=points.map(([u,v])=>[u+dx,v+dy]);
      const path=stonePath(p,b.showGridLines ? .06+.045*soft:0);
      const layer=layers[tile.height];
      layer.faces.push({path,tile,p});
      layer.joints.addPath(path);
      for(let z=0;z<=tile.height;z++)layers[z].mass.addPath(path);
    }
  }
  ctx.save();ctx.scale(scale,scale);
  ctx.lineJoin="round";
  const ink=(color,alpha)=>{
    ctx.fillStyle=ctx.strokeStyle=color;ctx.globalAlpha=Math.min(1,alpha);
  };
  // Offset along the campaign camera's projected vertical, so that the
  // exposed sides read as depth rather than pieces sliding sideways.
  const offset=d=>ctx.translate(.52*d,.85*d);
  for(const [z,{mass,faces,joints}] of layers.entries()){
    ctx.save();offset(-rise*z);
    if(z&&rise){
      ctx.save();
      ctx.shadowColor="rgba(29,22,15,"+Math.min(.9,relief*b.gridShadow*.061)+")";
      ctx.shadowBlur=scale*(.052+.16*soft);
      ctx.shadowOffsetX=rise*scale*.9;ctx.shadowOffsetY=rise*scale*1.42;
      ink(base,1);ctx.fill(mass);ctx.restore();
      // Keep the masonry joints visible down the exposed risers.
      const steps=Math.ceil(rise*scale);
      for(let i=steps;i>0;i--){
        ctx.save();offset(rise*i/steps);
        ink(base,1);ctx.fill(mass);
        ink("#251f1a",Math.min(.68,b.gridShadow*(.011+.019*i/steps)));ctx.fill(mass);
        if(b.showGridLines){
          ink("#241f1b",.12);ctx.lineWidth=.023;ctx.stroke(joints);
        }
        ctx.restore();
      }
    }
    ink(base,1);ctx.fill(mass);
    ink(z===0?"#292521":"#fff2d7",Math.abs(z-1)*relief*.125);ctx.fill(mass);
    for(const {tile,path,p} of faces){
      const wash=ctx.createLinearGradient(...p[0],...p[5]);
      wash.addColorStop(0,"#fff6dd");wash.addColorStop(1,"#26221d");
      ctx.globalAlpha=.032;ctx.fillStyle=wash;ctx.fill(path);
      ink(tile.tint>0?"#fffbe8":"#302a23",Math.abs(tile.tint)*.105);ctx.fill(path);
      const worn=tile.wear*10000<b.stoneMaster*b.stoneWear;
      if(!b.showGridLines&&!worn)continue;
      ctx.save();ctx.clip(path);
      if(b.showGridLines){
        // Directional inset bevel, including the lower courses.
        const lip=.017+soft*.018;
        ctx.lineWidth=lip*2.5;
        ctx.save();offset(lip);
        ink("#fff8df",b.gridHighlight*.016);ctx.stroke(path);ctx.restore();
        ctx.save();offset(-lip);
        ink("#30261e",b.gridShadow*.009);ctx.stroke(path);ctx.restore();
      }
      if(worn){
        ctx.translate(...p[[0,4,5,9][tile.corner]]);
        ctx.beginPath();ctx.moveTo(-.11,-.04);ctx.lineTo(.065,-.09);
        ctx.lineTo(.095,.035);ctx.lineTo(-.045,.085);ctx.closePath();
        ink(tile.moss*100<b.stoneMoss?"#708146":"#453f36",.36);ctx.fill();
      }
      ctx.restore();
    }
    if(b.showGridLines){
      ink(seam,.78);ctx.lineWidth=.036;ctx.stroke(joints);
    }
    ctx.restore();
  }
  ctx.restore();
}
