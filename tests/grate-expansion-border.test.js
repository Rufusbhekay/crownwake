import test from "node:test";
import assert from "node:assert/strict";
import {grateLayoutSpec} from "../blueprint-transforms.js";
import {straightGrate,squareGrateDefaults,panelSize,layoutPanelSize} from "../square-grate.js";
const s={...squareGrateDefaults,grateSize:1,grateDepth:1,grateBoxSize:8};
const near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
test("layout adds 20 percent more cells per unit of growth, retaining the original baseline and complete bays",()=>{
 const adj={boxSnap:true,cells:[80,40],layoutSize:1};
 assert.deepEqual(grateLayoutSpec(s,adj).cells,[80,40]);
 const spec=grateLayoutSpec({...s,grateSize:2},adj);
 assert.deepEqual(spec.cells,[176,88]);
 for(let i=0;i<2;i++)near((spec.cells[i]-adj.cells[i])/adj.cells[i],1.2);
 assert.ok(spec.cells.every(n=>n%8===0));
});
function visibleLattice(scene){
 let x=0,z=0;
 for(const mesh of scene.children){
  if(!mesh.isMesh||!mesh.visible)continue;
  const p=mesh.geometry.attributes.position,d=mesh.geometry.attributes.grateDetailWidth;
  if(!p||!d)continue;
  for(let i=0;i<p.count;i++)if(d.getX(i)>0){
   x=Math.max(x,Math.abs(p.getX(i)+mesh.position.x));
   z=Math.max(z,Math.abs(p.getZ(i)+mesh.position.z));
  }
 }
 return [x,z];
}
test("expanded stand-alone narrow pads and framed trapdoors fill the border with square lattice cells",()=>{
 for(const [fw,gap] of [[.32,.09],[.65,0],[.65,.25]])for(const drop of [false,true]){
  const settings={...s,grateFrameWidth:fw,grateGap:gap};
  const baseline=panelSize(fw,gap,24,8,true,8),adj={boxSnap:true,cells:[24,8],layoutSize:1,layoutFootprint:[baseline.hx,baseline.hz],layoutPitch:baseline.step};
  const g=straightGrate(settings,drop,!drop);
  for(const factor of [.65,1,1.1,1.25,1.5,1.75,2.1,2.75,3]){
   const current={...settings,grateSize:factor},layout=grateLayoutSpec(current,adj);
   const p=layoutPanelSize(fw,gap,...layout.cells,true,8,layout);
   const d=g.updateGrate(current,layout.cells,drop?1:0,1202,[1,1,1],true,false,layout);
   near(3.6+d.grateExtension[0],baseline.hx*factor);near(3.6+d.grateExtension[1],baseline.hz*factor);
   assert.ok(d.boxColumns>=1&&d.boxRows>=1&&d.wholeBoxes);
   const visible=visibleLattice(g.scene);
   // Full fine-grid perimeter cells replace wide solid shoulders. At most
   // the selected rim, gap, and one fine-cell remainder may remain.
   for(let i=0;i<2;i++){
    const half=i?p.hz:p.hx,limit=fw*.16+gap+p.step*1.5+.025;
    assert.ok(half-d.latticeHalf[i]<=limit,`solid border grew on ${i} at ${factor}: ${half-d.latticeHalf[i]} > ${limit}`);
    near(visible[i],d.latticeHalf[i],p.step*.2+.015);
   }
  }
 }
});
