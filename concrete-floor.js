// Reusable seamless detail layer. No simulation RNG or external assets.
let detail;
export function paintConcrete(ctx,size){
  if(!detail||detail.width!==size)detail=bake(size);
  ctx.drawImage(detail,0,0);
}

function bake(size){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const c=canvas.getContext("2d");
  let seed=712391;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Wrap the coarse samples at both edges before filtering.
  const layer=document.createElement("canvas"),l=layer.getContext("2d");
  for(const [n,amount] of [[9,10],[24,10],[63,9],[171,10],[406,11],[size,18]]){
    layer.width=layer.height=n+2;
    const pixels=l.createImageData(n+2,n+2),d=pixels.data;
    const samples=new Float32Array(n*n);
    for(let i=0;i<samples.length;i++)samples[i]=random()-.5;
    for(let y=0,i=0;y<n+2;y++)for(let x=0;x<n+2;x++,i+=4){
      const v=samples[((y+n-1)%n)*n+(x+n-1)%n];
      d[i]=d[i+1]=d[i+2]=v>0?255:0;
      d[i+3]=Math.abs(v)*amount*2;
    }
    l.putImageData(pixels,0,0);
    const pad=size/n;
    c.drawImage(layer,-pad,-pad,size+2*pad,size+2*pad);
  }
  // Staggered expansion joints, with a narrow lit lip and occasional chips.
  const h=size/10;
  for(let row=0;row<10;row++){
    const y=row*h,offset=random()*h*.85,firstTint=random();
    for(let col=-1;col<8;col++){
      const x=offset+col*size/8,w=size/8;
      const tint=col<0||col===7?firstTint:random();
      c.fillStyle=tint>.5?"#ffffff05":"#151c2306";
      c.fillRect(x,y,w,h);
      c.fillStyle="#20212622";c.fillRect(x,y,2,h);
      c.fillStyle="#fffefa15";c.fillRect(x+2,y,1,h);
      if(col<0)continue;
      for(let i=0;i<2;i++){
        const p=y+random()*(h-12);
        c.fillStyle="#29262720";
        c.beginPath();c.moveTo(x,p);c.lineTo(x+2+random()*4,p+3);c.lineTo(x,p+5+random()*6);c.fill();
      }
    }
    c.fillStyle="#23242822";c.fillRect(0,y,size,2);
    c.fillStyle="#fffdf515";c.fillRect(0,y+2,size,1);
  }
  for(let i=0;i<3400;i++){
    const a=random()**3*2+.45;
    c.fillStyle=random()<.65?"#201f1c25":"#fffdfa30";
    c.fillRect(random()*size,random()*size,a,a*.75);
  }
  return canvas;
}
