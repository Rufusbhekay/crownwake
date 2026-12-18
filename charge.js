// Find the earliest soldier or obstacle crossed by a charge segment.
export function chargeImpact(start,end,targets,boxes,radius){
 const dx=end.x-start.x,dz=end.z-start.z,len2=dx*dx+dz*dz;let best=1,actor=null,blocked=false;
 for(const box of boxes){
  let enter=0,exit=1;
  for(const [origin,delta,min,max] of [[start.x,dx,box.minX-radius,box.maxX+radius],[start.z,dz,box.minZ-radius,box.maxZ+radius]]){
   if(Math.abs(delta)<1e-9){if(origin<min||origin>max){enter=2;break}}
   else{let a=(min-origin)/delta,b=(max-origin)/delta;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);exit=Math.min(exit,b)}
  }
  if(enter<=exit&&enter<=best&&enter<=1){best=enter;actor=null;blocked=true}
 }
 for(const target of targets){
  if(!len2)continue;const ox=start.x-target.x,oz=start.z-target.z,b=2*(ox*dx+oz*dz),c=ox*ox+oz*oz-radius*radius,disc=b*b-4*len2*c;
  if(disc<0)continue;const hit=c<=0?0:(-b-Math.sqrt(disc))/(2*len2);
  if(hit>=0&&hit<best){best=hit;actor=target.actor;blocked=false}
 }
 return {fraction:best,actor,blocked};
}
