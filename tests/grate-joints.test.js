import test from "node:test";
import assert from "node:assert/strict";
import {grateJoints,snapPlacement} from "../grate-joints.js";
import {grateCornerSegments} from "../grate-appearance.js";
import {wholeCrossroadsLayout,closeWalkwayGaps,levelGrateFootprints} from "../crossroads.js";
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
