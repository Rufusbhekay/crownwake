import {paintTerraces} from "./terraces.js?v=045b71427814";

export const columns=24,rows=36,period=30;
const wrap=(x,n)=>(x%n+n)%n;
const tau=Math.PI*2;

// Shared half-brick knots ensure adjacent rows trace exactly the same curve.
export function sweptLayout({gridSeed,pavingCurve,pavingFrequency,pavingNoise}){
  let seed=gridSeed;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const [a,b,c,d,e]=Array.from({length:5},()=>tau*roll());
  const frequency=Math.max(1,Math.round(pavingFrequency));
  const amplitude=pavingCurve/100*4.8/frequency;
  const noise=pavingNoise/100;
  const cells=Array.from({length:columns*rows},(_,i)=>{
    const x=tau*(i%columns)/columns,y=tau*Math.floor(i/columns)/rows;
    // Long shelves follow the sweep but occasionally cut across courses.
    const field=Math.sin(3*y+.67*Math.sin(x+c)+d)+.44*Math.cos(2*x-y+a)
      +noise*(.42*Math.sin(3*x+2*y+b)+.21*Math.cos(5*x-3*y+e));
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

export function paintSwept(ctx,b){
  const {at,outline}=sweptLayout(b);
  paintTerraces(ctx,b,columns,add=>{
    // Wrap only stones that intersect the texture or its shadow margin.
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      const tile=at(x,y),points=outline(x,y);
      tile.chip=points[[0,4,5,9][tile.corner]];
      const ys=points.map(p=>p[1]);
      const offsets=[0];
      if(Math.min(...ys)<2)offsets.push(columns);
      if(Math.max(...ys)>columns-2)offsets.push(-columns);
      const sides=x<2?[0,columns]:x>=columns-2?[0,-columns]:[0];
      for(const dx of sides)for(const dy of offsets)add(points,dx,dy,tile.height,tile);
    }
  },(ctx,{path,tile,x,y})=>{
    const p=tile.chip;
    ctx.clip(path);ctx.translate(p[0]+x,p[1]+y);
    ctx.beginPath();ctx.moveTo(-.11,-.04);ctx.lineTo(.065,-.09);
    ctx.lineTo(.095,.035);ctx.lineTo(-.045,.085);ctx.closePath();
  });
}
