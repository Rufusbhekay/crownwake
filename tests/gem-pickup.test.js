import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gemGeometry,gemDefaults,gemPose,gemFlightTicks,gemHatchProgress,gemBeamProgress,gemChargeTicks,gemSpawnCycleTicks,createGemPickupView,createGemBeam} from '../gem-pickup.js';
test("actual Blender gem GLB merges into a single faceted pickup geometry",async()=>{
 const buffer=readFileSync(new URL('../Models/Horde_Gem_V3.glb',import.meta.url));
 const bytes=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
 const gltf=await new GLTFLoader().parseAsync(bytes,'');
 const geo=gemGeometry(gltf.scene);
 assert.ok(geo.attributes.position.count>36);
 assert.equal(geo.attributes.position.count,geo.attributes.color.count);
 assert.equal(geo.index,null);
 const sz=geo.boundingBox.getSize(new THREE.Vector3());assert.ok(Math.abs(Math.max(...sz.toArray())-1)<1e-6);
 assert.ok(new Set(geo.attributes.color.array).size>2);
 const root=new THREE.Group(),camera=new THREE.PerspectiveCamera();
 const view=createGemPickupView(root,geo,5);
 const drop={id:1,born:0,fromShaft:true,fromX:0,fromZ:0,x:25,z:30};
 view.update([drop],40,gemDefaults,camera);
 assert.equal(view.gems.count,1);assert.equal(root.children.length,2);
 view.update([drop],40,{...gemDefaults,gemSparkleStrength:0,gemShading:0,gemColor:0x9933ff},camera);
 assert.equal(view.sparkles.count,0);assert.equal(view.gems.material.color.getHex(),0x9933ff);
 assert.ok(geo.attributes.color.array.every(v=>v===1));
 view.dispose();assert.equal(root.children.length,0);
});
test("gem starts below the shaft, rises, arcs then settles at its pickup point",()=>{
 const g={id:5,born:0,fromShaft:true,fromX:0,fromZ:0,x:50,z:30};
 const first=gemPose(g,0,gemDefaults),middle=gemPose(g,4,gemDefaults),end=gemPose(g,gemFlightTicks(gemDefaults),gemDefaults);
 assert.ok(first.y<0);assert.ok(middle.y>gemDefaults.gemHoverHeight);assert.ok(end.landed);
 assert.equal(end.x,5);assert.equal(end.z,3);
 assert.ok(gemPose({...g,fromShaft:false},0,gemDefaults).y>=0);
});
test("source opens before gem release, then closes down and stays shut between events",()=>{
 let state={nextSpawn:10,lastSpawn:null};
 assert.equal(gemHatchProgress(state,0),0);
 assert.equal(gemHatchProgress(state,10),1);
 state={nextSpawn:30,lastSpawn:10};
 assert.equal(gemHatchProgress(state,12),1);
 assert.equal(gemHatchProgress(state,17),0);
 assert.equal(gemHatchProgress(state,29,24),0);
});

test("settled gems touch the floor on every slam, squash at contact and repeat the hop",()=>{
 const g={id:1,born:0,fromShaft:true,fromX:0,fromZ:0,x:40,z:20};
 const settings={...gemDefaults,gemStumbleRate:0,gemBounceRate:2,gemHoverHeight:.4,gemHoverAmount:0,gemLandingBounce:.3,gemSlamStrength:.25};
 const land=gemFlightTicks(settings);
 for(const tick of [land,land+5,land+10,land+15]){
   const p=gemPose(g,tick,settings);assert.ok(Math.abs(p.y)<1e-8);assert.ok(Math.abs(p.squash-.75)<1e-8);assert.equal(p.x,4);assert.equal(p.z,2);
 }
 assert.ok(gemPose(g,land+2.5,settings).y>.4);
 assert.ok(Math.abs(gemPose(g,land+12.5,settings).y-.4)<1e-9);
 const geo=new THREE.BoxGeometry(1,1,1);geo.setAttribute("color",new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
 const root=new THREE.Group(),view=createGemPickupView(root,geo,1),matrix=new THREE.Matrix4(),pos=new THREE.Vector3();
 view.update([g],land+5,settings,new THREE.PerspectiveCamera());
 view.gems.getMatrixAt(0,matrix);
 let min=Infinity;for(let i=0;i<geo.attributes.position.count;i++)min=Math.min(min,pos.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(matrix).y);
 assert.ok(Math.abs(min)<1e-6,"tilted squash must touch the actual floor");
 view.dispose();
});
test("gem shaft beam is one reusable upward-fading mesh with independent controls",()=>{
 const root=new THREE.Group(),beam=createGemBeam(root),geo=beam.mesh.geometry;
 beam.update({...gemDefaults,gemBeamHeight:9,gemBeamWidth:1.5,gemBeamColor:0xf0ab66,gemBeamOpacity:.4,gemBeamPulse:0,gemBeamFade:3},2,3,1);
 assert.equal(root.children.length,1);assert.equal(geo.attributes.position.count,24);
 assert.deepEqual(beam.mesh.scale.toArray(),[6,9,6]);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)assert.ok(Math.abs(pos.getX(i))===.5||Math.abs(pos.getZ(i))===.5);
 assert.equal(beam.mesh.visible,true);
 assert.equal(beam.mesh.material.uniforms.tint.value.getHex(),0xf0ab66);
 assert.equal(beam.mesh.material.uniforms.opacity.value,.4);
 assert.equal(beam.mesh.material.uniforms.fade.value,3);
 assert.match(beam.mesh.material.fragmentShader,/pow\(max\(0\.,1\.-vUv.y\/cutoff\),fade\)/);
 beam.update({...gemDefaults,gemBeamOpacity:0},2,4);
 assert.equal(beam.mesh.visible,false);assert.equal(beam.mesh.geometry,geo);
 beam.dispose();assert.equal(root.children.length,0);
});
test("shaft inner edge colour and world depth are independent of the grate height",async()=>{
 const {straightGrate,squareGrateDefaults}=await import("../square-grate.js");
 const settings={...gemDefaults,...squareGrateDefaults,grateDepth:1,grateSize:1,gemShaftEdgeColor:0x902200,gemShaftDepth:3};
 const grate=straightGrate(settings,true);
 grate.updateGrate(settings,[32,32],5,21,[1,2,1],true,true);
 const mesh=grate.scene.getObjectByName("SquareGrid"),tags=mesh.geometry.attributes.gapSurface,pos=mesh.geometry.attributes.position,colors=mesh.geometry.attributes.color,norm=mesh.geometry.attributes.normal;
 let min=Infinity,max=-Infinity,topIndex=-1;
 for(let i=0;i<tags.count;i++)if(tags.getX(i)===2){min=Math.min(min,pos.getY(i));max=Math.max(max,pos.getY(i));if(norm.getY(i)>.9)topIndex=i}
 assert.ok(topIndex>=0);assert.ok(Math.abs((max-min)*2-3)<1e-6);
 const c=new THREE.Color(settings.gemShaftEdgeColor);
 assert.ok(Math.abs(colors.getX(topIndex)-c.r)<1e-6);
 grate.tintGrate({...settings,gemShaftEdgeColor:0x00ff00});
 assert.ok(Math.abs(colors.getY(topIndex)-1)<1e-6);
});

test("five-second procedural charge climbs to release, fades, and stays off between charges",()=>{
 const s={...gemDefaults,gemBeamPulse:0};
 assert.equal(gemChargeTicks(s),50);
 assert.equal(gemSpawnCycleTicks(s),70);
 const first={nextSpawn:50,lastSpawn:null};
 assert.equal(gemBeamProgress(first,0,s),s.gemBeamStartGlow);
 assert.ok(gemBeamProgress(first,25,s)>gemBeamProgress(first,10,s));
 assert.equal(gemBeamProgress(first,50,s),1);
 const second={nextSpawn:120,lastSpawn:50};
 assert.equal(gemBeamProgress(second,50,s),1);
 assert.equal(gemBeamProgress(second,53,s),.5);
 assert.equal(gemBeamProgress(second,56,s),0);
 assert.equal(gemBeamProgress(second,69,s),0);
 assert.equal(gemBeamProgress(second,70,s),s.gemBeamStartGlow);
 assert.equal(gemBeamProgress(second,119,s,24),0);
 const beam=createGemBeam(new THREE.Group());
 beam.update(s,2,0,.2);const low=beam.mesh.material.uniforms.opacity.value;
 beam.update(s,2,0,1);assert.ok(beam.mesh.material.uniforms.opacity.value>low);
 beam.update(s,2,0,0);assert.equal(beam.mesh.visible,false);
 beam.dispose();
});

test("billboard glints stay in front of the actual gem during spin, hop, squash and camera rotation",async()=>{
 const b=readFileSync(new URL('../Models/Horde_Gem_V3.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const geo=gemGeometry(gltf.scene),root=new THREE.Group(),view=createGemPickupView(root,geo,1);
 const camera=new THREE.PerspectiveCamera(),gemMatrix=new THREE.Matrix4(),glintMatrix=new THREE.Matrix4(),v=new THREE.Vector3(),near=new THREE.Vector3(),q=new THREE.Quaternion();
 const g={id:7,born:0,fromShaft:true,fromX:0,fromZ:0,x:40,z:20};
 const s={...gemDefaults,gemSparkleStrength:1,gemSparkleRate:1.8,gemSlamStrength:.6};
 let visible=0;
 for(let frame=0;frame<240;frame++){
   const theta=frame*.043;camera.position.set(4+Math.sin(theta)*12,6+Math.sin(theta*.3)*4,2+Math.cos(theta)*12);camera.lookAt(4,.4,2);
   camera.getWorldQuaternion(q);near.set(0,0,1).applyQuaternion(q);
   view.update([g],gemFlightTicks(s)+frame*.37,s,camera);
   if(!view.sparkles.count)continue;
   view.gems.getMatrixAt(0,gemMatrix);
   let front=-Infinity;
   const pos=geo.attributes.position;
   for(let j=0;j<pos.count;j++)front=Math.max(front,v.fromBufferAttribute(pos,j).applyMatrix4(gemMatrix).dot(near));
   const star=view.sparkles.geometry.attributes.position;
   for(let i=0;i<view.sparkles.count;i++){
      view.sparkles.getMatrixAt(i,glintMatrix);visible++;
      for(let j=0;j<star.count;j++)assert.ok(v.fromBufferAttribute(star,j).applyMatrix4(glintMatrix).dot(near)>front,"sparkle cannot intersect or hide behind the gem");
   }
 }
 assert.ok(visible>50);assert.equal(view.sparkles.material.depthTest,true);
 assert.equal(root.children.length,2);view.dispose();
});

test("beam supports doubled additive intensity, seamless irregular fade and a true world-space flare angle",()=>{
 const root=new THREE.Group(),beam=createGemBeam(root),m=beam.mesh.material,geo=beam.mesh.geometry;
 const settings={...gemDefaults,gemBeamOpacity:2,gemBeamPulse:0,gemBeamWidth:1,gemBeamHeight:6,gemBeamAngle:30,gemBeamFadeRandomness:1};
 beam.update(settings,2,0,1);
 assert.equal(m.uniforms.opacity.value,2);assert.equal(m.premultipliedAlpha,true);
 assert.match(m.fragmentShader,/gl_FragColor.rgb\*=opacity\*height/);
 assert.equal(m.uniforms.fadeRandomness.value,1);
 assert.match(m.fragmentShader,/mod\(i\+1\.,20\.\)/);
 assert.match(m.vertexShader,/p.xz\*=1.\+flare\*position.y/);
 const width=beam.mesh.scale.x,height=beam.mesh.scale.y,flare=m.uniforms.flare.value;
 assert.ok(Math.abs(width*.5*flare-height*Math.tan(Math.PI/6))<1e-9);
 assert.equal(width,4,"bottom matches the existing shaft");
 const per=geo.getAttribute("perimeter");
 assert.equal(Math.min(...per.array),0);assert.equal(Math.max(...per.array),4);
 beam.update({...settings,gemBeamAngle:0,gemBeamFadeRandomness:0,gemBeamOpacity:1},2,0,1);
 assert.equal(m.uniforms.flare.value,0);assert.equal(m.uniforms.fadeRandomness.value,0);assert.equal(m.uniforms.opacity.value,1);
 assert.equal(beam.mesh.geometry,geo);assert.equal(root.children.length,1);beam.dispose();
});

test("shaft throws coast into impact with constant gravity and a varied peak",()=>{
 const g={id:9,born:30,fromShaft:true,fromX:10,fromZ:-10,x:80,z:30};
 const ticks=gemFlightTicks(gemDefaults);
 const at=f=>gemPose(g,g.born+ticks*f,gemDefaults);
 const points=[.4,.5,.6,.7,.8,.9,1].map(at);
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
 for(let i=2;i<points.length;i++){
   const [a,b,c]=points.slice(i-2,i+1);
   for(const axis of ["x","z"])close(c[axis]-b[axis],b[axis]-a[axis]);
   close(c.y-2*b.y+a.y,points[2].y-2*points[1].y+points[0].y);
 }
 assert.ok(at(.9).y>0&&at(.9).y*2>at(.8).y);
 assert.notEqual(at(.5).y,gemPose({...g,id:10},g.born+ticks*.5,gemDefaults).y);
 assert.deepEqual(at(.5),at(.5));
 close(at(0).x,1);close(at(0).z,-1);close(at(1).y,0);
});

test("opening size and rim controls rebuild the shaft geometry without changing panel footprint",async()=>{
 const {straightGrate,squareGrateDefaults,gemShaftHalf}=await import("../square-grate.js");
 const a={...gemDefaults,...squareGrateDefaults,grateSize:1},b={...a,gemShaftSize:1.3,gemShaftRim:.25};
 const grate=straightGrate(a,true);
 const first=grate.updateGrate(a,[32,32],5,21,[1,1,1],true,true);
 const second=grate.updateGrate(b,[32,32],5,21,[1,1,1],true,true);
 assert.ok(second.gemShaftHalf>first.gemShaftHalf);
 assert.equal(second.gemShaftHalf,gemShaftHalf(b,[32,32],true));
 assert.ok(second.gemShaftOuter-second.gemShaftHalf>first.gemShaftOuter-first.gemShaftHalf);
 assert.deepEqual(second.grateExtension,first.grateExtension);
});

test("shaft gems rock through two diminishing skips before idle, independently of pickup time",()=>{
 const g={id:1,born:0,fromShaft:true,fromX:0,fromZ:0,x:40,z:20};
 const land=gemFlightTicks(gemDefaults);
 const sample=(t,rate=1)=>gemPose(g,land+4.8*t,{...gemDefaults,gemStumbleRate:rate});
 assert.ok(sample(.15).rock>.5&&sample(.47).rock<0);
 assert.ok(sample(.32).y>sample(.82).y&&sample(.82).y>0);
 assert.ok(Math.abs(sample(.64).y)<1e-8);
 assert.equal(sample(.15).landed,true);
 assert.equal(sample(.15).x,4);
 assert.equal(sample(.6,2).rock,0);
 assert.equal(sample(.2,0).rock,0);
 assert.ok(sample(1.4).y>0);
 const geo=new THREE.BoxGeometry(1,1,1);
 geo.setAttribute("color",new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
 const view=createGemPickupView(new THREE.Group(),geo,1),matrix=new THREE.Matrix4(),v=new THREE.Vector3();
 for(const t of [.12,.32,.64,.82,1]){
   view.update([g],land+4.8*t,gemDefaults,new THREE.PerspectiveCamera());
   view.gems.getMatrixAt(0,matrix);
   let bottom=Infinity;
   for(let i=0;i<geo.attributes.position.count;i++)bottom=Math.min(bottom,v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(matrix).y);
   assert.ok(Math.abs(bottom-sample(t).y)<1e-6);
 }
 view.dispose();
});

test("gem shaft opening has independent inward wall colour, without filling or rebuilding the hole",async()=>{
 const {straightGrate,squareGrateDefaults}=await import("../square-grate.js");
 const {careerMap}=await import("../career-levels.js");
 const {withCentralGemShaft}=await import("../gem-control.js");
 const settings={...gemDefaults,...squareGrateDefaults,grateDepth:1,grateSize:1,gemShaftEdgeColor:0xff0000,gemShaftInteriorColor:0x00ff00};
 const grate=straightGrate(settings,true),dims=grate.updateGrate(settings,[32,32],5,21,[1,1,1],true,true);
 const mesh=grate.scene.getObjectByName("SquareGrid"),geometry=mesh.geometry,{gapSurface:tags,position:pos,normal:norm,color}=geometry.attributes;
 let inner=0,outer=0;
 const old=color.array.slice();
 for(let i=0;i<tags.count;i++){
   if(tags.getX(i)===3){
     inner++;
     assert.ok(Math.abs(norm.getY(i))<1e-5);
     assert.ok(pos.getX(i)*norm.getX(i)+pos.getZ(i)*norm.getZ(i)<0);
     assert.ok(Math.abs(Math.abs(pos.getX(i)*norm.getX(i)+pos.getZ(i)*norm.getZ(i))-dims.gemShaftHalf)<1e-5);
     assert.ok(Math.abs(color.getY(i)-.55)<1e-6);
     assert.equal(color.getX(i),0);assert.equal(color.getZ(i),0);
   }
   if(tags.getX(i)===2)outer++;
 }
 assert.equal(inner,24);assert.ok(outer>0);
 grate.tintGrate({...settings,gemShaftInteriorColor:0x0000ff});
 assert.equal(mesh.geometry,geometry);
 for(let i=0;i<tags.count;i++){
   if(tags.getX(i)===3){assert.equal(color.getY(i),0);assert.ok(Math.abs(color.getZ(i)-.55)<1e-6)}
   else assert.deepEqual(Array.from(color.array.slice(i*3,i*3+3)),Array.from(old.slice(i*3,i*3+3)));
 }
 grate.scene.updateMatrixWorld(true);
 assert.equal(new THREE.Raycaster(new THREE.Vector3(0,4,0),new THREE.Vector3(0,-1,0)).intersectObjects(grate.scene.children,true).length,0);
 const level=withCentralGemShaft(JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url))));
 Object.assign(level.settings,settings);
 assert.match(careerMap(level),/fill="#00ff00" stroke="#ff0000"/);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/data-floor-key="gemShaftInteriorColor"/);
});

test("grid ring and rim can be recoloured independently without changing other ribs",async()=>{
 const {straightGrate,squareGrateDefaults}=await import("../square-grate.js");
 for(const cell of [1,2,4]){
   const cfg={...gemDefaults,...squareGrateDefaults,grateDepth:1,grateCellSize:cell,gemShaftEdgeColor:0x0000ff,gemGridRingColor:0xff0000};
   const grate=straightGrate(cfg,true);
   const dims=grate.updateGrate(cfg,[64,64],0,1,[1,1,1],true,true);
   grate.updateGrate.setJoint({contacts:[[],[],[[-2,2]],[]],origin:[0,0]});
   const grid=grate.scene.getObjectByName("SquareGrid"),geo=grid.geometry;
   const {gapSurface:tag,position:p,color:c,normal:n}=geo.attributes;
   const previous=c.array.slice(),sides=new Set();
   grate.tintGrate({...cfg,gemShaftEdgeColor:0});
   for(let i=0;i<tag.count;i++){
     if(tag.getX(i)===4)assert.equal(c.getX(i),previous[i*3]);
     if(tag.getX(i)===2)assert.equal(c.getZ(i),0);
   }
   grate.tintGrate({...cfg,gemGridRingColor:0x00ff00});
   assert.equal(grid.geometry,geo);
   let outer=0,inside=0,min=Infinity,max=0;
   for(let i=0;i<tag.count;i++){
     const x=p.getX(i),z=p.getZ(i),r=Math.max(Math.abs(x),Math.abs(z));
     if(tag.getX(i)===4){
       min=Math.min(min,r);max=Math.max(max,r);
       if(n.getY(i)>.9){
         assert.equal(previous[i*3],1);assert.equal(c.getX(i),0);assert.equal(c.getY(i),1);
         sides.add(Math.abs(x)>Math.abs(z)?Math.sign(x):2*Math.sign(z));
       }
     }else if(tag.getX(i)===2){
       assert.equal(c.getZ(i),previous[i*3+2]);assert.equal(c.getY(i),0);
     }else if(tag.getX(i)===0&&r>dims.gemShaftOuter&&r<2*dims.gemShaftOuter){
       inside++;
       for(let k=0;k<3;k++)assert.equal(c.array[i*3+k],previous[i*3+k]);
     }else if(r>3.1*dims.gemShaftOuter){
       outer++;assert.equal(c.getX(i),previous[i*3]);assert.equal(c.getY(i),previous[i*3+1]);
     }
   }
   assert.equal(sides.size,4);assert.ok(outer>0&&inside>0);
   const pitch=dims.grateBoxSpan/(2*Math.round(4/cell));
   assert.ok(min>dims.gemShaftOuter&&max-min>pitch&&max-min<pitch+.07);
   // Each side needs perpendicular dividers between the two perimeter ribs.
   const dividers=new Set();
   for(let i=0;i<tag.count;i+=36){
     if(tag.getX(i)!==4)continue;
     let x=0,z=0;
     for(let k=i;k<i+36;k++){x+=p.getX(k)/36;z+=p.getZ(k)/36}
     if(Math.abs(Math.max(Math.abs(x),Math.abs(z))-(max+min)/2)<pitch*.12)
       dividers.add(Math.abs(x)>Math.abs(z)?Math.sign(x):2*Math.sign(z));
   }
   assert.equal(dividers.size,4);
 }
});
