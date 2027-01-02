import test from "node:test";
import assert from "node:assert/strict";
import {grateJoints,snapPlacement} from "../grate-joints.js";
import {grateCornerSegments} from "../grate-appearance.js";
import {wholeCrossroadsLayout,closeWalkwayGaps,levelGrateFootprints,crossroadsLayout,snapCrossroadsGrates} from "../crossroads.js";
import {careerPropLayout} from "../career-preview.js";

const main={x:0,z:0,hx:6,hz:6,rotation:0};
const arm={x:0,z:10,hx:2,hz:4,rotation:0};
test("snap once, wrap both inside corners onto the main rim and release after manual movement",()=>{
  const p={...arm,z:10.35};
  assert.deepEqual(snapPlacement(p,[main]),{x:0,z:10});
  const [,joint]=grateJoints([main,arm]);
  assert.deepEqual(joint.turns,[2,0,2,0]);
  const marks=grateCornerSegments(2,4,joint.turns);
  assert.equal(marks.filter(([x,z])=>z< -4&&Math.abs(x)>2).length,2);
  assert.deepEqual(grateJoints([main,p])[1].turns,[0,0,0,0]);
  assert.equal(p.z,10.35);
  assert.deepEqual(snapPlacement({...p,z:11},[main]),{x:0,z:11});
});
test("straight joins lose their seam marks even across a quarter turn",()=>{
  const b={...main,hx:6,hz:4,rotation:Math.PI/2,x:10};
  const joints=grateJoints([main,b]);
  for(const j of joints)assert.equal(j.turns.filter(t=>t===3).length,2);
});
test("all eight Crossroads joins stay connected in play and preview, edited arms stay independent",()=>{
  const settings={mapSize:5,mapDepth:5,grateSize:1};
  const level={settings,models:wholeCrossroadsLayout(settings)};
  const panels=()=>levelGrateFootprints(level.models,settings).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
  const count=ps=>grateJoints(ps).flatMap(j=>j.turns).filter(Boolean).length;
  assert.equal(count(panels()),16);
  assert.equal(count(careerPropLayout(level).grates),16);
  const m=level.models[1],p=panels()[2];
  m.x+=.2*p.s;m.z+=.2*p.c;
  assert.ok(count(panels())<16);
  closeWalkwayGaps(level);
  assert.equal(count(panels()),16);
  m.jointEdited=true;m.x+=.2*p.s;m.z+=.2*p.c;
  const edited=structuredClone(m);
  closeWalkwayGaps(level);
  assert.deepEqual(m,edited);
});

import {straightGrate,squareGrateDefaults} from "../square-grate.js";

// Inspect the generated geometry, including the partial rim on the wider side.
test("a joined walkway continues the trap grid and restores its rim on detach",()=>{
  for(const cell of [1,1.5,3]){
    const settings={...squareGrateDefaults,grateDepth:1,grateSize:1,grateCellSize:cell};
    const parts=[true,false].map((drop,i)=>{
      const {scene,updateGrate}=straightGrate(settings,drop);
      const size=updateGrate(settings,i?[8,24]:[32,32],2,42,[1,1,1],true);
      const [dx,dz]=size.grateExtension;
      return {scene,updateGrate,drop,x:0,z:0,hx:3.6+dx,hz:3.6+dz,rotation:0};
    });
    const [main,walk]=parts;
    walk.z=main.hz+walk.hz;
    const doors=main.scene.dropLeaves.map(m=>m.position.toArray());
    const joints=grateJoints(parts);
    const positions=(p,name)=>p.scene.getObjectByName(name).geometry.attributes.position;
    const frameCount=positions(walk,'SquareFrame').count;
    parts.forEach((p,i)=>p.updateGrate.setJoint(joints[i]));
    assert.deepEqual(main.scene.dropLeaves.map(m=>m.position.toArray()),doors);
    function crossing(p,sign){
      const frame=positions(p,'SquareFrame'),grid=positions(p,'SquareGrid');
      for(let i=0;i<frame.count;i+=36){
        let x=0,z=0;
        for(let k=i;k<i+36;k++){x+=frame.getX(k)/36;z+=frame.getZ(k)/36}
        assert.ok(sign*z<p.hz-.2||Math.abs(x)>walk.hx-.001);
      }
      const xs=new Set();
      for(let i=0;i<grid.count;i++){
        const x=grid.getX(i);
        if(Math.abs(grid.getZ(i)-sign*p.hz)<1e-5&&Math.abs(x)<walk.hx-.2)xs.add(x.toFixed(5));
      }
      assert.ok(xs.size>=2);
      return [...xs].sort();
    }
    assert.deepEqual(crossing(main,1),crossing(walk,-1));
    walk.updateGrate.setJoint(null);
    assert.equal(positions(walk,'SquareFrame').count,frameCount);
  }
});

test("zero inner gap keeps all Crossroads junctions seamless through slider changes and legacy reload",async()=>{
  const {reflowLevelGrates}=await import("../crossroads.js");
  const {withCentralGemShaft}=await import("../gem-control.js");
  const {readFileSync}=await import("node:fs");
  const raw=JSON.parse(readFileSync(new URL("../levels/level-2.json",import.meta.url)));
  const legacySettings={...squareGrateDefaults,...raw.settings,grateSize:1,grateGap:.09};
  raw.models=[...raw.models.filter(m=>!m.key.includes("grate")),...snapCrossroadsGrates(crossroadsLayout(legacySettings),legacySettings)];
  const level=withCentralGemShaft({...raw,settings:{...squareGrateDefaults,...raw.settings,grateSize:1,grateGap:.09}});
  const panels=()=>levelGrateFootprints(level.models,level.settings).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
  const count=()=>grateJoints(panels()).flatMap(j=>j.sides).filter(Boolean).length;
  const original=level.models.map(m=>[m.x,m.z]);
  const shaft=level.models.find(m=>m.adjustment?.gemShaft);
  assert.equal(count(),16);
  for(const grateGap of [0,.5,.09,0]){
    const before={...level.settings};
    level.settings.grateGap=grateGap;
    reflowLevelGrates(level,before);
    assert.equal(count(),16, "all eight connections remain touching");
    assert.deepEqual([shaft.x,shaft.z],[0,0]);
    if(grateGap===.09)level.models.forEach((m,i)=>assert.ok(Math.hypot(m.x-original[i][0],m.z-original[i][1])<1e-7));
  }
  const saved=structuredClone(level.models);
  closeWalkwayGaps(level);assert.equal(count(),16);
  level.models.forEach((m,i)=>assert.ok(Math.hypot(m.x-saved[i].x,m.z-saved[i].z)<1e-7));
  // A legacy save contains the original .09 positions with the zero setting.
  level.models.forEach((m,i)=>{[m.x,m.z]=original[i]});
  assert.equal(count(),0);
  closeWalkwayGaps(level);assert.equal(count(),16);
  const parts=panels(),joints=grateJoints(parts);
  const center=parts.findIndex(p=>p.gemShaftHalf);
  const geometry=straightGrate({...level.settings,grateDepth:1},true);
  geometry.updateGrate({...level.settings,grateDepth:1},shaft.adjustment.cells,0,1202,[1,1,1],true,true);
  geometry.updateGrate.setJoint(joints[center]);
  const frame=geometry.scene.getObjectByName("SquareFrame").geometry.attributes.position;
  const {hx,hz}=parts[center];
  // No frame face is allowed across the middle of a joined side at zero.
  for(let i=0;i<frame.count;i+=36){
    let x=0,z=0;for(let k=i;k<i+36;k++){x+=frame.getX(k)/36;z+=frame.getZ(k)/36}
    if(Math.abs(Math.abs(x)-hx)<.1)assert.ok(Math.abs(z)>.1);
    if(Math.abs(Math.abs(z)-hz)<.1)assert.ok(Math.abs(x)>.1);
  }
});

test("a walkway can gain and remove trapdoors without changing its snapped footprint",async()=>{
  const {straightGrate,squareGrateDefaults}=await import("../square-grate.js");
  const settings={...squareGrateDefaults,grateDepth:1};
  const {scene,updateGrate}=straightGrate(settings,false,true);
  const set=count=>updateGrate(settings,[40,8],count,42,[1,1,1],true);
  const closed=set(undefined);
  const grid=scene.getObjectByName("SquareGrid");
  const original=grid.geometry.attributes.position.array.slice();
  assert.equal(closed.openingCount,0);
  const active=set(2);
  assert.equal(active.openingCount,2);
  assert.equal(scene.dropLeaves.length,2);
  assert.deepEqual(active.grateExtension,closed.grateExtension);
  assert.equal(set(0).openingCount,0);
  assert.equal(scene.dropLeaves.length,0);
  assert.deepEqual(grid.geometry.attributes.position.array,original);
});

test("a resized connector keeps both L joints, then detaches and snaps back on release",async()=>{
  const {reflowGrateContacts}=await import("../grate-joints.js");
  const before=[{...main,shaft:true},arm,{...main,z:16,hz:2}];
  const after=[before[0],{...arm,hz:6},before[2]];
  const positions=reflowGrateContacts(before,after);
  const panels=after.map((p,i)=>({...p,...positions[i]}));
  assert.deepEqual(grateJoints(panels)[1].turns,[2,2,2,2]);
  const walk=panels[1],others=[panels[0],panels[2]];
  walk.x=18;
  assert.deepEqual(grateJoints(panels)[1].turns,[0,0,0,0]);
  walk.x=.09;walk.z+=.32;
  Object.assign(walk,snapPlacement(walk,others));
  assert.deepEqual(grateJoints(panels)[1].turns,[2,2,2,2]);
  assert.equal(walk.x,0);
});

test("old generated walkways saved as edited recover a hairline seam",()=>{
  const settings={...squareGrateDefaults,mapSize:5,mapDepth:5,grateSize:1};
  const level={settings,models:wholeCrossroadsLayout(settings)};
  const parts=()=>levelGrateFootprints(level.models,settings).map(p=>({...p,rotation:Math.atan2(p.s,p.c)}));
  const count=()=>grateJoints(parts()).flatMap(j=>j.sides).filter(Boolean).length;
  const p=parts()[2],m=level.models[1];
  m.jointEdited=true;m.x+=.1*p.s;m.z+=.1*p.c;
  assert.ok(count()<16);
  closeWalkwayGaps(level);
  assert.equal(count(),16);
});

test("offset T entrances recover both outward straps without dragging a loose island",async()=>{
  const {reflowGrateContacts}=await import("../grate-joints.js");
  const walkway={...arm,edited:true,x:1.2,z:10.1};
  const island={...arm,edited:true,x:9.8,z:10.08};
  const parts=[main,walkway,island];
  const restored=reflowGrateContacts(parts,parts,{repair:true});
  const joined=parts.map((p,i)=>({...p,...restored[i]}));
  assert.equal(joined[1].x,1.2);
  assert.equal(joined[1].z,10);
  assert.deepEqual(grateJoints(joined)[1].turns,[2,0,2,0]);
  assert.deepEqual(joined[2],island);
});

test("Gem Rush and campaign close a short bridge at the crossbar and leave the original save alone",async()=>{
  const {gemArenaLayout}=await import("../gem-control.js");
  const settings={...squareGrateDefaults,mapSize:5,mapDepth:5,grateSize:1,grateGap:0};
  const models=wholeCrossroadsLayout(settings);
  const bar=models[0],walk=models[1],angle=2*Math.asin(walk.adjustment.rotation[1]);
  walk.jointEdited=true;
  bar.z-=.38*Math.cos(angle);bar.x-=.38*Math.sin(angle);
  const original=structuredClone(models);
  const turns=records=>careerPropLayout({models:records,settings}).grates[1].turns;
  assert.deepEqual(turns(models),[0,2,0,2]);
  assert.deepEqual(turns(gemArenaLayout(models,settings).placements),[2,2,2,2]);
  assert.deepEqual(models,original);
  closeWalkwayGaps({models,settings});
  assert.deepEqual(turns(models),[2,2,2,2]);
});
