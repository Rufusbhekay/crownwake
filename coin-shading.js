import * as THREE from "./vendor/three.module.js";

// Both V3 face islands share the same gold atlas in the drop and carton GLBs.
// Their centres are half a texture apart. The bevel starts at radius ~0.16.
const faces=new Set(["Polished sun","Honey gold"]);
const faceShader=`
#include <map_fragment>
#ifdef USE_MAP
  vec2 coinCenter = vec2(vMapUv.x < 0.5 ? 0.25 : 0.75, 0.73);
  vec2 coinOffset = vMapUv - coinCenter;
  float faceMask = 1.0 - smoothstep(0.124, 0.162, length(coinOffset));
  // Sample the opposite half of this face, preserving its baked radial detail.
  // A dark texel can approach the lighter one, never the other way around.
  vec3 oppositeGold = texture2D(map, coinCenter - coinOffset).rgb * diffuse;
  vec3 lift = max(oppositeGold - diffuseColor.rgb, vec3(0.0));
  float darkHalf = smoothstep(0.0, 0.045, oppositeGold.g - diffuseColor.g);
  diffuseColor.rgb += lift * darkHalf * faceMask * (1.0 - coinShadeAmount);
#endif
`;

export function coinShading(settings){
  const strength={get value(){return THREE.MathUtils.clamp((settings.coinShading??100)/100,0,1)}};
  const prepared=new WeakSet();
  return function prepare(scene){
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
        if(!faces.has(material.name)||!material.map||prepared.has(material))continue;
        prepared.add(material);
        material.onBeforeCompile=shader=>{
          shader.uniforms.coinShadeAmount=strength;
          shader.fragmentShader="uniform float coinShadeAmount;\n"+
            shader.fragmentShader.replace("#include <map_fragment>",faceShader);
        };
        material.customProgramCacheKey=()=>"horde-coin-face-depth-v2";
        material.needsUpdate=true;
      }
    });
  };
}
