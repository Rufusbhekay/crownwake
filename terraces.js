// Bake height, contact shadows and highlights once for each floor palette.
export function paintTerraces(ctx,b,span,layout,chipPath){
  const scale=ctx.canvas.width/span;
  const relief=b.gridVariation/100*Math.min(1.4,Math.sqrt(b.gridDepth/12));
  const rise=.165*relief;
  const colour=n=>"#"+n.toString(16).padStart(6,"0");
  const base=colour(b.pavingGrey);
  const layers=Array.from({length:3},()=>({top:new Path2D(),joints:new Path2D(),faces:[]}));
  function add(points,x,y,z,tile){
    const path=new Path2D();
    for(const [u,v] of points)path.lineTo(x+u,y+v);
    path.closePath();
    // Stack solid terraces so the raised faces never expose a gap underneath.
    for(let i=0;i<=z;i++)layers[i].top.addPath(path);
    layers[z].joints.addPath(path);
    layers[z].faces.push({path,x,y,tile});
  }
  layout(add);
  ctx.save();
  ctx.scale(scale,scale);
  const ink=(colour,opacity)=>{
    ctx.fillStyle=colour;ctx.globalAlpha=Math.min(1,opacity);
  };
  for(const [z,{top,joints,faces}] of layers.entries()){
    ctx.save();
    ctx.translate(0,-rise*z);
    if(z&&relief){
      // Cast a soft shadow once per terrace, without darkening internal seams.
      ctx.save();
      ctx.shadowColor="rgba(16,15,12,"+Math.min(.95,relief*b.gridShadow*.056)+")";
      ctx.shadowBlur=scale*(.03+.002*b.gridSoftness);
      ctx.shadowOffsetX=rise*scale*.36;ctx.shadowOffsetY=rise*scale*1.4;
      ink(base,1);ctx.fill(top);
      ctx.restore();
      for(let i=Math.ceil(rise*scale);i>0;i--){
        ctx.save();ctx.translate(0,rise*i/Math.ceil(rise*scale));
        ink(base,1);ctx.fill(top);
        ink("#1b1917",Math.min(.7,relief*b.gridShadow*.031));ctx.fill(top);
        ctx.restore();
      }
      ctx.save();ctx.translate(0,-.035*relief);
      ink("#fff6dc",relief*b.gridHighlight*.065);ctx.fill(top);ctx.restore();
    }
    ink(base,1);ctx.fill(top);
    ink(z===0?"#282521":"#fff7de",Math.abs(z-1)*relief*.21);ctx.fill(top);
    for(const {path,x,y,tile} of faces){
      const tone=tile ? tile.tint*.055 : .047;
      ink(tone>0?"#fffbe6":"#292621",Math.abs(tone));ctx.fill(path);
      if(tile&&tile.wear*10000<b.stoneMaster*b.stoneWear){
        ctx.save();chipPath(ctx,{path,x,y,tile});
        ink(tile.moss*100<b.stoneMoss?"#708146":"#453f36",.38);ctx.fill();ctx.restore();
      }
    }
    if(b.showGridLines){
      ctx.strokeStyle=colour(b.gridColor===0x606955?0x47473f:b.gridColor);ctx.globalAlpha=.72;
      ctx.lineWidth=.032;ctx.stroke(joints);
    }
    ctx.restore();
  }
  ctx.restore();
}
