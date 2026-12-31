// Visual grid spacing is a multiplier of the original eight cells per diameter.
// Center aligned, independent of ring radius, opacity or gameplay boundaries.
export function circleGridOffsets(scale=1,resolution=512){
  const spacing=resolution*Math.max(.25,Math.min(3,scale))/8;
  const offsets=[resolution/2];
  for(let offset=spacing;offset<resolution/2;offset+=spacing){
    offsets.push(resolution/2-offset,resolution/2+offset);
  }
  return offsets.sort((a,b)=>a-b);
}

// Analytic coverage allows genuine subpixel lines. No fixed minimum screen
// pixel width: line strength and thickness remain responsive at small values.
export const circleGridGLSL=`
float circleGrid(vec2 uv,float gridSize,float gridWidth){
  if(gridWidth<=0.)return 0.;
  float count=8./max(.25,gridSize);
  vec2 cells=(uv-.5)*count;
  vec2 pixel=max(fwidth(cells),vec2(.00001));
  vec2 dist=abs(fract(cells+.5)-.5)/pixel;
  vec2 halfWidth=min(vec2(.45),vec2(.00390625*gridWidth*count))/pixel;
  vec2 coverage=clamp(min(dist+.5,halfWidth)-max(dist-.5,-halfWidth),0.,1.);
  return max(coverage.x,coverage.y);
}
`;
