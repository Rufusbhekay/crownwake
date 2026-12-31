// An organic, stable fade field. The pattern is in circle-local coordinates
// (not random per frame), so a moving or resized decal never flickers.
export function organicCircleRadius(x,y){
  const r=Math.min(1,Math.hypot(x,y));
  if(r===0||r===1)return r;
  const noise=.50*Math.sin(7*x+3*y+.6)+.30*Math.sin(12*x-9*y+1.8)+.20*Math.sin(19*x+11*y+.4);
  return Math.max(0,Math.min(1,r+.52*noise*Math.sin(Math.PI*r)));
}
export function circleFadeCoverage(radius,percent){
  const strength=Math.max(0,Math.min(3,percent/100));
  const warped=Math.max(0,Math.min(1,radius))**(1+2*Math.max(0,strength-1));
  const smooth=warped*warped*(3-2*warped);
  return 1-Math.min(1,strength)*(1-smooth);
}
// Keep the texture path and WebGL shader path in agreement.
export const circleFadeGLSL=`
float organicCircleFade(vec2 uv,float strength){
  vec2 q=(uv-.5)*2.;
  float r=clamp(length(q),0.,1.);
  float noise=.50*sin(7.*q.x+3.*q.y+.6)+.30*sin(12.*q.x-9.*q.y+1.8)+.20*sin(19.*q.x+11.*q.y+.4);
  float warped=clamp(r+.52*noise*sin(3.14159265359*r),0.,1.);
  float s=clamp(strength,0.,3.);
  float shaped=pow(warped,1.+2.*max(0.,s-1.));
  return mix(1.,smoothstep(0.,1.,shaped),min(s,1.));
}
`;
