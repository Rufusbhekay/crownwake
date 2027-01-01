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
