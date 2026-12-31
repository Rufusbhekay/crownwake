import * as THREE from "./vendor/three.module.js";

// A single fan per side, instanced across all living soldiers. Local +Z is forward.
export function createVisionCones(scene,side){
  const geo=new THREE.InstancedBufferGeometry();
  const vertices=[0,0,0],indices=[];
  const steps=32;
  for(let i=0;i<=steps;i++){
    vertices.push(i/steps*2-1,1,0);
    if(i)indices.push(0,i,i+1);
  }
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  const uniforms={tint:{value:new THREE.Color()},reach:{value:1},halfAngle:{value:1},
    thickness:{value:0},fadePower:{value:1},opacity:{value:0}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 pose;
      uniform float reach,halfAngle;
      varying vec2 local;
      void main(){
        float a=position.x*halfAngle;
        local=vec2(sin(a),cos(a))*reach*position.y;
        vec2 p=pose.xy+local.x*vec2(pose.w,-pose.z)+local.y*pose.zw;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.035,p.y,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float reach,halfAngle,thickness,fadePower,opacity;
      varying vec2 local;
      void main(){
        float r=length(local);
        float sideDist=local.y*sin(halfAngle)-abs(local.x)*cos(halfAngle);
        float d=min(reach-r,sideDist);
        float aa=max(fwidth(d),.0001);
        float edge=thickness>0.?1.-smoothstep(thickness-aa*.5,thickness+aa*.5,d):0.;
        float fade=pow(clamp(r/reach,0.,1.),fadePower);
        gl_FragColor=vec4(tint,min(1.,opacity*(1.+1.8*edge))*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,material);
  mesh.name=side.toUpperCase()+" vision cones";
  mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};
  scene.add(mesh);
  const prefix=side+"Vision";
  let pose;
  const visualOrigin=new THREE.Vector3();
  return (units,b)=>{
    mesh.visible=false;
    if(!b[prefix+"Enabled"]||!b[prefix+"Opacity"]||!units.length)return;
    if(!pose||pose.count<units.length){
      if(pose)geo.dispose();
      pose=new THREE.InstancedBufferAttribute(new Float32Array(4*Math.max(64,units.length*2)),4);
      pose.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("pose",pose);
    }
    // Translate the entire cone along the facing vector without shortening it.
    const length=b[prefix+"Length"],gap=length*(b[prefix+"Gap"]??0)/100;
    let count=0;
    for(const unit of units){
      if(!unit.visible||!unit.userData.alive)continue;
      const yaw=unit.rotation.y,dx=Math.sin(yaw),dz=Math.cos(yaw);
      // The rendered child moves laterally for travel sway and forward for
      // combat poses; its logical actor stays fixed for gameplay. Project that
      // rendered origin into the shared battle plane before applying the gap.
      const visual=unit.children.find(child=>child.userData.characterVisual);
      visualOrigin.copy(unit.position);
      if(visual){
        unit.updateMatrix();
        visualOrigin.copy(visual.position).applyMatrix4(unit.matrix);
      }
      pose.setXYZW(count++,visualOrigin.x+dx*gap,visualOrigin.z+dz*gap,dx,dz);
    }
    geo.instanceCount=count;
    if(!count)return;
    pose.needsUpdate=true;
    uniforms.tint.value.setHex(b[prefix+"Color"]);
    uniforms.reach.value=length;
    uniforms.halfAngle.value=b[prefix+"Width"]*Math.PI/360;
    uniforms.thickness.value=b[prefix+"Edge"];
    uniforms.fadePower.value=b[prefix+"Fade"];
    uniforms.opacity.value=b[prefix+"Opacity"]/100;
    mesh.visible=true;
  };
}
