import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import { collectHealth } from "../pickup-blueprints.js";
import { markRecruit, clearSoldierFeedback, updateSoldierFeedback, markHealed, updateHealingGlow, displayedHealth } from "../soldier-feedback.js";

const camera=new THREE.PerspectiveCamera(37,16/9,.1,160);
const feedback=(actor,now,selected=false)=>updateSoldierFeedback(actor,selected,now,camera,720,1);
const text=[];
globalThis.document={createElement(){return {getContext(){return {
  strokeText(){},fillText(value){text.push(value)}
}}}}};

function soldier(){
  const actor=new THREE.Group(),material=new THREE.MeshStandardMaterial({color:0xcccccc});
  const body=new THREE.Mesh(new THREE.BoxGeometry(.4,1.22,.4),material);
  body.userData.characterVisual=true;
  const bar=new THREE.Group();
  bar.position.y=1.42;bar.visible=false;
  actor.add(body,bar);
  actor.userData={alive:true,hitPulse:0,healthWidget:bar,damageMaterials:[
    {material,baseColor:material.color.clone(),baseEmissive:material.emissive.clone()}
  ]};
  return actor;
}

test("loot recruits use selection's outline and glow for five one-second flashes",()=>{
  const a=soldier(),b=soldier();
  feedback(b,Math.PI/9,true);
  markRecruit(a,10);
  for(let i=0;i<5;i++){
    feedback(a,10+i);
    const {outline,joinLabel}=a.userData;
    assert.equal(outline.ink.color.getHex(),b.userData.outline.ink.color.getHex());
    assert.equal(outline.ink.opacity,.98);
    assert.ok(outline.visual.material.emissive.equals(b.userData.outline.visual.material.emissive));
    assert.ok(joinLabel.isSprite);
    feedback(a,10+i+.5);
    assert.ok(Math.abs(outline.ink.opacity-.49)<1e-6);
    feedback(a,10+i+.99);
    assert.ok(outline.ink.opacity<.001);
    assert.ok(outline.visual.material.emissiveIntensity<.121);
  }
  assert.deepEqual(text,["+1"]);
  feedback(a,15);
  assert.equal(a.children.length,2);
  assert.equal(a.userData.outline,undefined);
  assert.equal(a.userData.joinLabel,undefined);
  assert.equal(a.children[0].material.emissiveIntensity,.12);
});

test("selecting and moving a recruit never duplicates the shell or cancels the label",()=>{
  const actor=soldier(),data=actor.userData;
  markRecruit(actor,0);
  feedback(actor,1);
  const {outline,joinLabel,healthWidget}=data;
  outline.visual.position.set(.25,.1,-.05);
  healthWidget.position.set(.25,1.52,-.05);
  healthWidget.visible=true;
  feedback(actor,1,true);
  assert.equal(actor.children.length,4);
  assert.equal(data.outline,outline);
  assert.ok(outline.shell.position.equals(outline.visual.position));
  assert.equal(joinLabel.position.x,.25);
  assert.equal(joinLabel.position.z,-.05);
  assert.ok(joinLabel.position.y>healthWidget.position.y);
  feedback(actor,2,false);
  assert.equal(data.joinLabel,joinLabel);
  feedback(actor,5,true);
  assert.equal(data.joinLabel,undefined);
  assert.equal(data.outline,outline);
  feedback(actor,6,false);
  assert.equal(actor.children.length,2);
});

test("each loot ally has a separate label and death or removal cleans it up",()=>{
  const a=soldier(),b=soldier();
  markRecruit(a,0);markRecruit(b,1);
  feedback(a,1);feedback(b,1);
  assert.notEqual(a.userData.joinLabel,b.userData.joinLabel);
  assert.equal(a.userData.joinLabel.material.map,b.userData.joinLabel.material.map);
  a.userData.alive=false;
  feedback(a,1.5);
  assert.equal(a.children.length,2);
  assert.equal(b.children.length,4);
  clearSoldierFeedback(b);
  assert.equal(b.children.length,2);
});

function healingSoldier(faction,hp){
  const actor=soldier(),bar=actor.userData.healthWidget;
  const main=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    color:faction==="player"?0x35c9c2:0x22262b
  }));
  bar.add(main);
  bar.userData={main,width:.59,hold:.2,current:hp,lagHealth:hp};
  Object.assign(actor.userData,{hp,maxHp:32,faction});
  return actor;
}

test("CH and EN healing blinks the existing bar fill for five seconds without an edge halo",()=>{
  for(const faction of ["player","amber"]){
    const a=healingSoldier(faction,25),b=healingSoldier(faction,5),full=healingSoldier(faction,32);
    const members=[a,b,full],horde={};
    for(const unit of members)unit.userData.horde=horde;
    const widget=a.userData.healthWidget,bar=widget.userData;
    const base=bar.main.material.color.clone(),layers=widget.children.length;
    collectHealth({position:a.position,userData:{alive:true}},members,{healAmount:10,pickupRadius:1},unit=>markHealed(unit,10));
    assert.equal(bar.current,32);
    assert.equal(b.userData.healthWidget.userData.current,15);
    assert.equal(full.userData.healthWidget.userData.heal,undefined);
    assert.equal(widget.visible,true);
    assert.equal(updateHealingGlow(a,10,false),true);
    assert.equal(widget.children.length,layers);
    assert.ok(bar.main.material.color.g>base.g);
    assert.equal(a.children[0].material.emissiveIntensity,1);
    updateHealingGlow(a,10.2,false);
    const peak=bar.main.material.color.g;
    updateHealingGlow(a,10.6,false);
    assert.ok(bar.main.material.color.g<peak);
    assert.equal(updateHealingGlow(a,14.9,false),true);
    assert.equal(updateHealingGlow(a,15,false),false);
    assert.equal(widget.children.length,layers);
    assert.ok(bar.main.material.color.equals(base));
  }
});

test("a second heal refreshes the same glow and death clears it",()=>{
  const a=healingSoldier("player",12),bar=a.userData.healthWidget.userData;
  markHealed(a,0);
  const heal=bar.heal;
  updateHealingGlow(a,1,true);
  assert.ok(bar.main.material.color.equals(heal.base));
  markHealed(a,2);
  assert.equal(bar.heal,heal);
  assert.equal(updateHealingGlow(a,6,true),true);
  assert.ok(bar.main.material.color.equals(heal.base));
  a.userData.alive=false;
  assert.equal(updateHealingGlow(a,6.1,true),false);
  assert.equal(bar.heal,undefined);
});

test("pickup HP is instant while the bar delays, fills smoothly and refreshes from its visible value",()=>{
  const unit=healingSoldier("player",5),bar=unit.userData.healthWidget.userData;
  const pickup=now=>collectHealth({position:unit.position,userData:{alive:true}},[unit],
    {healAmount:10,pickupRadius:1},(soldier,previous)=>markHealed(soldier,now,previous));
  pickup(1);
  assert.equal(unit.userData.hp,15);
  assert.equal(displayedHealth(bar,1.25),5);
  assert.ok(Math.abs(displayedHealth(bar,3.55)-10)<1e-6);
  pickup(3.55);
  assert.equal(unit.userData.hp,25);
  assert.ok(Math.abs(displayedHealth(bar,3.75)-10)<1e-6);
  assert.equal(displayedHealth(bar,8.36),25);
});

test("EN health bar respects custom timing and never fills past fresh damage",()=>{
  const unit=healingSoldier("amber",10),bar=unit.userData.healthWidget.userData;
  unit.userData.hp=20;
  markHealed(unit,0,10,{healFillDelay:.5,healFillTime:1});
  assert.equal(displayedHealth(bar,.5),10);
  assert.equal(displayedHealth(bar,1),15);
  bar.current=unit.userData.hp=8;
  assert.equal(displayedHealth(bar,1.1),8);
  assert.equal(displayedHealth(bar,1.6),8);
});

test("body effect pulses stop after their chosen duration",async()=>{
  const {bodyEffectPulse}=await import("../soldier-feedback.js");
  assert.equal(bodyEffectPulse(4,4,2),1);
  assert.equal(bodyEffectPulse(4.5,4,2),0);
  assert.equal(bodyEffectPulse(5,4,2),1);
  assert.equal(bodyEffectPulse(6,4,2),0);
});
