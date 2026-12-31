// The source artwork, not the retinted palette, identifies the branding.
// Keeping this separate from the body silhouette avoids black cube seams.
export function skinMarkCoverage(r,g,b,variant){
  if(variant===7)return Math.max(0,Math.min(1,(g-120)/135));
  if(variant===6)return Math.max(0,Math.min(1,(r-b+6)/235));
  return Math.max(0,Math.min(1,(Math.min(r,g,b)-145)/100));
}

// Precompute distances to actual printed shape boundaries. The first two
// faces are continuous artwork; the top-cap atlas and separate rear are not.
export function skinOutlineDistance(source,width,height,variant,faceWidth=151){
  const labels=new Uint8Array(width*height);
  const field=new Float32Array(labels.length).fill(Infinity);
  const regions=[[0,Math.min(faceWidth*2,width)],[Math.min(faceWidth*3,width),width]];
  for(const [start,end] of regions){
    for(let y=0;y<height;y++)for(let x=start;x<end;x++){
      const i=y*width+x,p=i*4;
      const r=source[p],g=source[p+1],b=source[p+2];
      // Redline has an additional printed red panel beneath its white marks.
      labels[i]=skinMarkCoverage(r,g,b,variant)>=.5?1:variant===3&&r>g+60?2:0;
    }
    for(let y=0;y<height;y++)for(let x=start;x<end;x++){
      const i=y*width+x,label=labels[i];
      if((x>start&&labels[i-1]!==label)||(x+1<end&&labels[i+1]!==label)||
         (y>0&&labels[i-width]!==label)||(y+1<height&&labels[i+width]!==label))field[i]=.5;
    }
    // Two-pass chamfer distance, cached once per source atlas. No artificial
    // stroke is added at the texture border, cap or the atlas gutters.
    const diagonal=Math.SQRT2;
    for(let y=0;y<height;y++)for(let x=start;x<end;x++){
      const i=y*width+x;
      let d=field[i];
      if(x>start)d=Math.min(d,field[i-1]+1);
      if(y>0){
        d=Math.min(d,field[i-width]+1);
        if(x>start)d=Math.min(d,field[i-width-1]+diagonal);
        if(x+1<end)d=Math.min(d,field[i-width+1]+diagonal);
      }
      field[i]=d;
    }
    for(let y=height-1;y>=0;y--)for(let x=end-1;x>=start;x--){
      const i=y*width+x;
      let d=field[i];
      if(x+1<end)d=Math.min(d,field[i+1]+1);
      if(y+1<height){
        d=Math.min(d,field[i+width]+1);
        if(x>start)d=Math.min(d,field[i+width-1]+diagonal);
        if(x+1<end)d=Math.min(d,field[i+width+1]+diagonal);
      }
      field[i]=d;
    }
  }
  return field;
}

// Stroke is centred on the printed boundary, with a one-texel antialias ramp.
// Zero is an exact no-op: the original artwork and colours remain intact.
export function applySkinOutline(rgba,distance,amount,fade=0){
  const opacity=1-Math.max(0,Math.min(100,fade))/100;
  if(!(amount>0)||opacity===0)return;
  const half=amount/2;
  for(let i=0;i<distance.length;i++){
    const alpha=Math.max(0,Math.min(1,half+.5-distance[i]));
    if(alpha===0)continue;
    const p=i*4,remain=1-alpha*opacity;
    rgba[p]*=remain;rgba[p+1]*=remain;rgba[p+2]*=remain;
  }
}
