import * as THREE from "./vendor/three.module.js";

// Keep the amber sides readable even when the face is completely flat.
const gold=new Map([
  ["Polished sun",new THREE.Color(0xffd334)],
  ["Honey gold",new THREE.Color(0xffc429)],
  ["Amber edge",new THREE.Color(0xef910e)]
]);

export function coinShading(settings){
  const strength={get value(){return THREE.MathUtils.clamp((settings.coinShading??100)/100,0,1)}};
  const prepared=new WeakSet();
  return function prepare(scene){
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
        const flat=gold.get(material.name);
        if(!flat||prepared.has(material))continue;
        prepared.add(material);
        material.onBeforeCompile=shader=>{
          shader.uniforms.coinShadeAmount=strength;
          shader.uniforms.coinBaseGold={value:flat};
          shader.fragmentShader="uniform float coinShadeAmount;\nuniform vec3 coinBaseGold;\n"+
            shader.fragmentShader.replace("#include <opaque_fragment>",
              "outgoingLight = mix(coinBaseGold, outgoingLight, coinShadeAmount);\n#include <opaque_fragment>");
        };
        material.customProgramCacheKey=()=>"horde-coin-shading-v1";
        material.needsUpdate=true;
      }
    });
  };
}
