import * as THREE from "./vendor/three.module.js";

// Local endpoints of the copper cord in Horde_Bomb_V5.
const base=new THREE.Vector3(.586,.87,-.712);
const tip=new THREE.Vector3(.2,2.17,-.712);
function prepare(visual){
  const cord=visual.getObjectByName("GEO-Fuse");
  if(!cord)return null;
  const shell=[];
  visual.getObjectByName("GEO-Shell")?.traverse(node=>{
    const mat=node.material;
    if(!mat||mat.side===THREE.BackSide)return;
    const warning={value:0};
    mat.onBeforeCompile=shader=>{
      shader.uniforms.fuseWarning=warning;
      shader.fragmentShader="uniform float fuseWarning;\n"+shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "outgoingLight=mix(outgoingLight,vec3(1.,.015,.005),fuseWarning);\n#include <opaque_fragment>");
    };
    mat.needsUpdate=true;
    shell.push(warning);
  });
  // One draw for the hot centre, halo and up to eight reusable embers.
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.BufferAttribute(new Float32Array(27),3));
  geometry.setAttribute("radius",new THREE.BufferAttribute(new Float32Array(9),1));
  const material=new THREE.ShaderMaterial({
    uniforms:{tint:{value:new THREE.Color()},power:{value:1}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float radius;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=radius;
      }`,
    fragmentShader:`uniform vec3 tint;
      uniform float power;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float core=1.-smoothstep(.08,.32,r);
        gl_FragColor=vec4(mix(tint,vec3(1.,.92,.55),core),power*(1.-smoothstep(0.,1.,r)));
      }`
  });
  const sparks=new THREE.Points(geometry,material);
  sparks.frustumCulled=false;
  sparks.raycast=()=>{};
  cord.parent.add(sparks);
  return {cord,shell,sparks};
}

export function updateFuse(data,cfg,reduced){
  if(data.fuseLeft==null&&!data.fuseVisual)return;
  const fx=data.fuseVisual??=prepare(data.visual);
  if(!fx)return;
  const {cord,shell,sparks}=fx;
  if(data.fuseLeft==null){
    cord.position.set(0,0,0);cord.scale.setScalar(1);
    for(const warning of shell)warning.value=0;
    sparks.visible=false;
    return;
  }
  const fraction=Math.min(1,Math.max(0,data.fuseLeft/data.fuseDuration));
  const age=data.fuseDuration-data.fuseLeft;
  const urgent=data.fuseLeft<=1;
  cord.scale.setScalar(fraction);
  cord.position.copy(base).multiplyScalar(1-fraction);
  sparks.position.copy(base).lerp(tip,fraction);
  const pulse=reduced?.5:.5+.5*Math.cos(4*Math.PI*data.fuseLeft);
  for(const warning of shell)warning.value=urgent&&cfg.bombWarningFlash ? .08+.6*pulse : 0;
  sparks.visible=cfg.bombSparkIntensity>0;
  const count=reduced?0:Math.round(cfg.bombSparkCount);
  const {position,radius}=sparks.geometry.attributes;
  const size=cfg.bombSparkSize*Math.min(2,globalThis.devicePixelRatio||1);
  radius.setX(0,size*(urgent?36:26)*(reduced?1:1+.09*Math.sin(age*49)));
  for(let i=1;i<=count;i++){
    const t=(age*(3+i*.13)+i*.618)%1,a=i*2.4;
    position.setXYZ(i,Math.cos(a)*t*.57,t*(1.25-t),Math.sin(a)*t*.57);
    radius.setX(i,size*10*(1-t));
  }
  position.needsUpdate=radius.needsUpdate=true;
  sparks.geometry.setDrawRange(0,count+1);
  sparks.material.uniforms.tint.value.setHex(cfg.bombSparkColor);
  sparks.material.uniforms.power.value=cfg.bombSparkIntensity*(urgent?1.45:1);
}
