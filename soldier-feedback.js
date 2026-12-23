import * as THREE from "./vendor/three.module.js";

const white=new THREE.Color(0xffffff),glow=new THREE.Color(0xf8fff3);
const hitTint=new THREE.Color(0xffe2c2),hitLight=new THREE.Color(0xff5533);
const duration=5;
const bodyEffectColors=new Map();
function effectColor(value){
  if(!bodyEffectColors.has(value))bodyEffectColors.set(value,new THREE.Color(value));
  return bodyEffectColors.get(value);
}
// Install one shared-height gradient across all meshes of a soldier model.
export function prepareBodyGradient(visual,gradientStart={value:0},baseIntensity=.12,secondaryColor=null){
  if(!visual)return;
  visual.updateWorldMatrix(true,true);
  const inverse=new THREE.Matrix4().copy(visual.matrixWorld).invert();
  const bounds=new THREE.Box3(),partBounds=new THREE.Box3(),meshes=[];
  visual.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry?.attributes?.position)return;
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const matrix=new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    partBounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
    bounds.union(partBounds);meshes.push({mesh,matrix});
  });
  if(bounds.isEmpty())return;
  const bottom=bounds.min.y,height=Math.max(.0001,bounds.max.y-bottom);
  for(const {mesh,matrix} of meshes){
    mesh.userData.bodyGradientMatrix=matrix;mesh.userData.bodyGradientBounds={bottom,height};
    for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
      if(!material?.color||!material.emissive)continue;
      const baseColor=material.color.clone(),baseEmissive=material.emissive.clone().multiplyScalar(baseIntensity??material.emissiveIntensity??1);
      // Reuse the uniform object already held by the compiled WebGL program.
      let secondaryUniform,primaryUniform;
      if(secondaryColor!==null){
        // Both base colours remain live even when Three.js reuses a program.
        primaryUniform=material.userData.chPrimaryUniform;
        if(!primaryUniform?.value?.isColor){
          primaryUniform={value:baseColor.clone()};
          material.userData.chPrimaryUniform=primaryUniform;
        }else primaryUniform.value.copy(baseColor);
        secondaryUniform=material.userData.chSecondaryUniform;
        if(!secondaryUniform?.value?.isColor){
          secondaryUniform={value:new THREE.Color(secondaryColor)};
          material.userData.chSecondaryUniform=secondaryUniform;
        }else secondaryUniform.value.setHex(secondaryColor);
      }
      material.onBeforeCompile=shader=>{
        shader.uniforms.bodyGradientMatrix={value:matrix};
        shader.uniforms.bodyGradientBottom={value:bottom};
        shader.uniforms.bodyGradientHeight={value:height};
        shader.uniforms.bodyGradientStart=gradientStart;
        shader.uniforms.bodyBaseColor=primaryUniform??{value:baseColor};
        if(secondaryUniform)shader.uniforms.bodySecondaryColor=secondaryUniform;
        shader.uniforms.bodyBaseEmissive={value:baseEmissive};
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 bodyGradientMatrix;\nvarying float bodyGradientY;')
          .replace('#include <begin_vertex>','#include <begin_vertex>\nbodyGradientY = (bodyGradientMatrix * vec4(transformed, 1.0)).y;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float bodyGradientY;\nuniform float bodyGradientBottom;\nuniform float bodyGradientHeight;\nuniform float bodyGradientStart;\nuniform vec3 bodyBaseColor;\nuniform vec3 bodyBaseEmissive;')
          .replace('vec4 diffuseColor = vec4( diffuse, opacity );','float bodyPosition = (bodyGradientY - bodyGradientBottom) / bodyGradientHeight;\nfloat bodyFade = 1.0 - clamp((bodyPosition - bodyGradientStart) / max(1.0 - bodyGradientStart, 0.0001), 0.0, 1.0);\nvec4 diffuseColor = vec4( mix(bodyBaseColor, diffuse, bodyFade), opacity );')
          .replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = mix(bodyBaseEmissive, emissive, bodyFade);');
      };
      if(secondaryColor!==null){
        const applyGradient=material.onBeforeCompile;
        material.onBeforeCompile=shader=>{
          applyGradient(shader);
          shader.fragmentShader=shader.fragmentShader.replace('uniform vec3 bodyBaseColor;','uniform vec3 bodyBaseColor;\nuniform vec3 bodySecondaryColor;')
            .replace('mix(bodyBaseColor, diffuse, bodyFade)','clamp(mix(bodyBaseColor, bodySecondaryColor, bodyFade) + (diffuse - bodyBaseColor) * bodyFade, 0.0, 1.0)');
        };
      }
      material.customProgramCacheKey=()=> secondaryColor===null?'soldier-body-gradient-v2':'soldier-body-two-colour-gradient-v2';
      material.needsUpdate=true;
    }
  }
}

export function bodyEffectPulse(now,start,duration){
  if(!Number.isFinite(start)||!Number.isFinite(duration)||duration<=0)return 0;
  const age=now-start;if(age<0||age>=duration)return 0;
  return (.5+.5*Math.cos(age*Math.PI*2))*Math.min(1,(duration-age)/.2);
}
export function prioritizedBodyEffect(now,{damageAt,damage,healthAt,health,invincibleActive,invincible,drinkActive,drink,clickActive,click,clickStrength=0}){
  const active=(start,config)=>Number.isFinite(start)&&Number.isFinite(config?.duration)&&now>=start&&now-start<config.duration;
  if(active(damageAt,damage))return {config:damage,amount:bodyEffectPulse(now,damageAt,damage.duration)*.32};
  if(active(healthAt,health))return {config:health,amount:bodyEffectPulse(now,healthAt,health.duration)*.35};
  if(invincibleActive)return {config:invincible,amount:.35};
  if(drinkActive)return {config:drink,amount:.35};
  if(clickActive)return {config:click,amount:clickStrength*.35};
  return null;
}
let labelTexture;

const healDuration=5;

export function displayedHealth(bar,now){
  const fill=bar.heal?.fill;
  if(!fill||bar.current!==fill.target)return bar.current;
  const t=THREE.MathUtils.smoothstep(now,fill.begin,fill.end);
  return THREE.MathUtils.lerp(fill.from,fill.target,t);
}

export function markHealed(unit,now,previousHp,{healFillDelay=.3,healFillTime=4.5}={}){
  const widget=unit.userData.healthWidget;
  if(!widget)return;
  const bar=widget.userData;
  const from=bar.heal?.fill?displayedHealth(bar,now):(previousHp??bar.current);
  bar.current=unit.userData.hp;
  bar.lagHealth=from;
  bar.hold=0;
  bar.heal??={base:bar.main.material.color.clone()};
  bar.heal.start=now;
  const begin=now+healFillDelay;
  bar.heal.fill={from,target:bar.current,begin,end:begin+healFillTime};
  widget.visible=true;
}

export function updateHealingGlow(unit,now,reducedMotion){
  const widget=unit.userData.healthWidget,bar=widget.userData;
  if(!bar.heal)return false;
  const {base,start}=bar.heal,age=now-start;
  const fillEnd=bar.heal.fill?bar.heal.fill.end-start:0;
  if(!unit.userData.alive||age>=Math.max(healDuration,fillEnd)){
    bar.main.material.color.copy(base);
    delete bar.heal;
    return false;
  }
  const blink=reducedMotion||age>=healDuration?0:.5+.5*Math.sin(age*Math.PI*2*1.25);
  bar.main.material.color.copy(base).lerp(white,blink*.72);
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
export function updateSoldierFeedback(actor,selected,now,camera,viewportHeight,size,effects={}){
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
  if(selected||joining||effects.permanentOutline){
    const {visual,shell,ink}=data.outline??=makeOutline(actor);
    shell.position.copy(visual.position);
    shell.quaternion.copy(visual.quaternion);
    shell.scale.copy(visual.scale).multiplyScalar(1.11);
    ink.opacity=effects.permanentOutline?.95:(joining ? .98 : .88+pulse*.1)*strength;
  }else if(data.outline)clearSoldierFeedback(actor);

  if(!effects.click&&!effects.damage&&!effects.health&&!effects.drink){
    const hit=data.hitPulse;
    for(const {material,baseColor,baseEmissive} of data.damageMaterials){
      if(baseColor)material.color.copy(baseColor).lerp(white,(joining ? .18 : .08+pulse*.1)*strength).lerp(hitTint,hit*.32);
      if(baseEmissive){
        material.emissive.copy(baseEmissive).lerp(glow,.65*strength).lerp(hitLight,hit);
        material.emissiveIntensity=.12+strength*(joining ? .83 : .33+pulse*.5)+hit*2;
      }
    }
    return;
  }
  // Blend active effects from their configured colors without accumulating tint.
  const defaults={click:{color:0xf8fff3,intensity:1,glow:1},damage:{color:0xff5533,intensity:1,glow:1},health:{color:0x76e6a2,intensity:1,glow:1},drink:{color:0x4ca9ff,intensity:1,glow:1}};
  const click=effects.click??defaults.click,damage=effects.damage??defaults.damage;
  const health=effects.health??defaults.health,drink=effects.drink??defaults.drink;
  if(selected&&!data.bodyWasSelected)data.bodyClickAt=now;
  data.bodyWasSelected=selected;
  const clickStrength=joining?strength:selected?bodyEffectPulse(now,data.bodyClickAt,click.duration):0;
  const invincible=effects.invincible??defaults.damage;
  const effect=effects.preview??prioritizedBodyEffect(now,{
    damageAt:data.bodyDamageAt,damage,healthAt:data.bodyHealAt,health,
    invincibleActive:effects.invincibleActive,invincible,
    drinkActive:effects.drinkPreview||effects.drinkActive,drink,
    clickActive:joining||selected,click,clickStrength
  });
  for(const {material,baseColor,baseEmissive} of data.damageMaterials){
    if(baseColor){
      material.color.copy(baseColor);
      if(effect?.amount>0)material.color.lerp(effectColor(effect.config.color),Math.min(1,effect.amount*effect.config.intensity));
    }
    if(baseEmissive){
      material.emissive.copy(baseEmissive);let emission=.12;
      if(effect?.amount>0){
        const amount=Math.min(1,effect.amount*effect.config.glow);
        material.emissive.lerp(effectColor(effect.config.color),amount);
        emission+=amount*2;
      }
      material.emissiveIntensity=emission;
    }
  }
}




