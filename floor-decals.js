import * as THREE from "./vendor/three.module.js";

export const DECAL="builtin:floor-decal";
export function validDecal(d){
  return !!d && ["number","danger","skull"].includes(d.kind) &&
    typeof d.text==="string" && /^[0-9]{1,32}$/.test(d.text) &&
    typeof d.color==="string" && /^#[0-9a-f]{6}$/i.test(d.color) &&
    Number.isFinite(d.size)&&d.size>=.25&&d.size<=12;
}
export function snapDecal(point,step){
  for(const axis of ["x","z"])point[axis]=(Math.floor(point[axis]/step)+.5)*step;
  return point;
}
export function decalMesh(){
  const canvas=document.createElement("canvas");
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false,opacity:.91});
  return new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat);
}
export function paintDecal(mesh,d){
  const {map}=mesh.material,canvas=map.image;
  const number=d.kind==="number";
  const ratio=number?Math.max(.7,d.text.length*.62+.1):1;
  mesh.scale.set(d.size*ratio,1,d.size);
  mesh.material.color.set(d.color);
  const stamp=d.kind+":"+d.text;
  if(mesh.userData.stamp===stamp)return;
  mesh.userData.stamp=stamp;
  canvas.height=Math.min(256,Math.floor(2048/ratio));
  canvas.width=Math.round(canvas.height*ratio);
  const c=canvas.getContext("2d");
  c.scale(canvas.width/ratio/100,canvas.height/100);
  c.fillStyle=c.strokeStyle="#fff";
  c.lineJoin=c.lineCap="round";
  if(number){
    c.font="900 114px Arial, sans-serif";
    c.textAlign="center";c.textBaseline="alphabetic";
    c.fillText(d.text,ratio*50,91,ratio*100-6);
  }else if(d.kind==="danger"){
    c.lineWidth=8;
    c.stroke(new Path2D("M50 8 L94 88 H6 Z"));
    c.fill(new Path2D("M43 36 H57 L54 62 H46 Z"));
    c.beginPath();c.arc(50,73,5,0,Math.PI*2);c.fill();
  }else{
    c.fill(new Path2D("M12 45 C12 -7 88 -7 88 45 Q88 66 71 69 L70 91 H60 V79 H55 V91 H45 V79 H40 V91 H30 L29 69 Q12 66 12 45 Z"));
    c.globalCompositeOperation="destination-out";
    c.fill(new Path2D("M24 40 L44 47 Q44 62 28 56 Q21 53 24 40 M76 40 L56 47 Q56 62 72 56 Q79 53 76 40 M50 57 L43 70 H57 Z"));
  }
  map.needsUpdate=true;
}
