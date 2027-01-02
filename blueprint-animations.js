import { BOMB_KEY } from "./bomb-blueprint.js?v=67a30a02ab58";
import { TALL_KEY, COIN_KEY, COIN_CRATE_KEY } from "./pickup-blueprints.js?v=757c5a9049fe";

export const animationDefaults={
  energyAnimation:true,energyFloatOnly:false,energySpinSpeed:90,energyBobHeight:.2,energyBobPeriod:2.5,
  bombAnimation:true,bombFloatOnly:false,bombSpinSpeed:90,bombBobHeight:.2,bombBobPeriod:2.5,
  healthAnimation:true,healthFloatOnly:false,healthSpinSpeed:90,healthBobHeight:.2,healthBobPeriod:2.5,
  coinAnimation:true,coinSpinSpeed:360,
  squareAnimation:true,squareBounceDelay:10,
  tallAnimation:true,tallBounceDelay:10
};
export const animationBounds={
  energySpinSpeed:[15,360],energyBobHeight:[0,1],energyBobPeriod:[.5,6],
  bombSpinSpeed:[15,360],bombBobHeight:[0,1],bombBobPeriod:[.5,6],
  healthSpinSpeed:[15,360],healthBobHeight:[0,1],healthBobPeriod:[.5,6],coinSpinSpeed:[0,1080],squareBounceDelay:[1,60],tallBounceDelay:[1,60]};

const duration=.8;
export function animateBlueprint(data,settings,dt){
  const pivot=data.bounceGroup;
  const type=data.dynamitePickup?"bomb":data.energyPickup?"energy":(data.healthPickup||data.shieldPickup||data.invinciblePickup)?"health":data.placedModelKey===BOMB_KEY?"bomb":data.placedModelKey===COIN_KEY?"coin":null;
  if(type){
    // Spin and float the visual only. Trigger positions and saved tilt stay fixed.
    const enabled=settings[type+"Animation"];
    if(type==="coin"){
      pivot.rotation.y=enabled?(pivot.rotation.y+settings.coinSpinSpeed*dt*Math.PI/180)%(2*Math.PI):0;
      pivot.position.y=0;
      return;
    }
    pivot.rotation.y=enabled&&!settings[type+"FloatOnly"]
      ? (pivot.rotation.y+settings[type+"SpinSpeed"]*dt*Math.PI/180)%(2*Math.PI)
      : 0;
    data.bobPhase=enabled?(data.bobPhase??0)+dt/settings[type+"BobPeriod"]:0;
    data.bobPhase%=1;
    pivot.position.y=settings[type+"BobHeight"]*(1-Math.cos(2*Math.PI*data.bobPhase))/2;
    return;
  }
  if(!data.interactable)return;
  if(data.placedModelKey===COIN_CRATE_KEY){
    // Preserve the authored box dimensions through idle and hit updates.
    pivot.scale.y=1;
    data.idleTime=0;
    data.bounceTime=null;
    return;
  }
  const tall=data.placedModelKey===TALL_KEY;
  const enabled=tall?settings.tallAnimation:settings.squareAnimation;
  const delay=tall?settings.tallBounceDelay:settings.squareBounceDelay;
  // A hit takes precedence over an idle pulse and restarts the idle wait.
  if(data.bounceTime!=null){
    data.idleTime=0;
    data.bounceTime+=dt;
    const t=data.bounceTime;
    pivot.scale.y=t>=duration?1:1+.13*Math.exp(-4.5*t)*Math.sin(15*t);
    if(t>=duration)data.bounceTime=null;
    return;
  }
  data.idleTime=enabled?(data.idleTime??0)+dt:0;
  const t=data.idleTime-delay;
  if(t<0||t>=duration){
    if(t>=duration)data.idleTime=0;
    pivot.scale.y=1;
    return;
  }
  // Two fading squash-and-stretch cycles, anchored at the base.
  const phase=t/duration;
  pivot.scale.y=1+.24*(1-phase)**2*Math.sin(4*Math.PI*phase);
}
