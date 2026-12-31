import test from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "../vendor/three.module.js";
import {soldierLogic,combatProgressStalled,roamProgressStalled,behaviourDefaults} from "../soldier-logic.js";

test("oscillating duels without real progress expire but closing distance or damage refreshes the watchdog",()=>{
  const data={},foe={userData:{hp:20,shield:5}};
  assert.equal(combatProgressStalled(data,foe,1.5,0),false);
  for(let i=0;i<7;i++)assert.equal(combatProgressStalled(data,foe,i%2?1.53:1.5,.5),false);
  assert.equal(combatProgressStalled(data,foe,1.54,.5),true);
  assert.equal(combatProgressStalled(data,foe,1.3,.5),false);
  assert.equal(combatProgressStalled(data,foe,1.3,3.9),false);
  foe.userData.shield-=1;
  assert.equal(combatProgressStalled(data,foe,1.3,.5),false);
  assert.equal(combatProgressStalled(data,foe,1.3,3.9),false);
});
test("an unreachable local roaming target expires rather than freezing a whole formation",()=>{
  const data={roamTarget:new Vector3(2,0,0)};
  assert.equal(roamProgressStalled(data,1,0),false);
  assert.equal(roamProgressStalled(data,.8,2.4),false);
  assert.equal(roamProgressStalled(data,.8,2.4),false);
  assert.equal(roamProgressStalled(data,.8,.1),true);
  data.roamTarget=new Vector3(0,0,2);
  assert.equal(roamProgressStalled(data,1,2.5),false);
});
function scenario(){
  const a={id:1,visible:true,position:new Vector3(0,0,0),scale:new Vector3(1,1,1),rotation:{y:0},userData:{alive:true,hp:20,shield:0,faction:"coral",horde:{},velocity:new Vector3(),collisionHalf:{x:.2,z:.2}}};
  const b={id:2,visible:true,position:new Vector3(1.05,0,0),scale:new Vector3(1,1,1),rotation:{y:0},userData:{alive:true,hp:20,shield:0,faction:"amber",horde:{},velocity:new Vector3(),collisionHalf:{x:.2,z:.2}}};
  a.userData.horde.targetHorde=b.userData.horde;
  b.userData.horde.targetHorde=a.userData.horde;
  const ctx={GROUND_Y:0,CH_ATTACK_RADIUS:4,followers:[],enemyUnits:[a,b],placedModels:[],totalTime:0,soldierSettings:{enSeekSpeed:1,enRoamSpeed:1},blueprints:behaviourDefaults,dealDamage:(attacker,victim)=>{victim.userData.hp-=5;return true},rand:()=>.25};
  const sim=soldierLogic(ctx);
  sim.assignEnemyEngagements([a,b]);
  return {a,b,ctx,sim};
}
test("invalid turn ownership cannot leave two live enemies permanently waiting for each other",()=>{
  const {a,b,ctx,sim}=scenario();
  a.userData.duelTurnId=b.userData.duelTurnId=999;
  for(let i=0;i<80;i++){
    ctx.totalTime+=1/60;
    for(const actor of [a,b])sim.moveSoldier(actor,[a,b],actor.position.clone(),0,1/60);
  }
  assert.ok(a.userData.hp+b.userData.hp<40,"at least one real hit after repairing stale turn");
});
test("a physically blocked duel is released without teleporting or damaging soldiers",()=>{
  const {a,b,ctx,sim}=scenario();
  // A blocked lunge oscillates around its hold position without connecting.
  b.position.set(1.29,0,0);
  for(let i=0;i<300&&a.userData.lockedTarget;i++){
    ctx.totalTime+=1/60;
    a.position.set(0,0,0);b.position.set(1.29,0,0);
    a.userData.velocity.set(0,0,0);b.userData.velocity.set(0,0,0);
    for(const actor of [a,b])sim.moveSoldier(actor,[a,b],actor.position.clone(),0,1/60);
  }
  assert.equal(a.userData.lockedTarget,null);
  assert.equal(b.userData.lockedTarget,null);
  assert.equal(a.userData.hp+b.userData.hp,40);
  assert.ok(a.position.distanceTo(new Vector3())<.05);
});
