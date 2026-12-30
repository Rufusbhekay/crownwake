import * as THREE from "./vendor/three.module.js";

// One shared low-poly slab. The bottom sinks into the sand, so its top
// never gets between a soldier and the targeting marks on the play plane.
function slabGeometry(b){
  const damage=b.slabDamage/100, bevel=b.slabBevel*.0007;
  const points=[[-.42,-.5],[.37,-.5],[.5,-.41],[.5,.12],[.5-.12*damage,.18],[.5,.25],[.5,.44],[.42,.5],[-.4,.5],[-.5,.39],[-.5,-.5+.09+.16*damage]];
  const positions=[],colors=[],indices=[];
  const n=points.length;
  function ring(scale,y,color){
    for(const [x,z] of points){
      positions.push(x*scale,y,z*scale);
      colors.push(...color);
    }
  }
  ring(1,0,[0,0,1]);
  ring(1,1-bevel*3,[0,1,0]);
  ring(1-2*bevel,1,[1,0,0]);
  for(let k=0;k<2;k++)for(let j=0;j<n;j++){
    const a=k*n+j,c=k*n+(j+1)%n;
    indices.push(a,a+n,c,c,a+n,c+n);
  }
  // Fan from the centre so the small notch also cuts the top face.
  positions.push(0,1,0);colors.push(1,0,0);
  for(let j=0;j<n;j++)indices.push(3*n,2*n+(j+1)%n,2*n+j);
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function roll(x,z,seed){
  let h=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(seed,83492791);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}

// Keep the sand continuous across tile boundaries. Shared world coordinates
// let a drift cross a slab edge without painting the gap a second time.
function surface(stone,uniforms){
  const m=new THREE.MeshStandardMaterial({vertexColors:stone,flatShading:true});
  m.customProgramCacheKey=()=>stone?"buried-slab":"buried-sand";
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader="varying vec3 bedPoint; uniform float bedDepth;\n"+s.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      ${stone?"bedPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;":
      "transformed.y-=bedDepth; bedPoint=(modelMatrix*vec4(transformed,1.)).xyz;"}`);
    s.fragmentShader=`varying vec3 bedPoint;
      uniform vec3 bedSand,bedTop,bedEdge,bedCrack;
      uniform float bedCover,bedWear,bedRipple,bedShadow,bedDepth;
      float grain(vec2 uv){
        vec3 q=fract(uv.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float field(vec2 uv){
        vec2 i=floor(uv),f=fract(uv);
        f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
                   mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`
      vec2 p=bedPoint.xz;
      float broad=field(p*.46);
      float fine=field(p*5.);
      float wind=sin(17.*(p.y+.22*p.x)+5.*broad+sin(p.x*2.));
      vec3 sand=bedSand*(.96+.09*broad+.075*(fine-.5)+bedRipple*.13*wind);
      vec3 pigment=sand;
      ${stone?`
        float exposure=clamp((.01-bedPoint.y)/max(.001,bedDepth),0.,1.);
        float dune=.14+.55*broad+.21*field(p*1.4)+.1*fine;
        float line=bedCover*1.32-.14+.19*exposure;
        float dust=bedCover<=0.?0.:1.-smoothstep(line-.035,line+.035,dune);
        vec3 rock=bedTop*vColor.r+bedEdge*vColor.g+bedCrack*vColor.b;
        rock*=1.+bedWear*(.24*(fine-.5)+.35*(broad-.5)-.28*smoothstep(.78,.92,fine));
        rock*=1.-.65*bedShadow*exposure;
        pigment=mix(rock,sand,dust);
      `:""}
      diffuseColor.rgb*=pigment;
    `);
  };
  return m;
}

export function buriedFloor(size,original){
  const uniforms={};
  for(const k of ["Sand","Top","Edge","Crack"])uniforms["bed"+k]={value:new THREE.Color()};
  for(const k of ["Depth","Cover","Wear","Ripple","Shadow"])uniforms["bed"+k]={value:0};
  const sand=surface(false,uniforms),stone=surface(true,uniforms);
  let geometry,shape,enabled=false;
  function release(tile){
    const mesh=tile.userData.paving;
    if(mesh){
      tile.remove(mesh);
      mesh.dispose();
      delete tile.userData.paving;
    }
    tile.material=original;
  }
  function sync(tiles,holes,b){
    if(!b.buriedStone){
      if(enabled)for(const tile of tiles.values())release(tile);
      enabled=false;
      return;
    }
    enabled=true;
    const depth=.004+.18*b.slabHeight/100;
    uniforms.bedDepth.value=depth;
    uniforms.bedTop.value.setHex(b.slabColor);
    uniforms.bedSand.value.setHex(b.sandColor);
    uniforms.bedEdge.value.setHex(b.slabEdgeColor);
    uniforms.bedCrack.value.setHex(b.creviceColor);
    uniforms.bedCover.value=b.sandCover/100;
    uniforms.bedWear.value=b.slabWear/100;
    uniforms.bedRipple.value=b.sandRipples/100;
    uniforms.bedShadow.value=b.slabShadow/100;
    for(const m of [stone,sand]){
      m.color.setScalar(b.floorLight);
      m.roughness=b.floorRoughness;
    }
    const next=b.slabBevel+":"+b.slabDamage;
    if(shape!==next){
      geometry?.dispose();
      geometry=slabGeometry(b);
      shape=next;
    }
    const count=Math.max(3,Math.round(8/b.gridScale)),step=size/count;
    const layout=[shape,count,b.gridSeed,b.slabHeight,b.slabVariation,b.slabSpacing,b.slabCoverage,b.sandCover].join(":");
    for(const tile of tiles.values()){
      const key=layout+"|"+(tile.userData.cutKey??"");
      if(tile.userData.paving?.userData.key===key)continue;
      let mesh=tile.userData.paving;
      if(!mesh||mesh.instanceMatrix.count!==count*count||mesh.geometry!==geometry){
        release(tile);
        tile.material=sand;
        mesh=new THREE.InstancedMesh(geometry,stone,count*count);
        tile.add(mesh);
        tile.userData.paving=mesh;
      }
      mesh.userData.key=key;
      mesh.receiveShadow=true;
      mesh.name="Buried Stone";
      const transform=new THREE.Matrix4(),shade=new THREE.Color();
      const half=step*(.493-.085*b.slabSpacing/100);
      const scale=new THREE.Vector3();
      const taken=new Uint8Array(count*count);
      let used=0;
      for(let j=0;j<count;j++)for(let i=0;i<count;i++){
        if(taken[j*count+i])continue;
        const x=(i+.5)*step-size/2,z=(j+.5)*step-size/2;
        const wx=tile.position.x+x,wz=tile.position.z+z;
        const random=k=>roll(Math.floor(wx/step),Math.floor(wz/step),b.gridSeed+k);
        // Pair occasional neighbours into long pavers. Keep cut tiles
        // single-cell so a double slab never bridges a grate opening.
        const pair=tile.userData.cutKey?1:random(4);
        const wide=pair<.19&&i+1<count&&!taken[j*count+i+1];
        const tall=pair>=.19&&pair<.36&&j+1<count;
        if(wide)taken[j*count+i+1]=1;
        if(tall)taken[(j+1)*count+i]=1;
        if(random(0)>=b.slabCoverage/100||b.sandCover>=100)continue;
        // Project the cell onto each grate edge normal, including rotated frames.
        if(tile.userData.cutKey&&holes.some(h=>h.edges.every(edge=>
          edge({x:wx-half,z:wz-half})>0||edge({x:wx+half,z:wz-half})>0||
          edge({x:wx-half,z:wz+half})>0||edge({x:wx+half,z:wz+half})>0)))continue;
        const height=depth*(1-.85*random(1)*b.slabVariation/100);
        const turn=Math.floor(random(2)*4);
        const w=2*half+(wide?step:0),d=2*half+(tall?step:0);
        transform.makeRotationY(turn*Math.PI/2);
        transform.scale(scale.set(turn%2?d:w,height,turn%2?w:d));
        transform.setPosition(x+(wide?step/2:0),-depth,z+(tall?step/2:0));
        mesh.setMatrixAt(used,transform);
        mesh.setColorAt(used++,shade.setScalar(.84+.28*random(3)));
      }
      mesh.count=used;
      mesh.visible=used>0;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      mesh.boundingSphere=null;
    }
  }
  return {sync,release};
}
