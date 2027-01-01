import {hingedGrate} from "../hinged-grate.js";
import {DROP_GRATE_KEY} from "../blueprint-transforms.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../vendor/three.module.js";
import {floorCutouts} from "../grate-floor.js";
import {straightGrate,squareGrateParts,squareGrateDefaults} from "../square-grate.js";
import {GRATE_KEY,STRAIGHT_GRATE_KEY,readAdjustment,applyModelTransform} from "../blueprint-transforms.js";

function fixture(){
  const base=new THREE.PlaneGeometry(18,18).rotateX(-Math.PI/2);
  const tiles=[[-9,-9],[-9,9],[9,-9],[9,9]].map(([x,z])=>{
    const tile=new THREE.Mesh(base);
    tile.position.set(x,.01,z);
    tile.updateMatrixWorld();
    return tile;
  });
  const cuts=floorCutouts(base,tiles);
  const sample=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObjects(tiles)[0];
  const update=models=>{cuts.invalidate();cuts.sync(models)};
  return {base,tiles,cuts,update,sample};
}
function grate(x,z,size=1,angle=0,key=GRATE_KEY){
  const model=new THREE.Group(),pivot=new THREE.Group(),visual=new THREE.Group();
  model.position.set(x,.015,z);
  model.userData={placedModelKey:key,visual,adjustment:{
    rotation:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle).toArray()
  }};
  model.add(pivot);pivot.add(visual);visual.add(new THREE.Mesh(new THREE.BoxGeometry(7.2,.32,7.2)));
  applyModelTransform(model,{grateSize:size,grateDepth:1});
  return model;
}

test("straight grate keeps square corners and open cells when extended",()=>{
  const {update,sample}=fixture();
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings);
  const g=grate(0,0,1,0,STRAIGHT_GRATE_KEY),data=g.userData;
  data.visual.clear().add(scene);
  data.updateGrate=updateGrate;
  data.adjustment.cells=[36,12];
  applyModelTransform(g,settings);
  update([g]);
  const [dx,dz]=data.grateExtension;
  assert.ok(!sample(3.55+dx,3.55+dz));
  assert.ok(sample(3.61+dx,0));
  for(let x=0;x<36;x++)for(let z=0;z<12;z++){
    const p=new THREE.Vector3((x-17.5)*data.gratePitch,1,(z-5.5)*data.gratePitch);
    assert.equal(new THREE.Raycaster(p,new THREE.Vector3(0,-1,0)).intersectObject(scene).length,0);
    assert.ok(!sample(p.x,p.z));
  }
});

test("a retired grate in an old layout cannot leave a floor opening",()=>{
  const {update,sample}=fixture();
  update([grate(0,0,1,0,"builtin:octagonal-grate")]);
  assert.ok(sample(0,0));
});

test("a rotated grate cuts every floor tile it straddles and preserves the grid UVs",()=>{
  const {base,tiles,update,sample}=fixture(),g=grate(-.45,.21,1,Math.PI/5);
  const uv=sample(5,6).uv;
  update([g]);
  assert.ok(tiles.every(t=>t.geometry!==base));
  assert.ok(uv.distanceTo(sample(5,6).uv)<1e-6);
  for(let i=0;i<24;i++)for(let j=0;j<24;j++){
    const p=g.userData.visual.localToWorld(new THREE.Vector3((i-11.5)*6.856/24,0,(j-11.5)*6.856/24));
    assert.equal(sample(p.x,p.z),undefined);
  }
  const corner=g.userData.visual.localToWorld(new THREE.Vector3(3.59,0,3.59));
  assert.ok(sample(corner.x,corner.z));
});

test("overlaps, dragging, tile reuse and deleting grates restore the right floor",()=>{
  const {base,tiles,cuts,update,sample}=fixture();
  const a=grate(4,5),b=grate(8,5);
  update([a,b]);
  assert.equal(tiles.filter(t=>t.geometry!==base).length,1);
  assert.ok(!sample(2,5)&&!sample(6,5)&&!sample(10,5));
  const geo=tiles[3].geometry;
  update([a,b]);assert.equal(tiles[3].geometry,geo);
  a.position.x=-6;
  update([a,b]);
  assert.ok(sample(2,5)&&!sample(-6,5)&&!sample(6,5));
  cuts.release(tiles[3]);assert.equal(tiles[3].geometry,base);
  update([a]);assert.ok(sample(6,5));
  update([]);assert.ok(tiles.every(t=>t.geometry===base));
});

test("a grate can cover an entire streamed tile, then shrink to one cell",()=>{
  const {update,sample}=fixture();
  const g=grate(9,9,4);
  update([g]);assert.ok(!sample(1,1)&&!sample(17,17));
  applyModelTransform(g,{grateSize:.25,grateDepth:.5});
  update([g]);assert.ok(sample(8,8)&&!sample(9,9)&&sample(10,10));
});

test("the floor meets the square rim directly without an exterior channel",()=>{
  const {update,sample}=fixture();
  update([grate(0,0)]);
  for(const x of [3.61,3.65,3.8]){
    assert.ok(Math.abs(sample(x,.5).point.y-.01)<1e-6);
  }
  assert.ok(!sample(3.4,.5));
  update([]);
  assert.ok(sample(3.4,.5));
});

test("extending the square grate cuts only the extended axis",()=>{
  const {update,sample}=fixture(),g=grate(0,0);
  g.userData.grateExtension=[3,0];
  update([g]);
  assert.ok(!sample(5,0)&&sample(0,5));
  update([]);
  assert.ok(sample(5,0));
});

test("grid size changes the straight grate openings without moving the frame",()=>{
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings);
  const g=grate(0,0,1,0,STRAIGHT_GRATE_KEY),d=g.userData;
  d.visual.clear().add(scene);
  d.updateGrate=updateGrate;
  for(const cells of [[24,24],[36,12]]){
    d.adjustment.cells=cells;
    applyModelTransform(g,settings);
    const frame=scene.getObjectByName("SquareFrame"),grid=scene.getObjectByName("SquareGrid");
    const original=frame.geometry.attributes.position.array.slice(),pitch=d.gratePitch;
    for(const grateCellSize of [2,4,1]){
      applyModelTransform(g,{...settings,grateCellSize});
      assert.equal(d.gratePitch,pitch);
      assert.deepEqual(frame.geometry.attributes.position.array,original);
      assert.equal(grid.geometry.attributes.position.count,36*(4+cells[0]/grateCellSize+cells[1]/grateCellSize-2+(grateCellSize===1?4:0)));
    }
  }
});

test("rounded grid fits complete cells and restores the original template",()=>{
  const root=new THREE.Group(),frame=new THREE.Group(),grid=new THREE.Group();
  frame.name="SquareFrame";grid.name="SquareGrid";root.add(frame,grid);
  for(let i=0;i<3;i++)grid.add(new THREE.Mesh(new THREE.BufferGeometry()));
  const original=grid.children.map(m=>m.geometry);
  const update=squareGrateParts(root);
  const settings={...squareGrateDefaults,grateDepth:1};
  const before=update(settings);
  update({...settings,grateFrameWidth:0});
  assert.equal(frame.visible,false);
  assert.ok(Math.abs(grid.scale.x*3.19-3.6)<1e-6);
  assert.deepEqual(update(settings),before);
  assert.equal(frame.visible,true);
  for(const grateCellSize of [2,4]){
    assert.deepEqual(update({...settings,grateCellSize}),before);
    const count=grid.children.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
    assert.equal(count,44*6*6+2*(24/grateCellSize-1)*6*6);
  }
  update(settings);
  grid.children.forEach((m,i)=>assert.equal(m.geometry,original[i]));
});

test("drop grate uses a square floor cut and moving straight ribs after resizing",()=>{
  const {update,sample}=fixture();
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const g=grate(0,0,1,0,DROP_GRATE_KEY),data=g.userData;
  data.visual.clear().add(scene);
  data.hinge=hingedGrate(g,scene,true);
  data.updateGrate=updateGrate;
  for(const cells of [[24,24],[36,12]]){
    data.adjustment.cells=cells;
    applyModelTransform(g,settings);
    update([g]);
    const [dx,dz]=data.grateExtension;
    assert.ok(!sample(3.55+dx,3.55+dz));
    const leaf=scene.getObjectByName("GateRight");
    const x=leaf.position.x,z=leaf.userData.centerZ;
    const hit=()=>new THREE.Raycaster(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0)).intersectObject(scene).length;
    g.updateMatrixWorld(true);
    assert.ok(hit());
    const fallen=[];
    data.hinge.step(4,[x,0].map(x=>({position:{x,z},userData:{alive:true}})),[],true,s=>fallen.push(s.position.x));
    g.updateMatrixWorld(true);
    assert.equal(hit(),0);
    assert.deepEqual(fallen,[x]);
    data.hinge.step(0,[],[],false);
  }
});

test("Drop Grate size and saved stretch rebuild ribs without stretching the mesh",()=>{
  const settings={...squareGrateDefaults,grateCellSize:1.7,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const g=grate(0,0,1,0,DROP_GRATE_KEY),data=g.userData;
  data.visual.clear().add(scene);
  data.hinge=hingedGrate(g,scene,true);
  data.updateGrate=updateGrate;
  const measure=()=>{
    applyModelTransform(g,settings);
    assert.deepEqual(data.visual.scale.toArray(),[1,1,1]);
    const pos=scene.getObjectByName("SquareGrid").geometry.attributes.position;
    const xs=new Set();
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)+.024)<1e-5)xs.add(pos.getX(i));
    const edges=[...xs].sort((a,b)=>a-b);
    return [edges.length,edges[1]-edges[0],edges[2]-edges[0]];
  };
  const before=measure();
  settings.grateSize=2;
  const after=measure();
  assert.ok(after[0]>before[0]);
  for(const i of [1,2])assert.ok(Math.abs(before[i]-after[i])<1e-5);
  assert.deepEqual(data.dropCells,[48,48]);
  data.adjustment=readAdjustment({cells:[49,48],cellReferenceSize:2});
  const x=data.grateExtension[0];
  measure();
  assert.deepEqual(data.dropCells,[49,48]);
  assert.ok(Math.abs(data.grateExtension[0]-x-data.gratePitch/2)<1e-6);
  data.adjustment={scale:[1.5,1,.5]};
  measure();
  assert.deepEqual(data.dropCells,[72,24]);
});

test("drain leaves clear the fixed rim and only the inner opening drops soldiers",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const hinge=hingedGrate(scene,scene,true);
  for(const cells of [[24,24],[36,12],[6,6]]){
    const dims=updateGrate(settings,cells);
    const boundary=dims.grateBoxSpan/2;
    for(const name of ["GateLeft","GateRight"]){
      const leaf=scene.getObjectByName(name),cx=leaf.position.x;
      const {halfX,halfZ,centerZ}=leaf.userData;
      const rim={position:{x:cx,z:centerZ+halfZ+.01},userData:{alive:true}};
      const inside={position:{x:cx,z:centerZ},userData:{alive:true}};
      const lost=[];
      hinge.step(0,[],[],false);
      for(let i=0;i<11;i++){
        hinge.pose(i/10);
        scene.updateMatrixWorld(true);
        const bounds=new THREE.Box3().setFromObject(leaf,true);
        assert.ok(bounds.min.x>=cx-boundary-1e-6&&bounds.max.x<=cx+boundary+1e-6);
        assert.ok(bounds.min.z>=centerZ-boundary-1e-6&&bounds.max.z<=centerZ+boundary+1e-6);
      }
      const ray=new THREE.Raycaster(new THREE.Vector3(cx,1,centerZ+boundary-.003),new THREE.Vector3(0,-1,0));
      hinge.pose(0);
      scene.updateMatrixWorld(true);
      assert.ok(ray.intersectObject(leaf).length);
      hinge.step(4,[rim,inside],[],true,s=>lost.push(s));
      assert.deepEqual(lost,[inside]);
      assert.equal(scene.getObjectByName("DrainWell"),undefined);
    }
  }
});

test("expansion adds repeatable fixed-size hatches and updates active fall zones",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const hinge=hingedGrate(scene,scene,true);
  const layout=(nx,nz)=>{
    updateGrate(settings,[nx,nz]);
    return scene.dropLeaves.map(l=>[l.position.x,l.userData.centerZ,l.userData.halfX,l.userData.halfZ]);
  };
  const base=layout(24,24);
  assert.equal(base.length,2);
  assert.ok(layout(48,24).length>2);
  assert.ok(layout(24,48).length>2);
  const wide=layout(48,48);
  for(const [i,[x,z,w,d]] of wide.entries()){
    assert.deepEqual([w,d],base[0].slice(2));
    for(const [a,b] of wide.slice(0,i))assert.ok(Math.abs(x-a)>2*w||Math.abs(z-b)>2*d);
  }
  const units=wide.map(([x,z])=>({position:{x,z},userData:{alive:true}}));
  const check=()=>{
    const lost=[];
    hinge.step(0,[],[],false);
    hinge.step(4,units,[],true,u=>lost.push(u));
    assert.equal(scene.dropLeaves.filter(l=>l.rotation.x< -1).length,lost.length);
    return lost.length;
  };
  assert.equal(check(),wide.length);
  assert.deepEqual(layout(24,24),base);
  // Even division counts put the origin on a rail. Old centres now lie on rails.
  assert.equal(check(),0);
  for(const [x,z] of base)units.push({position:{x,z},userData:{alive:true}});
  assert.equal(check(),2);
  assert.deepEqual(layout(48,48),wide);
});

test("drop openings span whole divisions with equal fixed and moving borders",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  for(const cells of [[24,24],[48,48],[37,28]]){
    const pitch=updateGrate(settings,cells).gratePitch*8;
    const grid=scene.getObjectByName("SquareGrid").geometry.attributes.position;
    const width=(pos,axis)=>{
      const values=Array.from({length:36},(_,i)=>pos[axis](i));
      return Math.max(...values)-Math.min(...values);
    };
    const fixed=width(grid,"getX"),settingsRatio=3.19/3.5;
    for(const leaf of scene.dropLeaves){
      const rail=width(leaf.geometry.attributes.position,"getZ");
      assert.ok(Math.abs(fixed-rail)<1e-6);
      for(const [i,centre] of [leaf.position.x,leaf.userData.centerZ].entries()){
        const line=centre/pitch+Math.floor(cells[i]/8)/2-.5;
        assert.ok(Math.abs(line-Math.round(line))<1e-6);
        assert.ok(Math.abs(2*leaf.userData[i?"halfZ":"halfX"]+.088*settingsRatio-pitch)<1e-6);
      }
    }
  }
});

test("grate overrides are independent, reversible and bounded by full divisions",()=>{
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const make=()=>{
    const g=grate(0,0,1,0,DROP_GRATE_KEY),d=g.userData;
    const {scene,updateGrate}=straightGrate(settings,true);
    d.visual.clear().add(scene);
    d.hinge=hingedGrate(g,scene,true);
    d.updateGrate=updateGrate;
    applyModelTransform(g,settings);
    return g;
  };
  const a=make(),b=make(),d=a.userData;
  assert.equal(d.maxOpenings,6);
  for(const n of [0,1,5,9]){
    d.adjustment=readAdjustment(JSON.parse(JSON.stringify({openings:n})));
    applyModelTransform(a,settings);
    assert.equal(d.openingCount,Math.min(n,6));
    assert.equal(b.userData.openingCount,2);
    d.hinge.step(4,[],[],true);
  }
  d.adjustment={cells:[48,48],openings:9};
  applyModelTransform(a,settings);
  assert.equal(d.openingCount,9);
  delete d.adjustment.openings;
  applyModelTransform(a,settings);
  assert.equal(d.openingCount,d.autoOpenings);
  assert.equal(d.visual.getObjectByName("Caution"),undefined);
  assert.equal(readAdjustment({openings:-2}).openings,undefined);
});

test("box edge thickness scales fixed and hinged rails without moving the grid, frame or triggers",()=>{
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const g=grate(0,0,1,0,DROP_GRATE_KEY),d=g.userData;
  d.visual.clear().add(scene);
  d.updateGrate=updateGrate;
  d.adjustment={cells:[24,24],openings:1};
  applyModelTransform(g,settings);
  const frame=()=>scene.getObjectByName("SquareFrame").geometry.attributes.position.array.slice(0,4*36*3); // outer rim only
  const original=frame().slice(),leaf=scene.dropLeaves[0],bounds=leaf.userData.halfX;
  const width=(mesh,index,axis)=>{
    const a=mesh.geometry.attributes.position;
    const coords=Array.from({length:36},(_,i)=>a[axis](index*36+i));
    return Math.max(...coords)-Math.min(...coords);
  };
  const rail=width(leaf,0,"getZ"),pitch=d.gratePitch;
  for(const factor of [.25,2.5,1]){
    applyModelTransform(g,{...settings,grateBoxEdgeThickness:factor});
    assert.deepEqual(frame(),original);
    assert.equal(d.gratePitch,pitch);
    assert.equal(leaf.userData.halfX,bounds);
    assert.ok(Math.abs(width(leaf,0,"getZ")-rail*factor)<1e-6);
    assert.ok(Math.abs(width(scene.getObjectByName("SquareGrid"),4,"getZ")-rail*factor)<1e-6);
    assert.ok(Math.abs(width(leaf,4,"getX")-.023*3.19/3.5)<1e-6);
  }
});

test("box size, fine spacing and saved random locations work independently",()=>{
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const g=grate(0,0,1,0,DROP_GRATE_KEY),d=g.userData;
  d.visual.clear().add(scene);
  d.hinge=hingedGrate(g,scene,true);
  d.updateGrate=updateGrate;
  const saved={cells:[24,32],openings:2,openingSeed:439};
  d.adjustment=readAdjustment(JSON.parse(JSON.stringify(saved)));
  applyModelTransform(g,settings);
  assert.deepEqual([d.boxColumns,d.boxRows],[3,4]);
  const original=d.openingLayout;
  const [a,b]=scene.dropLeaves;
  assert.notEqual(a.position.x,b.position.x);
  assert.notEqual(a.userData.centerZ,b.userData.centerZ);
  const width=a.userData.halfX;
  applyModelTransform(g,{...settings,grateCellSize:2});
  assert.equal(d.openingLayout,original);
  assert.equal(a.userData.halfX,width);
  applyModelTransform(g,{...settings,grateBoxSize:4});
  assert.deepEqual([d.boxColumns,d.boxRows],[6,8]);
  assert.ok(a.userData.halfX<width);
  d.adjustment.openingSeed=57;
  applyModelTransform(g,settings);
  assert.notEqual(d.openingLayout,original);
  d.adjustment=readAdjustment(saved);
  applyModelTransform(g,settings);
  assert.equal(d.openingLayout,original);
  assert.equal(d.openingCount,2);
});

test("three traps on thirty bays cover different rows and columns",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  for(const seed of [0,1,13,42,359,1538,101010]){
    const {gratePitch}=updateGrate(settings,[48,40],3,seed);
    const points=scene.dropLeaves.map(l=>[l.position.x,l.userData.centerZ].map(v=>v/(8*gratePitch)));
    for(const k of [0,1])assert.equal(new Set(points.map(p=>p[k])).size,3);
    const [a,b,c]=points;
    assert.ok(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))>.1);
    for(const p of points)for(const q of points)if(p!==q)assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])>=1.99);
  }
});

test("shared grate seams have two panel edges and no centre divider on either axis",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  for(const cell of [1,1.7,3]){
    const span=updateGrate({...settings,grateCellSize:cell},[32,32],3,10).gratePitch*8;
    scene.updateMatrixWorld(true);
    for(const swap of [false,true]){
      const hit=x=>new THREE.Raycaster(new THREE.Vector3(swap?span*.37:x,1,swap?x:span*.37),
        new THREE.Vector3(0,-1,0)).intersectObject(scene,true).some(hit=>hit.point.y>scene.getObjectByName("SquareGrid").position.y-.015);
      for(const seam of [-span,0,span]){
        for(const delta of [-.008,-.001,.001,.008])assert.ok(hit(seam+delta));
        assert.ok(!hit(seam-.02)&&!hit(seam+.02));
      }
    }
  }
});

test("only the outer grate frame changes colour before and after stretching",()=>{
  const values={...squareGrateDefaults,grateDepth:1,grateColor:0x0000ff,grateEdgeColor:0xff0000,grateGapColor:0};
  const {scene,updateGrate,tintGrate}=straightGrate(values,true);
  for(const cells of [[24,24],[48,40]]){
    updateGrate(values,cells);
    for(const mesh of scene.children){
      const colors=mesh.geometry.attributes.color;
      assert.equal(colors.getX(0),Number(mesh.name==="SquareFrame"));
      if(mesh.name!=="SquareFrame")assert.equal(colors.getZ(colors.count-1),1);
    }
    tintGrate({...values,grateEdgeColor:0x00ff00});
    for(const mesh of scene.children){
      const colors=mesh.geometry.attributes.color;
      const outer=mesh.name==="SquareFrame";
      for(let i=0;i<colors.count;i++){
        const {position,normal,gapSurface}=mesh.geometry.attributes;
        if(gapSurface.getX(i)){assert.deepEqual([colors.getX(i),colors.getY(i),colors.getZ(i)],[0,0,0]);continue}
        const shoulder=outer&&normal.getY(i)>.9&&position.getY(i)<0;
        assert.equal(colors.getY(i),shoulder?Math.fround(.32):Number(outer));
        assert.equal(colors.getZ(i),Number(!outer));
      }
    }
  }
});

test("zero width removes only the outer frame and restores the saved gap when raised",()=>{
  for(const drop of [false,true]){
    const settings={...squareGrateDefaults,grateDepth:1,grateGap:.35};
    const {scene,updateGrate}=straightGrate(settings,drop);
    const frame=scene.getObjectByName("SquareFrame"),grid=scene.getObjectByName("SquareGrid");
    const before=updateGrate(settings,[36,24]);
    const zero=updateGrate({...settings,grateFrameWidth:0},[36,24]);
    assert.equal(frame.visible,false);
    assert.equal(frame.geometry.attributes.position.count,0);
    assert.ok(grid.geometry.attributes.position.count>0);
    assert.equal(zero.openingCount,before.openingCount);
    grid.geometry.computeBoundingBox();
    assert.ok(Math.abs(grid.geometry.boundingBox.max.x-3.6-zero.grateExtension[0])<1e-5);
    assert.deepEqual(updateGrate(settings,[36,24]),before);
    assert.ok(frame.visible&&frame.geometry.attributes.position.count>0);
  }
});

test("grid and hinged bays sit just below the flush surround and reset without a frame",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  for(const drop of [true,false]){
    const {scene,updateGrate}=straightGrate(settings,drop);
    const grid=scene.getObjectByName("SquareGrid"),frame=scene.getObjectByName("SquareFrame");
    updateGrate(settings,[48,32]);
    assert.equal(new THREE.Box3().setFromObject(frame).max.y,0);
    assert.ok(grid.position.y<0);
    const inset=grid.position.y,hinges=scene.dropLeaves?.map(m=>m.position.y)??[];
    updateGrate({...settings,grateFrameWidth:0},[48,32]);
    assert.ok(grid.position.y===0);
    scene.dropLeaves?.forEach((m,i)=>assert.ok(Math.abs(hinges[i]-m.position.y-inset)<1e-6));
  }
});

test("the last complete bay ends at the slider gap without protruding ribs",()=>{
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,true);
  const grid=scene.getObjectByName("SquareGrid"),frame=scene.getObjectByName("SquareFrame");
  for(const grateGap of [0,.09,.3,.5])for(const grateBoxEdgeThickness of [.25,1,2.5]){
    const info=updateGrate({...settings,grateGap,grateBoxEdgeThickness},[40,24]);
    scene.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(grid);
    for(const axis of ["x","z"])for(const sign of [-1,1]){
      const end=info.grateBoxSpan*(axis==="x"?info.boxColumns:info.boxRows)/2;
      const edge=bounds.max[axis];
      assert.ok(edge-end<.03);
      const probe=offset=>{
        const p=new THREE.Vector3(0,1,0);
        p[axis]=sign*(edge+offset);
        return new THREE.Raycaster(p,new THREE.Vector3(0,-1,0)).intersectObject(scene,true)[0];
      };
      if(grateGap){
        const hit=probe(grateGap/2);
        assert.equal(hit.object,frame);
        assert.ok(hit.point.y<-.2);
      }
      assert.ok(probe(grateGap+.005).point.y>-.04);
    }
  }
});

test("only the thin flush rim is bright above the recessed seat",()=>{
  for(const drop of [true,false])for(const depth of [.1,.48,2]){
    const {scene}=straightGrate({...squareGrateDefaults,grateDepth:1,grateFrameDepth:depth},drop);
    if(!drop){
      const grid=scene.getObjectByName("SquareGrid").geometry.attributes;
      for(let i=0;i<grid.position.count;i++)if(grid.normal.getY(i)>.9&&grid.position.getY(i)===0)assert.ok(grid.color.getX(i)<.4);
    }
    const {position,normal,color}=scene.getObjectByName("SquareFrame").geometry.attributes;
    let bright=0,shadow=0;
    for(let i=0;i<position.count;i++){
      if(normal.getY(i)<.9)continue;
      if(position.getY(i)===0){assert.ok(color.getX(i)>1);bright++}
      else{assert.ok(color.getX(i)<.4);shadow++}
    }
    assert.equal(bright,24);
    assert.ok(shadow>0);
  }
});

test("inner gap tint changes only the recessed seam of fixed and drop grates",()=>{
  for(const drop of [false,true]){
    const values={...squareGrateDefaults,grateDepth:1,grateGap:.35,grateColor:0x0000ff,grateEdgeColor:0xff0000,grateGapColor:0};
    const {scene,updateGrate,tintGrate}=straightGrate(values,drop);
    for(const cells of [[24,24],[48,32]]){
      updateGrate(values,cells);tintGrate(values);
      const before=scene.children.map(m=>({geo:m.geometry,colour:m.geometry.attributes.color.array.slice()}));
      tintGrate({...values,grateGapColor:0x00ff00});
      let gapCount=0;
      scene.children.forEach((m,j)=>{
        assert.equal(m.geometry,before[j].geo);
        const {color,gapSurface}=m.geometry.attributes;
        for(let i=0;i<color.count;i++){
          const rgb=[color.getX(i),color.getY(i),color.getZ(i)];
          if(gapSurface.getX(i)){
            assert.equal(m.name,"SquareFrame");
            assert.deepEqual(rgb,[0,1,0]);gapCount++;
          }else assert.deepEqual(rgb,Array.from(before[j].colour.slice(i*3,i*3+3)));
        }
      });
      assert.ok(gapCount>0);
    }
    for(const opts of [{grateGap:0},{grateFrameWidth:0}]){
      updateGrate({...values,...opts},[48,32]);
      assert.ok(scene.children.every(m=>!m.geometry.attributes.gapSurface.array.some(Boolean)));
    }
    updateGrate({...values,grateGapColor:0x00ff00},[48,32]);
    const {color,gapSurface}=scene.getObjectByName("SquareFrame").geometry.attributes;
    assert.ok(gapSurface.array.some(Boolean));
    for(let i=0;i<color.count;i++)if(gapSurface.getX(i))assert.equal(color.getY(i),1);
  }
});

test("shared walls disappear only across the contact and return on separation",async()=>{
  const {grateJoints}=await import("../grate-joints.js");
  const {tiles,update}=fixture();
  for(const angle of [0,Math.PI/5,Math.PI/2,Math.PI]){
    const c=Math.cos(angle),s=Math.sin(angle);
    const point=(x,z)=>new THREE.Vector3(c*x+s*z,-.2,c*z-s*x);
    const a=grate(0,0,1,angle,STRAIGHT_GRATE_KEY);
    const b=grate(0,0,.5,angle,STRAIGHT_GRATE_KEY);
    function move(x,z){
      b.position.set(c*x+s*z,.015,c*z-s*x);
      const models=[a,b];
      const joints=grateJoints(models.map((m,i)=>({x:m.position.x,z:m.position.z,
        rotation:angle,hx:i?1.8:3.6,hz:i?1.8:3.6})));
      joints.forEach(({sides,contacts},i)=>{
        Object.assign(models[i].userData,{joinedSides:sides,joinedContacts:contacts});
      });
      update(models);
    }
    const wall=x=>new THREE.Raycaster(point(x,3),new THREE.Vector3(s,0,c),0,1)
      .intersectObjects(tiles,true).length>0;
    move(0,5.4);
    assert.equal(wall(.4),false);
    assert.equal(wall(2.4),true);
    move(1,5.4);
    assert.equal(wall(2.4),false);
    assert.equal(wall(-1.4),true);
    move(1,6.5);
    assert.equal(wall(.4),true);
  }
});

test("master grate height scales fixed and moving grate thickness without shifting the surface or changing the lattice",()=>{
  const settings={...squareGrateDefaults,grateDepth:1,grateSize:1,grateHeight:1};
  for(const key of [DROP_GRATE_KEY,"builtin:fixed-grate",STRAIGHT_GRATE_KEY,GRATE_KEY]){
    const model=grate(1,2,1,Math.PI/4,key),data=model.userData;
    if(key!==GRATE_KEY){
      const {scene,updateGrate,hinge}=straightGrate(settings,key===DROP_GRATE_KEY);
      data.visual.clear().add(scene);data.updateGrate=updateGrate;
      if(hinge)data.hinge=hinge;
      data.adjustment.cells=[24,16];data.adjustment.boxSnap=true;
    }
    applyModelTransform(model,settings);
    const size=data.visualSize.clone(),pitch=data.gratePitch;
    for(const height of [.1,3,1]){
      applyModelTransform(model,{...settings,grateHeight:height});
      assert.ok(Math.abs(data.visualSize.y-size.y*height)<1e-5,key);
      assert.ok(Math.abs(data.visualSize.x-size.x)<1e-5,key);
      assert.ok(Math.abs(data.visualSize.z-size.z)<1e-5,key);
      assert.equal(data.gratePitch,pitch);
      assert.ok(Math.abs(new THREE.Box3().setFromObject(model,true).max.y-model.position.y)<1e-5,key);
    }
  }
});
