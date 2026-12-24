// World units and seconds in both Campaign and the network simulation.
export function coinLaunch(settings,angle,scatter,random){
  const gravity=12*settings.coinBounceRate**2;
  const height=settings.coinBounceHeight*(.75+random()*.5);
  const speed=(.7+random()*1.4)*scatter;
  return {gravity,vy:Math.sqrt(2*gravity*height),vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,bounces:0};
}

export function advanceCoin(p,flight,ground,count,dt){
  flight.vy-=flight.gravity*dt;
  p.x+=flight.vx*dt;p.z+=flight.vz*dt;p.y+=flight.vy*dt;
  if(p.y>ground)return flight;
  p.y=ground;
  if(flight.bounces>=count||Math.abs(flight.vy)<=.42)return null;
  flight.vy=Math.abs(flight.vy)*.42;flight.vx*=.68;flight.vz*=.68;flight.bounces++;
  return flight;
}
