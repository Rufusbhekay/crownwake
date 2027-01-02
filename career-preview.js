import {grateJoints,exposedEdges,joinedLattice} from "./grate-joints.js?v=0108924ef6bf";
import {grateCornerSegments,GRATE_STEEL,GRATE_RIM,defaultGrateGapColour,GRATE_CORNER_COLOUR} from "./grate-appearance.js?v=d596a066f286";
import {fixedGrateFootprint} from "./crossroads.js?v=1ee304677f2b";
import * as THREE from "./vendor/three.module.js";
import {arenaOrigin,mapBounds,battlefieldCorners} from "./map-window.js?v=5e53faee3176";
import {isGrate,DROP_GRATE_KEY,FIXED_GRATE_KEY,dropCellCounts,readAdjustment,grateBoxUnits,grateLayoutSpec} from "./blueprint-transforms.js?v=3512bae4e977";
import {layoutPanelSize,squareGrateDefaults,squareCellLayout,gemShaftHalf,cutGemShaft,shaftCellRing,splitRingRib} from "./square-grate.js?v=3606ad72f0a4";
import {paintInterlocking} from "./interlocking.js?v=cc86ec30cdd7";

// Keep this a display-only miniature. Grates retain their real positions,
// orientation and proportions, with extra visual emphasis at this scale.
export const CAREER_SLAB_HEIGHT=.68*.30;
export const CAREER_GRATE_EMPHASIS=2.15*1.20;
export function careerPropLayout(level){
  if(!level)return null;
  const settings={grateSize:1,...squareGrateDefaults,...level.settings};
  const corners=battlefieldCorners(mapBounds(arenaOrigin,settings.mapSize,0,settings.mapDepth??settings.mapSize));
  const a=corners[0],b=corners[1],d=corners[3];
  const width=Math.hypot(b.x-a.x,b.z-a.z),depth=Math.hypot(d.x-a.x,d.z-a.z);
  const u={x:(b.x-a.x)/width,z:(b.z-a.z)/width},v={x:(d.x-a.x)/depth,z:(d.z-a.z)/depth};
  const scale=10/Math.max(width,depth),point=p=>({x:p.x*scale,z:p.z*scale});
  const grates=[],network=(level.models??[]).some(m=>m.key===FIXED_GRATE_KEY);
  // A connected miniature is scaled uniformly: enlarging only each panel
  // would break the joins or overlap. Fit the whole authored network.
  let networkScale=network?Math.max(1,settings.gratePreviewScale??1):1;
  if(network)for(const m of level.models??[]){
    if(!isGrate(m.key))continue;
    const adj=readAdjustment(m.adjustment),fixed=fixedGrateFootprint(m,settings),layout=grateLayoutSpec(settings,adj);
    const rotation=adj?.rotation?new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(adj.rotation),"YXZ").y:0;
    const size=fixed??layoutPanelSize(settings.grateFrameWidth,settings.grateFrameWidth?settings.grateGap:0,...(layout?.cells??dropCellCounts(settings,adj)),layout?.whole??adj?.boxSnap,grateBoxUnits(settings),layout);
    for(const [axis,limit] of [[u,width/2],[v,depth/2]]){
      const extent=Math.abs(axis.x*Math.cos(rotation)-axis.z*Math.sin(rotation))*size.hx+Math.abs(axis.x*Math.sin(rotation)+axis.z*Math.cos(rotation))*size.hz;
      const centre=Math.abs(m.x*axis.x+m.z*axis.z);
      networkScale=Math.min(networkScale,(limit-.1)/(centre+extent));
    }
  }
  for(const m of level.models??[]){
    if(!isGrate(m.key))continue;
    const adj=readAdjustment(m.adjustment),layout=grateLayoutSpec(settings,adj);
    const rotation=adj?.rotation?new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(adj.rotation),"YXZ").y:0;
    const fixed=fixedGrateFootprint(m,settings);
    const cells=fixed?.cells??(m.key===DROP_GRATE_KEY?(layout?.cells??dropCellCounts(settings,adj)):[24,24]);
    const size=fixed??(m.key===DROP_GRATE_KEY?layoutPanelSize(settings.grateFrameWidth,settings.grateFrameWidth?settings.grateGap:0,...cells,layout?.whole??adj?.boxSnap,grateBoxUnits(settings),layout):
      {hx:3.6*settings.grateSize*(adj?.scale?.[0]??1),hz:3.6*settings.grateSize*(adj?.scale?.[2]??1)});
    const x=(m.x-a.x)*u.x+(m.z-a.z)*u.z,z=(m.x-a.x)*v.x+(m.z-a.z)*v.z;
    if(x<0||x>width||z<0||z>depth)continue;
    // Widen the bars and overall grate relative to the floor. Keep the
    // entire prop inside the perimeter even beside edges or at a diagonal.
    const axisX={x:Math.cos(rotation),z:-Math.sin(rotation)},axisZ={x:Math.sin(rotation),z:Math.cos(rotation)};
    const extent=axis=>Math.abs(axis.x*axisX.x+axis.z*axisX.z)*size.hx+Math.abs(axis.x*axisZ.x+axis.z*axisZ.z)*size.hz;
    const emphasis=network?networkScale:Math.max(0,Math.min(CAREER_GRATE_EMPHASIS,(Math.min(x,width-x)-.1)/extent(u),(Math.min(z,depth-z)-.1)/extent(v)));
    if(emphasis<.05)continue;
    grates.push({...point(network?{x:m.x*networkScale,z:m.z*networkScale}:m),hx:size.hx*scale*emphasis,hz:size.hz*scale*emphasis,rotation,cells,key:m.key,shaftHalf:adj?.gemShaft?gemShaftHalf(settings,cells,layout?.whole??adj.boxSnap,layout)*scale*emphasis:0,shaftRim:adj?.gemShaft?Math.min(settings.gemShaftRim??.1,gemShaftHalf(settings,cells,layout?.whole??adj.boxSnap,layout)*.25)*scale*emphasis:0});
  }
  // Expansion must not obscure neighbouring positions. Shrink only the
  // display footprints when amplified panels would overlap each other.
  if(!network)for(let i=0;i<grates.length;i++)for(let j=i+1;j<grates.length;j++){
    const a=grates[i],b=grates[j],dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
    if(dist<1e-6||dist>Math.hypot(a.hx,a.hz)+Math.hypot(b.hx,b.hz)+.025)continue;
    const extent=g=>Math.abs(dx*Math.cos(g.rotation)-dz*Math.sin(g.rotation))*g.hx/dist+
      Math.abs(dx*Math.sin(g.rotation)+dz*Math.cos(g.rotation))*g.hz/dist;
    const factor=Math.min(1,Math.max(.05,(dist-.025)/(extent(a)+extent(b))));
    for(const g of [a,b]){g.hx*=factor;g.hz*=factor;g.shaftHalf*=factor;g.shaftRim*=factor}
  }
  grateJoints(grates).forEach((joint,i)=>{
    grates[i].turns=joint.turns;
    if(joint.sides.some(Boolean))grates[i].joint=joint;
  });
  return {corners:corners.map(point),scale,width:width*scale,depth:depth*scale,grates};
}
// Use the game's existing interlocking stone painter. A slightly coarser
// repeat makes the stone joints readable on the miniature, even on mobile.
export function careerFloorSettings(settings){
  return {pavingGrey:0x848278,gridSeed:42,pavingNoise:57,gridDepth:12,gridVariation:35,
    gridSoftness:60,gridShadow:15,gridHighlight:10,stoneMaster:30,stoneWear:55,stoneMoss:18,
    gridColor:0x606955,...settings,pavingStyle:6,showGridLines:true};
}
function floorTexture(settings){
  const preview=careerFloorSettings(settings);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=1024;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#"+preview.pavingGrey.toString(16).padStart(6,"0");ctx.fillRect(0,0,1024,1024);
  paintInterlocking(ctx,preview);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
  texture.repeat.setScalar(.23);
  return texture;
}
function floorGeometry(corners,bottom,top){
  const positions=[],uvs=[];
  const tri=(a,b,c,y)=>{for(const p of [a,b,c]){positions.push(p.x,y,p.z);uvs.push(p.x,-p.z)}};
  // Top winding faces up. The side uses a separate dark concrete material.
  tri(corners[0],corners[2],corners[1],top);tri(corners[0],corners[3],corners[2],top);
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    for(const [p,y] of [[a,top],[b,top],[b,bottom],[a,top],[b,bottom],[a,bottom]]){positions.push(p.x,y,p.z);uvs.push(p.x,y)}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));geo.computeVertexNormals();
  geo.addGroup(0,6,0);geo.addGroup(6,24,1);
  return geo;
}

export function createCareerPreview(canvas){
  let renderer,scene,camera,prop,frame=0,current,layout,pointer,angle=0,disposed=false;
  const events=new AbortController(),opts={signal:events.signal};
  const observer=new ResizeObserver(schedule);observer.observe(canvas);
  const destroyGroup=group=>{if(!group)return;const geometries=new Set(),materials=new Set(),textures=new Set();group.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of [].concat(o.material??[])){materials.add(m);if(m.map)textures.add(m.map)}
  });for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();group.removeFromParent()};
  function init(){
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    scene=new THREE.Scene();scene.background=new THREE.Color(0x18232d);
    scene.fog=new THREE.FogExp2(0x18232d,.026);
    camera=new THREE.PerspectiveCamera(35,1,.1,180);
    scene.add(new THREE.HemisphereLight(0xe1eaff,0x6f7379,2.2));
    const key=new THREE.DirectionalLight(0xfff3df,2.6);key.position.set(-7,13,8);scene.add(key);
    const fill=new THREE.DirectionalLight(0xaccbfa,.8);fill.position.set(8,5,-10);scene.add(fill);
    // A world-space grid on the backdrop plane, antialiased at grazing angles.
    const gridMaterial=new THREE.ShaderMaterial({
      uniforms:{base:{value:new THREE.Color(0x1c2d39)},line:{value:new THREE.Color(0x405b70)},major:{value:new THREE.Color(0x52748b)},horizon:{value:new THREE.Color(0x18232d)}},
      vertexShader:`varying vec3 world;
        void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 world;
        uniform vec3 base,line,major,horizon;
        float grid(float stepSize){vec2 coord=world.xz/stepSize;
          vec2 width=max(fwidth(coord),vec2(.00001));
          vec2 d=abs(fract(coord-.5)-.5)/width;
          return 1.-smoothstep(.18,1.15,min(d.x,d.y));}
        void main(){float fade=1.-smoothstep(23.,85.,length(world.xz));
          vec3 col=mix(base,line,grid(1.5)*.75);
          col=mix(col,major,grid(6.)*.75);
          gl_FragColor=vec4(mix(horizon,col,fade),1.);
          #include <colorspace_fragment>
        }`,toneMapped:false
    });
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(210,210),gridMaterial);
    ground.rotation.x=-Math.PI/2;ground.position.y=-1.72;scene.add(ground);
  }
  function makeProp(level){
    destroyGroup(prop);
    layout=careerPropLayout(level);if(!layout)return;
    prop=new THREE.Group();scene.add(prop);
    const material=new THREE.MeshStandardMaterial({map:floorTexture(level.settings),roughness:.92,side:THREE.DoubleSide});
    const side=new THREE.MeshStandardMaterial({color:0x353d40,roughness:.86,side:THREE.DoubleSide});
    prop.add(new THREE.Mesh(floorGeometry(layout.corners,-CAREER_SLAB_HEIGHT,0),[material,side]));
    const network=layout.grates.some(g=>g.key===FIXED_GRATE_KEY);
    const panels={base:[],shaft:[],shaftRim:[],gridRing:[],rim:[],gap:[],bars:[],accent:[],shaftAccent:[]},matrix=new THREE.Matrix4(),position=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
    const emit=(kind,g,x,y,z,w,d)=>{
      const c=Math.cos(g.rotation),si=Math.sin(g.rotation);
      position.set(g.x+x*c+z*si,y,g.z-x*si+z*c);q.setFromAxisAngle(axis,g.rotation);s.set(w,1,d);
      panels[kind].push(matrix.compose(position,q,s).clone());
    };
    let cellRing=null;
    const add=(kind,g,x,y,z,w,d)=>{
      if(g.shaftHalf&&(kind==="bars"||kind==="rim"||kind==="gap")){
        const outer=g.shaftHalf+g.shaftRim;
        for(const [cx,cz,cw,cd] of cutGemShaft(x,z,w,d,outer)){
          if(kind==="bars"&&cellRing)splitRingRib(cx,cz,cw,cd,cellRing,(px,pz,pw,pd,accent)=>
            emit(accent?"gridRing":kind,g,px,y,pz,pw,pd));
          else emit(kind,g,cx,y,cz,cw,cd);
        }
      }else emit(kind,g,x,y,z,w,d);
    };
    for(const g of layout.grates){
      const w=2*g.hx,d=2*g.hz,b=Math.min(w,d)*.032;
      const frame="rim";
      add("base",g,0,.002,0,w,d);
      // Miniature also uses one physical pitch, not independent X/Z counts.
      const pitch=network?.12:Math.min(w,d)/Math.max(4,Math.min(12,Math.round(Math.min(...g.cells)/3)));
      const gap=(level.settings.grateFrameWidth??squareGrateDefaults.grateFrameWidth)>0?Math.min(b*1.5,b*.65*(level.settings.grateGap??squareGrateDefaults.grateGap)/.09):0;
      const seamless=level.settings.grateSeamless!==false;
      if(g.joint){
        const edge=seamless?.009:.013;
        exposedEdges(g.joint.contacts,g.hx,g.hz,(side,lo,hi)=>{
          const sign=side%2?1:-1,mid=(lo+hi)/2;
          if(side<2)add(seamless?"bars":frame,g,sign*(g.hx-edge/2),.004,mid,edge,hi-lo);
          else add(seamless?"bars":frame,g,mid,.004,sign*(g.hz-edge/2),hi-lo,edge);
        });
        if(g.shaftHalf)cellRing=shaftCellRing(g.shaftHalf+g.shaftRim,.12,.00451,Math.min(g.hx,g.hz)-edge);
        joinedLattice(g.joint,g.hx,g.hz,.12,.009,edge,(x,z,w,d)=>add("bars",g,x,.004,z,w,d));
      }else if(seamless){
        const edge=.009,bar=.009;
        const fit=squareCellLayout(Math.max(.001,w-2*edge),Math.max(.001,d-2*edge),pitch,bar);
        const hx=(fit.clearWidth+bar)/2,hz=(fit.clearDepth+bar)/2;
        if(g.shaftHalf)cellRing=shaftCellRing(g.shaftHalf+g.shaftRim,fit.step,bar/2,Math.min(g.hx,g.hz));
        joinedLattice({contacts:[[],[],[],[]],origin:[fit.cols%2?fit.step/2:0,fit.rows%2?fit.step/2:0]},hx,hz,fit.step,bar,0,
          (x,z,w,d)=>add("bars",g,x,.004,z,w,d));
        for(const sign of [-1,1]){
          add("bars",g,sign*(g.hx-edge/2),.004,0,edge,d);
          add("bars",g,0,.004,sign*(g.hz-edge/2),w,edge);
        }
      }else{
        const bar=b*.60,grid=squareCellLayout(w-2*(b+gap),d-2*(b+gap),pitch,bar);
        if(g.shaftHalf)cellRing=shaftCellRing(g.shaftHalf+g.shaftRim,grid.step,bar/2,Math.min(g.hx,g.hz));
        const iw=grid.clearWidth,idepth=grid.clearDepth;
        for(const sign of [-1,1]){
          add(frame,g,sign*(w+iw+2*gap)/4,.004,0,(w-iw-2*gap)/2,d);
          add(frame,g,0,.004,sign*(d+idepth+2*gap)/4,iw+2*gap,(d-idepth-2*gap)/2);
          if(gap>0){
            add("gap",g,sign*(iw+gap)/2,.003,0,gap,idepth+2*gap);
            add("gap",g,0,.003,sign*(idepth+gap)/2,iw,gap);
          }
        }
        for(let i=1;i<grid.cols;i++)add("bars",g,(i-grid.cols/2)*grid.step,.004,0,bar,idepth);
        for(let i=1;i<grid.rows;i++)add("bars",g,0,.005,(i-grid.rows/2)*grid.step,iw,bar);
      }
      if(g.shaftHalf){
        const h=g.shaftHalf,t=g.shaftRim??Math.min(.019,h*.17);
        emit("shaft",g,0,.008,0,2*h,2*h);
        for(const sign of [-1,1]){
          emit("shaftRim",g,0,.009,sign*(h+t/2),2*(h+t),t);
          emit("shaftRim",g,sign*(h+t/2),.009,0,t,2*h);
        }
        if(level.settings.grateCornerMarks!==false)
          for(const [x,z,cw,cd] of grateCornerSegments(h+t,h+t))emit("shaftAccent",g,x,.015,z,cw,cd);
      }
      if(level.settings.grateCornerMarks!==false){
        for(const [x,z,cw,cd] of grateCornerSegments(g.hx,g.hz,g.turns))add("accent",g,x,.012,z,cw,cd);
      }
    }
    // Flat surface meshes with a minimal depth offset prevent z-fighting.
    // No raised sidewalls or raised frame geometry on the displayed grates.
    const gridColour=new THREE.Color(level.settings.grateColor??GRATE_STEEL),rimColour=new THREE.Color(level.settings.grateEdgeColor??GRATE_RIM),gapColour=new THREE.Color(level.settings.grateGapColor??defaultGrateGapColour(level.settings.grateEdgeColor));
    for(const [kind,items] of Object.entries(panels)){
      if(!items.length)continue;
      const colour=kind==="gridRing"?new THREE.Color(level.settings.gemGridRingColor??level.settings.gemShaftEdgeColor??0x334754):kind==="shaft"?new THREE.Color(level.settings.gemShaftInteriorColor??level.settings.gemShaftEdgeColor??0x334754).multiplyScalar(.55):kind==="shaftRim"?new THREE.Color(level.settings.gemShaftEdgeColor??0x334754):kind==="base"?new THREE.Color(0x17252f):kind==="rim"?rimColour:kind==="gap"?gapColour:gridColour;
      const material=kind==="shaftAccent"?new THREE.MeshBasicMaterial({color:level.settings.gemShaftCornerColor??level.settings.grateCornerColor??GRATE_CORNER_COLOUR}):kind==="accent"?new THREE.MeshBasicMaterial({color:level.settings.grateCornerColor??GRATE_CORNER_COLOUR}):new THREE.MeshStandardMaterial({color:colour,roughness:.4,metalness:.32});
      const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,items.length);
      items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;prop.add(mesh);
    }
    // Contact shadow below the floating slab, rendered without shadow-map cost.
    const shadowCanvas=document.createElement("canvas");shadowCanvas.width=shadowCanvas.height=128;
    const ctx=shadowCanvas.getContext("2d"),g=ctx.createRadialGradient(64,64,5,64,64,64);
    g.addColorStop(0,"rgba(0,0,0,.58)");g.addColorStop(.55,"rgba(0,0,0,.35)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(15,15),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.69;prop.add(shadow);
  }
  function draw(){
    if(!current||!canvas.clientWidth||!canvas.clientHeight||disposed)return;
    if(!renderer)init();
    if(!prop)makeProp(current);
    const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
    // Keep the whole miniature in view at every aspect ratio.
    const distance= Math.max(25.5,25.5/Math.max(.7,camera.aspect));
    camera.position.set(Math.sin(1.06+angle)*distance*.76,distance*.74,Math.cos(1.06+angle)*distance*.76);
    camera.lookAt(0,-.25,0);camera.updateProjectionMatrix();renderer.render(scene,camera);
    canvas.dataset.ready="true";canvas.dataset.grates=String(layout.grates.length);
  }
  function schedule(){
    if(frame||!current||disposed)return;
    frame=requestAnimationFrame(()=>{frame=0;try{draw()}catch(error){console.warn("Career preview unavailable",error);canvas.dispatchEvent(new Event("previewerror"))}});
  }
  canvas.addEventListener("pointerdown",e=>{if(!e.isPrimary)return;pointer={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId)},opts);
  canvas.addEventListener("pointermove",e=>{if(!pointer||!e.isPrimary)return;angle=pointer.angle+(e.clientX-pointer.x)*4/Math.max(canvas.clientWidth,1);schedule()},opts);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,()=>{pointer=null},opts);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();canvas.dispatchEvent(new Event("previewerror"))},opts);
  return {
    show(level){if(level!==current){current=level;angle=0;destroyGroup(prop);prop=null;delete canvas.dataset.ready;delete canvas.dataset.grates}schedule()},
    dispose(){disposed=true;current=null;if(frame)cancelAnimationFrame(frame);observer.disconnect();events.abort();destroyGroup(scene);renderer?.dispose()}
  };
}
