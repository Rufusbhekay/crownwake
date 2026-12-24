import * as THREE from "./vendor/three.module.js";
import {HEALTH_KEY,SHIELD_KEY,INVINCIBLE_KEY,ENERGY_KEY,SQUARE_KEY,TALL_KEY,CRATE_KEY} from "./pickup-blueprints.js?v=f405a2a2e313";
import {BOMB_KEY} from "./bomb-blueprint.js?v=a7a7daaaa06f";

const keys={box:SQUARE_KEY,tall:TALL_KEY,crate:CRATE_KEY,bomb:BOMB_KEY,health:HEALTH_KEY,shield:SHIELD_KEY,speed:ENERGY_KEY,invincible:INVINCIBLE_KEY};
const colors={box:0xe69f44,tall:0xd69944,crate:0xb98259,bomb:0x232832,health:0x52ff37,shield:0x9874ff,speed:0x49bfff,invincible:0xff2333};

export function fieldView(scene,game,{builtinModels,gltfLoader,applyLiquidSettings}){
  const templates=new Map(),objects=new Map(),positions=new WeakMap();
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  const cube=new THREE.BoxGeometry();
  function instances(geometry,count,tint){
    const m=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color:tint}),count);
    m.frustumCulled=false;m.count=0;scene.add(m);
    return m;
  }
  const bars=instances(cube,1800,0xffffff),chips=instances(cube,1000,0xffffff);
  const coins=instances(new THREE.CylinderGeometry(.29,.29,.1,12),2048,0xffc238);
  async function load(kind,key){
    const model=(await gltfLoader.loadAsync(builtinModels.get(key).url)).scene;
    const side=kind==="invincible"?"invincible":kind;
    if(["health","shield","invincible"].includes(kind)){
      model.traverse(m=>{
        if(!m.isMesh)return;
        for(const mat of [].concat(m.material)){
          if(mat.name!==(kind==="shield"?"Shield_Liquid":"Health_Liquid"))continue;
          Object.assign(mat.userData,{liquidSide:side,originalEmissionMap:mat.emissiveMap,originalBaseColor:mat.color.clone()});
        }
      });
      applyLiquidSettings(model);
    }
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
    const center=bounds.getCenter(new THREE.Vector3());
    const box=["box","tall","crate"].includes(kind);
    model.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    model.traverse(m=>{if(m.isMesh)m.castShadow=true});
    const root=new THREE.Group();
    root.add(model);root.scale.setScalar(box?1.6/Math.max(size.x,size.z):1.5/Math.max(size.y,size.x,size.z));
    root.userData.height=size.y*root.scale.y;
    templates.set(kind,root);
  }
  for(const [kind,key] of Object.entries(keys)){
    templates.set(kind,new THREE.Mesh(cube,new THREE.MeshBasicMaterial({color:colors[kind]})));
    load(kind,key).catch(e=>console.warn("Arena model unavailable",kind,e));
  }
  function bar(x,y,z,value,width,tint){
    for(const bg of [true,false]){
      const w=bg?width:width*value;
      matrix.makeScale(w,bg?.12:.08,.04);
      matrix.setPosition(x+(w-width)/2,y,z+(bg?0:.05));
      bars.setColorAt(bars.count,color.setHex(bg?0x142933:tint));
      bars.setMatrixAt(bars.count++,matrix);
    }
  }
  function draw(now){
    bars.count=chips.count=coins.count=0;
    const t=game.tick;
    for(const [item,obj] of objects)if(!item.alive||templates.get(item.kind)!==obj.source){
      scene.remove(obj);objects.delete(item);
    }
    for(const b of game.items){
      if(!b.alive)continue;
      let obj=objects.get(b);
      if(!obj){
        const source=templates.get(b.kind);
        obj=source.clone();obj.source=source;objects.set(b,obj);scene.add(obj);
      }
      obj.position.set(b.x/10,obj.isMesh?.5:0,b.z/10);
      if(!b.box){
        obj.rotation.y=now*.001+b.id;
        obj.position.y+=.16+.1*Math.sin(now*.003+b.id);
      }else if(b.hp<200){
        obj.position.y+=t-b.hit<2?.13:0;
        bar(obj.position.x,(obj.userData.height||1.6)+.3,obj.position.z,b.hp/200,2,0xffb13b);
      }
    }
    for(const c of game.coins){
      if(coins.count>=coins.instanceMatrix.count)break;
      const f=Math.min(1,(t-c.t)/6);
      matrix.makeRotationY(now*.006).multiply(tilt);
      matrix.setPosition((c.fromX+(c.x-c.fromX)*f)/10,.32+Math.abs(Math.sin(f*6.28))*(1-f),(c.fromZ+(c.z-c.fromZ)*f)/10);
      coins.setMatrixAt(coins.count++,matrix);
    }
    for(const b of game.bursts){
      const f=(t-b.t+1)/8,bomb=b.kind==="bomb";
      for(let j=0;j<(bomb?32:8)&&chips.count<1000;j++){
        const r=f*(bomb?3.8:1.4)*(.5+j%5*.12),size=(1-f)*(bomb?.76:.28);
        matrix.makeScale(size,size,size);
        matrix.setPosition(b.x/10+r*Math.sin(j*2.4),.2+Math.sin(Math.PI*f)*(1+j%3),b.z/10+r*Math.cos(j*2.4));
        chips.setColorAt(chips.count,color.setHex(bomb?(j%3===0?0x494546:0xff7426):b.kind==="box"?0xfcb244:0xa7e6da));
        chips.setMatrixAt(chips.count++,matrix);
      }
    }
  }
  const tilt=new THREE.Matrix4().makeRotationX(Math.PI/2);
  function soldiers(u,group,ease){
    group.count=u.members.length;
    u.members.forEach((s,j)=>{
      let p=positions.get(s);
      if(!p){p={x:s.x,z:s.z};positions.set(s,p)}
      p.x+=(s.x-p.x)*ease;p.z+=(s.z-p.z)*ease;
      const t=game.tick,f=t-s.strike<2?.045:0;
      const x=p.x/10+(s.dx||0)*f,z=p.z/10+(s.dz||0)*f;
      matrix.makeTranslation(x,.54,z);group.setMatrixAt(j,matrix);
      const tint=t-s.hurt<2?0xff5945:t-s.flash<10?colors[s.effect]:t<u.invincibleUntil?colors.invincible:
        t<u.energyUntil?colors.speed:null;
      color.copy(group.userData.base);
      if(tint)color.lerp(effect.setHex(tint),.8);
      else if(s.job)color.lerp(effect.setHex(0xffffff),.4);
      group.setColorAt(j,color);
      if(s.hp<s.maxHp||s.shield)bar(x,1.31,z,s.hp/s.maxHp,.87,0x56edcc);
      if(s.shield)bar(x,1.15,z,s.shield/s.maxHp,.87,0xab83ff);
    });
    group.instanceColor.needsUpdate=group.instanceMatrix.needsUpdate=true;
  }
  const effect=new THREE.Color();
  function flush(){
    for(const m of [bars,coins,chips]){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
  return {draw,soldiers,flush};
}
