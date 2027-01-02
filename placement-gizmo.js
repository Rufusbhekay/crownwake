import {DECAL} from "./floor-decals.js?v=26ad2d77d974";
import * as THREE from "./vendor/three.module.js";
import { grateCells, snapGrateCount, isGrate, axes, scaleAxes, clearGrateLayoutReference } from "./blueprint-transforms.js?v=3513f7e63c02";

const basis=axes.map((_,i)=>new THREE.Vector3().setComponent(i,1));
const tau=2*Math.PI;
const project=(v,q)=>{
  const {x,y}=v.clone().applyQuaternion(q);
  return new THREE.Vector2(x,-y);
};
const pointOnRing=(ring,t)=>ring.u.clone().multiplyScalar(Math.cos(t)).addScaledVector(ring.v,Math.sin(t));

// Rings use world axes. Scale follows the selected model's local axes.
export function axisLayout(cameraRotation,modelRotation,radius,rotate){
  const view=cameraRotation.clone().invert();
  if(rotate){
    const projected=basis.map(v=>project(v,view).multiplyScalar(radius));
    return axes.map((name,i)=>{
      const ring={name,u:projected[(i+1)%3],v:projected[(i+2)%3]};
      ring.points=Array.from({length:97},(_,j)=>pointOnRing(ring,tau*j/96));
      // Put each label on the outward arc, away from the two ring crossings.
      const outward=projected[i].clone().normalize();
      ring.handle=ring.points.reduce((best,p)=>p.dot(outward)>best.dot(outward)?p:best);
      return ring;
    });
  }
  const q=view.multiply(modelRotation);
  const directions=basis.map(v=>project(v,q));
  // Resolve the most face-on (shortest) projection last. Flip a handle to the
  // opposite end of its axis if two ends would land on top of one another.
  const used=[],result=[];
  for(const i of [0,1,2].sort((a,b)=>directions[b].lengthSq()-directions[a].lengthSq())){
    const d=directions[i],dir=d.clone().normalize();
    const crowd=v=>used.some(prev=>prev.dot(v)>.80);
    if(crowd(dir))dir.negate();
    if(d.lengthSq()<.0025||crowd(dir)){
      // An axis pointing at the camera has no usable screen direction.
      const options=Array.from({length:24},(_,j)=>new THREE.Vector2(Math.cos(j*tau/24),Math.sin(j*tau/24)));
      const gap=v=>Math.min(...used.map(prev=>1-prev.dot(v)));
      dir.copy(options.reduce((a,b)=>gap(b)>gap(a)?b:a));
    }
    used.push(dir);
    const handle=dir.clone().multiplyScalar(radius);
    result[i]={name:axes[i],dir,handle,points:[handle.clone().multiplyScalar(.26),handle]};
  }
  return result;
}

function distanceToPath(p,points){
  let best=Infinity;
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],x=b.x-a.x,y=b.y-a.y;
    const t=THREE.MathUtils.clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
    best=Math.min(best,(p.x-a.x-t*x)**2+(p.y-a.y-t*y)**2);
  }
  return Math.sqrt(best);
}

export function pickAxis(layout,p,touch){
  if(p.length()<19)return null;
  const closest=(distance,limit)=>{
    let found=null;
    for(const axis of layout){
      if(axis.disabled)continue;
      const d=distance(axis);
      if(d<limit){found=axis;limit=d}
    }
    return found;
  };
  return closest(axis=>axis.handle.distanceTo(p),touch?24:18)||
    closest(axis=>distanceToPath(p,axis.points),touch?14:8);
}

export function ringAngle({u,v},p){
  // Invert the projected pair of basis vectors, preserving the rotation sign.
  return Math.atan2(u.cross(p),p.cross(v));
}

export function rotateFromStart(start,index,angle){
  return new THREE.Quaternion().setFromAxisAngle(basis[index],angle).multiply(start).normalize().toArray();
}

export function scaleFromStart(start,index,distance,radius,locked=false){
  return scaleAxes(start,index,start[index]+distance/radius,1/6,2,locked);
}

// The SVG is a visual layer. The canvas owns pointer capture for the entire
// gesture, including when the pointer leaves a ring or crosses another axis.
export function createPlacementGizmo(root,canvas,camera,apply,save,isLocked=()=>false,captureStretch=()=>null){
  const svg=root.querySelector(".axis-guides"),bar=root.querySelector(".placement-tools");
  const readout=root.querySelector("output"),remove=root.querySelector("#remove-placement");
  const buttons=[...bar.querySelectorAll("[data-tool]")];
  const center=new THREE.Vector2(),world=new THREE.Vector3();
  const frame=root.parentElement;
  let model=null,rotate=true,layout=[],drag=null,signature="",radius=0,active=null;
  const ns="http://www.w3.org/2000/svg";
  function node(tag,attrs){
    const el=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    svg.append(el);
    return el;
  }
  const paths=axes.map(name=>["border","line"].map(layer=>node("path",{"data-axis":name,class:layer})));
  const labels=axes.map(name=>{
    const g=node("g",{"data-axis":name}),text=node("text",{y:4});
    text.textContent=name;
    g.append(node("rect",{x:-12,y:-12,width:24,height:24}),text);
    return g;
  });
  function highlight(axis){
    if(active===axis)return;
    active=axis;
    svg.classList.toggle("aiming",!!axis);
    for(const el of svg.children)el.classList.toggle("active",el.dataset.axis===axis?.name);
    canvas.classList.toggle("axis-hover",!!axis);
  }
  function draw(){
    layout=axisLayout(camera.quaternion,model.userData.visual.quaternion,radius,rotate);
    for(const [i,axis] of layout.entries()){
      axis.disabled=rotate&&(model.userData.placedModelKey===DECAL||isGrate(model.userData.placedModelKey))&&axis.name!=="Y";
      for(const el of [...paths[i],labels[i]])el.style.display=axis.disabled?"none":"";
      const path="M"+axis.points.map(p=>p.x.toFixed(2)+","+p.y.toFixed(2)).join("L");
      for(const line of paths[i])line.setAttribute("d",path);
      labels[i].setAttribute("transform","translate("+axis.handle.x+" "+axis.handle.y+")");
      labels[i].firstElementChild.setAttribute("rx",rotate?12:4);
    }
    highlight(null);
  }
  function update(){
    if(!model||drag)return;
    const data=model.userData;
    camera.updateMatrixWorld(true);
    world.copy(model.position);
    if(!isGrate(data.placedModelKey))world.y+=data.visualSize.y*data.bounceGroup.scale.y/2;
    const depth=-world.clone().applyMatrix4(camera.matrixWorldInverse).z;
    world.project(camera);
    root.hidden=depth<=0||Math.abs(world.z)>1||Math.abs(world.x)>1||Math.abs(world.y)>1;
    if(root.hidden)return;
    const {width,height}=frame.getBoundingClientRect();
    center.set((1+world.x)*width/2,(1-world.y)*height/2);
    const pixels=height*camera.projectionMatrix.elements[5]/(2*depth);
    radius=Math.round(THREE.MathUtils.clamp(data.visualSize.length()*pixels*.55+16,80,Math.max(80,Math.min(165,height*.26))));
    const next=[radius,rotate,...camera.quaternion.toArray(),...data.visual.quaternion.toArray()].join(",");
    if(signature!==next){signature=next;draw()}
    root.style.left=center.x+"px";root.style.top=center.y+"px";
    const above=center.y-radius-62;
    const y=above>=6?above:Math.min(height-48,center.y+radius+22);
    bar.style.top=(y-center.y)+"px";
    const margin=bar.offsetWidth/2+6;
    bar.style.left=(THREE.MathUtils.clamp(center.x,margin,width-margin)-center.x)+"px";
  }
  for(const button of buttons)button.onclick=()=>{
    if(drag)return;
    rotate=button.dataset.tool==="rotate";
    for(const item of buttons)item.setAttribute("aria-pressed",String(item===button));
    update();
  };
  const pointer=e=>{
    const {left,top}=frame.getBoundingClientRect();
    return new THREE.Vector2(e.clientX-left-center.x,e.clientY-top-center.y);
  };
  function begin(e){
    if(!model||root.hidden)return false;
    if(drag)return true;
    const p=pointer(e),axis=pickAxis(layout,p,e.pointerType==="touch");
    if(!axis)return false;
    const original=model.userData.adjustment;
    drag={id:e.pointerId,axis,index:layout.indexOf(axis),p,original,
      locked:!rotate&&!model.userData.updateGrate&&isLocked(model),angle:0,last:rotate?ringAngle(axis,p):0,
      rotation:new THREE.Quaternion().fromArray(original?.rotation??[0,0,0,1]),
      scale:original?.scale??[1,1,1]};
    if(!rotate&&model.userData.updateGrate&&drag.index!==1){
      const {visual,gratePitch,grateBoxUnits,grateExtension}=model.userData;
      const units=grateBoxUnits??8;
      const step=basis[drag.index].clone().applyQuaternion(visual.quaternion)
        .multiplyScalar(gratePitch*units);
      const delta=model.position.clone().add(step).project(camera).sub(model.position.clone().project(camera));
      const {width,height}=frame.getBoundingClientRect();
      const pixels=new THREE.Vector2(delta.x*width/2,-delta.y*height/2).dot(axis.dir);
      if(pixels<0)step.negate();
      const start=model.userData.dropCells??original?.cells??[grateCells.initial,grateCells.initial];
      const cells=start.map((n,i)=>snapGrateCount(model.userData.dropCells?n:n*visual.scale.getComponent(i*2),units));
      const half=(3.6+(grateExtension?.[drag.index/2]??0))*visual.scale.getComponent(drag.index);
      drag.stretch={step,origin:model.position.clone(),pixels:Math.max(3,Math.abs(pixels)),units,cells,half};
      drag.lastCount=cells[drag.index/2];
      drag.rejoin=captureStretch(model);
    }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    highlight(axis);remove.hidden=true;
    return true;
  }
  function move(e){
    if(!model||root.hidden)return false;
    const p=pointer(e);
    if(!drag){
      if(e.pointerType!=="touch")highlight(pickAxis(layout,p,false));
      return false;
    }
    if(e.pointerId!==drag.id)return true;
    const {axis,index,original}=drag;
    let value;
    if(rotate){
      if(p.length()<8)return true;
      const angle=ringAngle(axis,p),step=angle-drag.last;
      drag.angle+=Math.atan2(Math.sin(step),Math.cos(step));
      drag.last=angle;
      model.userData.adjustment={...original,rotation:rotateFromStart(drag.rotation,index,drag.angle)};
      value=Math.round(THREE.MathUtils.radToDeg(drag.angle))+"°";
    }else{
      const distance=p.sub(drag.p).dot(axis.dir);
      if(drag.stretch){
        const {step,origin,pixels,cells,units,half}=drag.stretch;
        const dim=index/2,next=cells.slice();
        next[dim]=snapGrateCount(cells[dim]+Math.round(distance/pixels)*units,units);
        if(next[dim]===drag.lastCount)return true;
        drag.lastCount=next[dim];
        model.userData.adjustment={...original,cells:next,boxSnap:true,scale:[1,original?.scale?.[1]??1,1]};
        clearGrateLayoutReference(model.userData.adjustment);
        if(model.userData.dropCells){
          // Bake old horizontal scales into the cell counts only once.
          model.userData.adjustment.cellReferenceSize=model.userData.cellReferenceSize;

        }
        // Rebuild, then move only by the actual half-extent change so the
        // opposite edge stays anchored, even when snapping a legacy panel.
        apply(model);
        const current=(3.6+(model.userData.grateExtension?.[dim]??0))*model.userData.visual.scale.getComponent(index);
        model.position.copy(origin).addScaledVector(step.clone().normalize(),current-half);
        value=next.map(n=>n/units).join(" × ")+" boxes";
      }else{
        const scale=scaleFromStart(drag.scale,index,distance,radius,drag.locked);
        model.userData.adjustment={...original,scale};
        value=scale[index].toFixed(2)+"×";
      }
    }
    apply(model);
    readout.hidden=false;readout.textContent=(drag.locked?"XYZ":axis.name)+"  "+value;
    drag.changed=true;
    return true;
  }
  function finish(cancel=false){
    if(!drag)return;
    const {id,original,changed,rejoin}=drag;
    if(cancel&&drag.stretch)model.position.copy(drag.stretch.origin);
    drag=null;
    if(cancel){model.userData.adjustment=original;apply(model)}
    else if(changed){rejoin?.();save()}
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    readout.hidden=true;remove.hidden=false;
    highlight(null);
    update();
  }
  canvas.addEventListener("pointerleave",()=>{if(!drag)highlight(null)});
  canvas.addEventListener("lostpointercapture",e=>{if(drag?.id===e.pointerId)finish(true)});
  return {
    update,begin,move,
    get dragging(){return !!drag},
    end(e){if(drag?.id!==e.pointerId)return false;finish(e.type==="pointercancel");return true},
    cancel(){finish(true)},
    select(item){
      finish(true);highlight(null);signature=null;model=item;root.hidden=true;
        const square=!!item?.userData.updateGrate;
      const scaleButton=buttons.find(button=>button.dataset.tool==="scale");
      scaleButton.textContent=square?"Stretch":"Scale";
      if(square)scaleButton.click();
      if(model)update();
    }
  };
}
