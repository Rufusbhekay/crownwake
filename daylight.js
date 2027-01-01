import * as THREE from "./vendor/three.module.js";

// Linear HDR radiance. Three.js prefilters the panorama once per renderer for
// roughness-dependent reflections. Keep the source for context restoration.
export function daylightPanorama(){
  const w=256,h=128,pixels=new Uint16Array(w*h*4);
  let k=0;
  for(let row=0;row<h;row++){
    const latitude=Math.PI*((row+.5)/h-.5);
    const y=Math.sin(latitude),r=Math.cos(latitude);
    const sky=.5+.5*Math.tanh(10*y);
    const horizon=.29*Math.exp(-14*y*y);
    for(let col=0;col<w;col++){
      const angle=2*Math.PI*((col+.5)/w-.5);
      const x=r*Math.cos(angle),z=r*Math.sin(angle);
      // Broad warm sun and a cooler strip of open sky on the opposite side.
      const key=Math.pow(Math.max(0,.8*x+.6*y),64)*6;
      const fill=Math.pow(Math.max(0,.96*z+.28*y),14)*1.1;
      pixels[k++]=THREE.DataUtils.toHalfFloat(.18+.19*sky+horizon+key+.60*fill);
      pixels[k++]=THREE.DataUtils.toHalfFloat(.15+.32*sky+horizon+.92*key+.82*fill);
      pixels[k++]=THREE.DataUtils.toHalfFloat(.13+.49*sky+horizon+.78*key+fill);
      pixels[k++]=THREE.DataUtils.toHalfFloat(1);
    }
  }
  const map=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  map.name="Crownwake daylight";
  map.mapping=THREE.EquirectangularReflectionMapping;
  map.colorSpace=THREE.LinearSRGBColorSpace;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.wrapS=THREE.RepeatWrapping;
  map.needsUpdate=true;
  return map;
}

export function daylightController(scene){
  let panorama;
  return ({hdriEnabled,hdriIntensity,hdriRotation})=>{
    scene.environment=hdriEnabled?(panorama??=daylightPanorama()):null;
    scene.environmentIntensity=hdriEnabled?hdriIntensity:0;
    scene.environmentRotation.y=THREE.MathUtils.degToRad(hdriRotation);
  };
}
