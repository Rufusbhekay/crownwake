import * as THREE from "./vendor/three.module.js";

// A lightweight decorative game mesh, matching the approved narrow grey
// blade and striped ochre grip. Shared geometries, per-instance materials.
const geom=new THREE.BufferGeometry();
const vertices=[0,.445,0, -.101,.06,0,-.101,-.055,0,-.048,-.126,0,.048,-.126,0,.101,-.055,0,.101,.06,0,0,.025,.04,0,-.126,.023,0,.025,-.04,0,-.126,-.023];
geom.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
geom.setIndex([0,1,7,1,2,7,2,3,8,2,8,7,3,4,8,4,5,8,5,6,7,5,7,8,6,0,7,0,9,1,1,9,2,2,9,10,2,10,3,3,10,4,4,10,5,5,10,9,5,9,6,6,9,0,3,8,10,4,10,8]);
geom.computeVertexNormals();
const box=new THREE.BoxGeometry(1,1,1);
function mat(color){return new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.75,metalness:.05})}
const baseMats=[mat(0xcbd0d5),mat(0xa95b1b),mat(0xd08428),mat(0xe79b27),mat(0x764317)];
export function makeDagger(){
  const g=new THREE.Group();g.userData.weapon="dagger";g.userData.headBaseY=-.105;
  const mats=baseMats.map(m=>m.clone());
  const blade=new THREE.Mesh(geom,mats[0]);blade.name="Dagger_Blade";g.add(blade);
  const grip=new THREE.Group();grip.name="Dagger_Grip";grip.position.y=-.126;g.add(grip);
  const block=(name,y,w,h,d,m)=>{const o=new THREE.Mesh(box,mats[m]);o.name=name;o.scale.set(w,h,d);o.position.y=y;grip.add(o);return o};
  block("Dagger_Collar",-.013,.13,.026,.085,4);
  block("Dagger_Guard",-.044,.19,.041,.11,3);
  for(let i=0;i<7;i++)block("Dagger_Band_"+i,-.075-i*.032,.126,.033,.085,i%2?2:1);
  block("Dagger_Pommel",-.294,.19,.036,.11,3);
  block("Dagger_End",-.320,.126,.026,.085,4);
  return g;
}
// Both the authored GLB and the fallback share these part names. Recolour
// every alternating band, not just the first mesh/reference material.
export function styleDaggerGripColours(mesh,b){
  const grip=mesh.getObjectByName("Dagger_Grip");
  for(let i=0;i<7;i++){
    const band=grip?.getObjectByName("Dagger_Band_"+i);
    if(band)band.material.color.setHex(i%2?(b.ribbonTint??0xd08428):b.shaftTint);
  }
}
export function styleDagger(mesh,b){
  const blade=mesh.getObjectByName("Dagger_Blade"),grip=mesh.getObjectByName("Dagger_Grip");
  blade.scale.set(b.arrowHeadWidth,b.arrowHeadLength,b.arrowHeadThickness).multiplyScalar(b.arrowHeadSize);
  blade.material.color.setHex(b.headTint);blade.material.metalness=b.arrowHeadMetalness;blade.material.roughness=b.arrowHeadRoughness;
  blade.material.emissive.copy(blade.material.color);blade.material.emissiveIntensity=b.arrowHeadEmission;
  grip.position.y=-.126*blade.scale.y;grip.scale.set(b.arrowShaftThickness,b.arrowShaftLength,b.arrowShaftThickness);
  mesh.userData.headBaseY=grip.position.y;
  if(!blade.geometry.boundingBox)blade.geometry.computeBoundingBox();
  mesh.userData.headTipY=blade.position.y+blade.geometry.boundingBox.max.y*blade.scale.y;
  grip.getObjectByName("Dagger_Guard").material.color.setHex(b.frontBandTint);
  // Pommel and guard have independent mesh material references.
  const pommel=grip.getObjectByName("Dagger_Pommel");
  if(pommel.material===grip.getObjectByName("Dagger_Guard").material)pommel.material=pommel.material.clone();
  pommel.material.color.setHex(b.rearBandTint);
  styleDaggerGripColours(mesh,b);
  for(const [name,key] of [["Dagger_Guard","arrowFrontBand"],["Dagger_Pommel","arrowRearBand"]]){
    const part=grip.getObjectByName(name);
    part.scale.set(.19*b[key+"Thickness"],(name==="Dagger_Guard"?.041:.036)*b[key+"Width"],.11*b[key+"Thickness"]);part.material.metalness=b[key+"Metalness"];
  }
  mesh.scale.set(b.arrowScale,b.arrowScale*b.arrowLength,b.arrowScale);
}
