import * as THREE from "./vendor/three.module.js";

const white=new THREE.Color(0xffffff),glow=new THREE.Color(0xf8fff3);
const hitTint=new THREE.Color(0xffe2c2),hitLight=new THREE.Color(0xff5533);
const duration=5;
let labelTexture;

const healDuration=3.5,healTint=new THREE.Color(0x79ff9b);
let healTexture;

// A soft horizontal halo, shared by every health bar.
function healthHalo(){
  if(healTexture)return healTexture;
  const w=96,h=40,pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=Math.max(0,Math.abs(x+.5-w/2)-26),dy=Math.abs(y+.5-h/2);
    const alpha=Math.round(255*Math.exp(-(dx*dx+dy*dy)/84));
    pixels.set([255,255,255,alpha],(y*w+x)*4);
  }
  healTexture=new THREE.DataTexture(pixels,w,h);
  healTexture.minFilter=healTexture.magFilter=THREE.LinearFilter;
  healTexture.needsUpdate=true;
  return healTexture;
}

// Delay the displayed gain only. Damage must always use the real HP.
export function displayedHealth(bar,now){
  const fill=bar.heal?.fill;
  if(!fill||bar.current!==fill.target)return bar.current;
  const t=THREE.MathUtils.smoothstep(now,fill.begin,fill.end);
  return THREE.MathUtils.lerp(fill.from,fill.target,t);
}

export function markHealed(unit,now,previousHp,{healFillDelay=.3,healFillTime=2}={}){
  const widget=unit.userData.healthWidget;
  if(!widget)return;
  const bar=widget.userData;
  const from=bar.heal?.fill?displayedHealth(bar,now):(previousHp??bar.current);
  bar.current=unit.userData.hp;
  bar.lagHealth=from;
  bar.hold=0;
  if(!bar.heal){
    const halo=new THREE.Mesh(bar.main.geometry,new THREE.MeshBasicMaterial({
      map:healthHalo(),color:0x44ff80,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false
    }));
    halo.scale.set(bar.width+.52,.46,1);
    halo.renderOrder=32;
    halo.raycast=()=>{};
    widget.add(halo);
    bar.heal={halo,base:bar.main.material.color.clone()};
  }
  bar.heal.start=now;
  const begin=now+healFillDelay;
  bar.heal.fill={from,target:bar.current,begin,end:begin+healFillTime};
  widget.visible=true;
}

export function updateHealingGlow(unit,now,reducedMotion){
  const widget=unit.userData.healthWidget,bar=widget.userData;
  if(!bar.heal)return false;
  const {halo,base,start}=bar.heal,age=now-start;
  bar.main.material.color.copy(base);
  if(!unit.userData.alive||age>=healDuration){
    widget.remove(halo);
    halo.material.dispose();
    delete bar.heal;
    return false;
  }
  const pulse=reducedMotion?1:.8+.2*Math.cos(age*4.5);
  const strength=pulse*(1-THREE.MathUtils.smoothstep(age,healDuration-1,healDuration));
  halo.material.opacity=.76*strength;
  bar.main.material.color.lerp(healTint,.85*strength);
  return true;
}

function makeLabel(){
  if(!labelTexture){
    const canvas=document.createElement("canvas");
    canvas.width=96;canvas.height=64;
    const ctx=canvas.getContext("2d");
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 48px Arial, sans-serif";
    ctx.strokeStyle="#19322f";ctx.lineJoin="round";ctx.lineWidth=8;ctx.fillStyle="#ffffff";
    ctx.strokeText("+1",48,34);ctx.fillText("+1",48,34);
    labelTexture=new THREE.CanvasTexture(canvas);
    labelTexture.colorSpace=THREE.SRGBColorSpace;
  }
  const label=new THREE.Sprite(new THREE.SpriteMaterial({
    map:labelTexture,sizeAttenuation:false,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false
  }));
  label.center.set(.5,0);label.renderOrder=45;label.raycast=()=>{};
  return label;
}

function makeOutline(actor){
  const visual=actor.children.find(child=>child.userData.characterVisual);
  const shell=visual.clone(true);
  delete shell.userData.characterVisual;
  const ink=new THREE.MeshBasicMaterial({
    color:0x172126,side:THREE.BackSide,transparent:true,depthWrite:false
  });
  shell.traverse(child=>{
    if(!child.isMesh)return;
    child.material=Array.isArray(child.material)?child.material.map(()=>ink):ink;
    child.castShadow=false;child.receiveShadow=false;child.renderOrder=42;
    child.raycast=()=>{};
  });
  actor.add(shell);
  return {visual,shell,ink};
}

function clearLabel(actor){
  const data=actor.userData;
  actor.remove(data.joinLabel);
  data.joinLabel.material.dispose();
  delete data.joinLabel;
  delete data.joinedAt;
}

export function clearSoldierFeedback(actor){
  const data=actor.userData;
  if(data.joinLabel)clearLabel(actor);
  if(data.outline){
    actor.remove(data.outline.shell);
    data.outline.ink.dispose();
    delete data.outline;
  }
}

export function markRecruit(actor,now){
  const data=actor.userData;
  data.joinedAt=now;
  data.joinLabel??=makeLabel();
  actor.add(data.joinLabel);
}

// The game clock pauses with the game and stays at normal speed during orders.
export function updateSoldierFeedback(actor,selected,now,camera,viewportHeight,size){
  const data=actor.userData;
  if(!data.alive){
    if(data.outline||data.joinLabel)clearSoldierFeedback(actor);
    return;
  }
  const age=data.joinLabel?now-data.joinedAt:0;
  if(age>=duration)clearLabel(actor);
  const joining=!!data.joinLabel;
  const pulse=selected ? .5+.5*Math.sin(now*4.5) : 0;
  let strength=selected?1:0;
  if(joining){
    // Five quick flashes, each easing back to transparent over one second.
    const blink=.5+.5*Math.cos(Math.PI*(age%1));
    strength=selected ? .25+.75*blink : blink;
    const label=data.joinLabel,bar=data.healthWidget;
    label.position.copy(bar.position);
    label.position.y+=Math.max(0,1.22*(size-1))+(bar.visible ? .22 : .05);
    const height=2*16/(viewportHeight*camera.projectionMatrix.elements[5]);
    label.scale.set(height*1.5,height,1);
    label.material.opacity=Math.min(1,(duration-age)/.5);
  }
  if(selected||joining){
    const {visual,shell,ink}=data.outline??=makeOutline(actor);
    shell.position.copy(visual.position);
    shell.quaternion.copy(visual.quaternion);
    shell.scale.copy(visual.scale).multiplyScalar(1.11);
    ink.opacity=(joining ? .98 : .88+pulse*.1)*strength;
  }else if(data.outline)clearSoldierFeedback(actor);

  // Start from the original material every frame so repeated flashes never accumulate.
  const hit=data.hitPulse;
  for(const {material,baseColor,baseEmissive} of data.damageMaterials){
    if(baseColor)material.color.copy(baseColor).lerp(white,(joining ? .18 : .08+pulse*.1)*strength).lerp(hitTint,hit*.32);
    if(baseEmissive){
      material.emissive.copy(baseEmissive).lerp(glow,.65*strength).lerp(hitLight,hit);
      material.emissiveIntensity=.12+strength*(joining ? .83 : .33+pulse*.5)+hit*2;
    }
  }
}
