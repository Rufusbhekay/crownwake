import {paintTerraces} from "./terraces.js?v=045b71427814";
// All relief is baked into the repeating floor map. Gameplay stays on the flat grid.
export const span=24;
const wrap=n=>(n%span+span)%span;
export function courtyardLayout({gridSeed,pavingNoise}){
  let seed=gridSeed;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Integer frequencies make the curved terrace boundaries periodic in both axes.
  const phases=Array.from({length:7},()=>roll()*2*Math.PI);
  const levels=Array.from({length:span*span},(_,i)=>{
    const x=i%span*Math.PI*2/span,y=Math.floor(i/span)*Math.PI*2/span;
    const rough=pavingNoise/100;
    const field=Math.sin(2*x+y+phases[0]+.85*Math.sin(2*y+phases[1]))
      +.82*Math.cos(2*y-x+phases[2])+.48*Math.sin(x+y+phases[3])
      +rough*(.7*Math.sin(4*x-3*y+phases[4])+.5*Math.cos(5*y+x+phases[5])
      +.36*Math.sin(7*x+6*y+phases[6]));
    return field<-.52?0:field>.52?2:1;
  });
  const at=(x,y)=>levels[wrap(y)*span+wrap(x)];
  // Avoid isolated pits and peaks that could be mistaken for traps.
  const filtered=levels.map((h,i)=>{
    const x=i%span,y=Math.floor(i/span);
    const neighbours=[at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1)];
    return neighbours.includes(h)?h:Math.round(neighbours.reduce((a,b)=>a+b)/4);
  });
  levels.splice(0,levels.length,...filtered);
  // Diamonds take the prevailing height at their four-way junction.
  const inserts=levels.map((h,i)=>{
    const x=i%span,y=Math.floor(i/span);
    const around=[h,at(x-1,y),at(x,y-1),at(x-1,y-1)];
    return around.find(v=>around.filter(n=>n===v).length>=2);
  });
  const stones=levels.map((height,i)=>({height,insert:inserts[i],tint:roll()-.5,
    wear:roll(),moss:roll(),corner:Math.floor(roll()*4)}));
  return (x,y)=>stones[wrap(y)*span+wrap(x)];
}

export function paintCourtyardOctagons(ctx,b){
  const stone=courtyardLayout(b),c=b.pavingCut/100;
  const slab=[[c,0],[1-c,0],[1,c],[1,1-c],[1-c,1],[c,1],[0,1-c],[0,c]];
  const diamond=[[0,-c],[c,0],[0,c],[-c,0]];
  paintTerraces(ctx,b,span,add=>{
    for(let y=-1;y<=span;y++)for(let x=-1;x<=span;x++){
      const tile=stone(x,y);
      add(slab,x,y,tile.height,tile);
      add(diamond,x,y,tile.insert,null);
    }
  },(ctx,{x,y,tile})=>{
    ctx.translate(x+.5,y+.5);ctx.rotate(tile.corner*Math.PI/2);
    const u=c-.5;
    ctx.beginPath();ctx.moveTo(u,-.5);ctx.lineTo(u+.12,-.5);ctx.lineTo(u+.04,-.436);
    ctx.lineTo(u-.06,-.44);ctx.closePath();
  });
}
