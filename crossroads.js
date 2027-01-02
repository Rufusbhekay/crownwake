import {reflowGrateContacts,grateJoints} from "./grate-joints.js?v=5e2e90cdd664";
import {arenaOrigin,battlefieldCorners,mapBounds} from "./map-window.js?v=5e53faee3176";
import {FIXED_GRATE_KEY,DROP_GRATE_KEY,STRAIGHT_GRATE_KEY,isGrate,grateCells,readAdjustment,grateBoxUnits,snapGrateCount,snappedGrateCells,seedGrateLayout,grateLayoutSpec,clearGrateLayoutReference} from "./blueprint-transforms.js?v=3512bae4e977";
import {panelSize,layoutPanelSize,squareGrateDefaults} from "./square-grate.js?v=cd9fcd432efb";
import {onGrate,pickupGrates} from "./grate-pickups.js?v=7f12c8c6b4d9";

// Level 2 geometry, normalized to the playable floor. Existing Level 1
// and non-grate placements are never edited.
export const CROSSROADS_VERSION="crossroads-v3";
export const CROSSROADS_GAME_SCALE=.65;
export const CROSSROADS_PREVIEW_SCALE=1/CROSSROADS_GAME_SCALE;
export const CROSSROADS_HATCH=[39,39,61,61];
export const CROSSROADS_FIXED=[
  [29,13,71,19],[47,19,53,39], // north T
  [81,29,87,71],[61,47,81,53], // east T
  [29,81,71,87],[47,61,53,81], // south T
  [13,29,19,71],[19,47,39,53], // west T
  [22,22,32,27],[68,22,78,27],[22,73,32,78],[68,73,78,78]
];

function dimensions(settings){
  const corners=battlefieldCorners(mapBounds(arenaOrigin,settings.mapSize,0,settings.mapDepth??settings.mapSize));
  const [a,b,,d]=corners,width=Math.hypot(b.x-a.x,b.z-a.z),depth=Math.hypot(d.x-a.x,d.z-a.z);
  const yaw=-Math.atan2(b.z-a.z,b.x-a.x)||0;
  return {corners,width,depth,yaw,point:(u,v)=>({x:a.x+(b.x-a.x)*u/100+(d.x-a.x)*v/100,z:a.z+(b.z-a.z)*u/100+(d.z-a.z)*v/100})};
}
function values(settings){return {grateSize:1,...squareGrateDefaults,...settings}}
function grateDimensions(settings,cells,whole=false){
  const s=values(settings);
  return panelSize(s.grateFrameWidth,s.grateFrameWidth?s.grateGap:0,...cells,whole,grateBoxUnits(s));
}
function counts(width,depth,settings){
  const {step}=grateDimensions(settings,[24,24]);
  const count=size=>Math.min(grateCells.max,Math.max(grateCells.min,Math.round(24+(size-7.2)/step)));
  return [count(width),count(depth)];
}
// Fixed rectangular panels use the same square-grate lattice; precise
// horizontal scales keep abutting pieces aligned without stacking meshes.
export function fixedGrateFootprint(record,settings){
  if(![FIXED_GRATE_KEY,STRAIGHT_GRATE_KEY].includes(record.key))return null;
  const adj=readAdjustment(record.adjustment),s=values(settings),layout=grateLayoutSpec(s,adj),cells=layout?.cells??(adj?.boxSnap?snappedGrateCells(s,adj.cells):adj?.cells??[24,24]);
  const p=layoutPanelSize(s.grateFrameWidth,s.grateFrameWidth?s.grateGap:0,...cells,layout?.whole??adj?.boxSnap,grateBoxUnits(s),layout);
  const q=adj?.rotation??[0,0,0,1];
  // Layout and editor restrict grate rotations to yaw.
  const yaw=Math.atan2(2*(q[3]*q[1]+q[0]*q[2]),1-2*(q[1]**2+q[0]**2));
  return {x:record.x,z:record.z,hx:p.hx*((layout?.whole??adj?.boxSnap)?1:adj?.scale?.[0]??1),hz:p.hz*((layout?.whole??adj?.boxSnap)?1:adj?.scale?.[2]??1),c:Math.cos(yaw),s:Math.sin(yaw),yaw,cells};
}
export function levelGrateFootprints(records,settings){
  return [...pickupGrates(records,settings),...records.map(m=>fixedGrateFootprint(m,settings)).filter(Boolean)];
}
export function crossroadsLayout(settings,scale=CROSSROADS_GAME_SCALE){
  const {width,depth,yaw,point}=dimensions(settings);
  const rotation=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];
  const c=counts(.22*width*scale,.22*depth*scale,settings),hatch=grateDimensions(settings,c);
  // Align the static approaches with the actual centre panel's quantized grid.
  const left=50-hatch.hx/width*100,right=100-left,top=50-hatch.hz/depth*100,bottom=100-top;
  const rects=CROSSROADS_FIXED.map(r=>r.map(p=>50+(p-50)*scale));
  rects[1][3]=top;rects[3][0]=right;rects[5][1]=bottom;rects[7][2]=left;
  const maxSpan=2*grateDimensions(settings,[grateCells.max,grateCells.max]).hx*1.5;
  // Large maps need multiple modular panels instead of an out-of-range scale.
  const fixed=rects.flatMap(([x0,z0,x1,z1])=>{
    const cols=Math.max(1,Math.ceil((x1-x0)*width/100/maxSpan)),rows=Math.max(1,Math.ceil((z1-z0)*depth/100/maxSpan));
    const pieces=[];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      pieces.push([x0+(x1-x0)*i/cols,z0+(z1-z0)*j/rows,x0+(x1-x0)*(i+1)/cols,z0+(z1-z0)*(j+1)/rows]);
    }
    return pieces;
  }).map(([x0,z0,x1,z1])=>{
    const w=(x1-x0)*width/100,d=(z1-z0)*depth/100;
    const cells=counts(w,d,settings),dim=grateDimensions(settings,cells);
    return {key:FIXED_GRATE_KEY,...point((x0+x1)/2,(z0+z1)/2),adjustment:{cells,rotation:rotation.slice(),scale:[w/(2*dim.hx),1,d/(2*dim.hz)]}};
  });
  const active={key:DROP_GRATE_KEY,...point(50,50),adjustment:{cells:c,cellReferenceSize:values(settings).grateSize,rotation:rotation.slice(),openings:6,openingSeed:1202}};
  return [...fixed,active];
}
export function makeCrossroads(level){
  if(!level)return null;
  const copy=structuredClone(level);
  copy.settings={...copy.settings,pavingStyle:6,showGridLines:true,gratePreviewScale:CROSSROADS_PREVIEW_SCALE,crossroadsWalkwayVersion:1};
  const grates=wholeCrossroadsLayout(copy.settings);
  // Layout design changes only grates, not collected objects, enemy counts,
  // hero stats, global settings or the source level.
  copy.models=[...copy.models.filter(m=>!isGrate(m.key)),...grates];
  // If a saved spawn sits directly on a new opening, move it to the nearest
  // grid sample on stone. The runtime still randomizes the CH formation.
  const {point}=dimensions(copy.settings),panels=levelGrateFootprints(grates,copy.settings);
  const moveToStone=p=>{
    if(!onGrate(panels,p,3))return p;
    let best=null,score=Infinity;
    for(let x=10;x<=90;x+=5)for(let z=10;z<=90;z+=5){
      const q=point(x,z),dist=Math.hypot(q.x-p.x,q.z-p.z);
      if(dist<score&&!onGrate(panels,q,3)){best=q;score=dist}
    }
    return best?{...p,...best}:p;
  };
  copy.scene={...copy.scene,player:moveToStone(copy.scene.player),enemies:copy.scene.enemies.map(moveToStone)};
  return copy;
}

// Upgrade existing copies once. The authored map is regenerated to keep all
// four arms meeting the quantized centre hatch exactly. If the player edited
// its layout, preserve their placement/rotation and shrink their own network.
export function compactCrossroads(level){
  if(!level)return null;
  const copy=structuredClone(level),s=copy.settings;
  const actual=copy.models.filter(m=>isGrate(m.key)),canonical=crossroadsLayout(s,1);
  const equal=actual.length===canonical.length&&actual.every((m,i)=>{
    const n=canonical[i];
    return m.key===n.key&&Math.hypot(m.x-n.x,m.z-n.z)<.02&&
      JSON.stringify(readAdjustment(m.adjustment))===JSON.stringify(readAdjustment(n.adjustment));
  });
  let compact;
  if(equal)compact=crossroadsLayout(s);
  else compact=actual.map(m=>{
    const scale=CROSSROADS_GAME_SCALE,adj=readAdjustment(m.adjustment)??{};
    const fixed=fixedGrateFootprint(m,s);
    const footprint=fixed??pickupGrates([m],s)[0];
    const out={...m,x:m.x*scale,z:m.z*scale};
    if(!footprint)return out;
    const w=2*footprint.hx*scale,d=2*footprint.hz*scale,cells=counts(w,d,s),dim=grateDimensions(s,cells);
    out.adjustment={...adj,cells,scale:fixed?[Math.max(1/6,Math.min(2,w/(2*dim.hx))),adj.scale?.[1]??1,Math.max(1/6,Math.min(2,d/(2*dim.hz)))]:[1,adj.scale?.[1]??1,1]};
    clearGrateLayoutReference(out.adjustment);
    if(!fixed)out.adjustment.cellReferenceSize=values(s).grateSize;
    return out;
  });
  copy.settings={...s,gratePreviewScale:CROSSROADS_PREVIEW_SCALE};
  copy.models=[...copy.models.filter(m=>!isGrate(m.key)),...compact];
  return copy;
}

// Snap each existing footprint, keeping its orientation and non-grate records.
// Where two old panels met, keep their shared edge touching after snapping.
// An anchored component containing the centre drop keeps that centre fixed.
export function snapCrossroadsGrates(records,settings){
  const s=values(settings),units=grateBoxUnits(s);
  const {step,hx:margin}=grateDimensions(s,[0,0],true);
  const entries=records.map((record,index)=>{
    const old=fixedGrateFootprint(record,s)??pickupGrates([record],s)[0];
    if(!old)return null;
    const adj=readAdjustment(record.adjustment)??{};
    const cells=[old.hx,old.hz].map(h=>snapGrateCount(2*(h-margin)/step,units));
    const next=grateDimensions(s,cells,true);
    const local=[old.x*old.c-old.z*old.s,old.x*old.s+old.z*old.c];
    const adjustment={...adj,boxSnap:true,cells,scale:[1,adj.scale?.[1]??1,1]};
    clearGrateLayoutReference(adjustment);
    if(record.key===DROP_GRATE_KEY)adjustment.cellReferenceSize=s.grateSize;
    return {record,index,old,local,position:local.slice(),size:[next.hx,next.hz],oldSize:[old.hx,old.hz],adjustment};
  }).filter(Boolean);
  for(const axis of [0,1]){
    const edges=new Map(entries.map(e=>[e,[]]));
    for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
      const a=entries[i],b=entries[j],other=1-axis;
      if(Math.abs(a.old.c-b.old.c)+Math.abs(a.old.s-b.old.s)>1e-5)continue;
      const delta=b.local[axis]-a.local[axis],side=Math.sign(delta);
      if(!side||Math.abs(Math.abs(delta)-a.oldSize[axis]-b.oldSize[axis])>.03)continue;
      if(Math.abs(a.local[other]-b.local[other])>=a.oldSize[other]+b.oldSize[other]-.03)continue;
      const dist=side*(a.size[axis]+b.size[axis]);
      edges.get(a).push([b,dist]);edges.get(b).push([a,-dist]);
    }
    const visited=new Set();
    const ordered=[...entries.filter(e=>e.record.key===DROP_GRATE_KEY),...entries.filter(e=>e.record.key!==DROP_GRATE_KEY)];
    for(const start of ordered){
      if(visited.has(start))continue;
      const component=[start];visited.add(start);
      for(let i=0;i<component.length;i++){
        const a=component[i];
        for(const [b,dist] of edges.get(a)){
          if(visited.has(b))continue;
          b.position[axis]=a.position[axis]+dist;visited.add(b);component.push(b);
        }
      }
      if(start.record.key!==DROP_GRATE_KEY){
        const shift=component.reduce((sum,e)=>sum+e.local[axis]-e.position[axis],0)/component.length;
        for(const e of component)e.position[axis]+=shift;
      }
    }
  }
  const byIndex=new Map(entries.map(e=>[e.index,e]));
  return records.map((m,i)=>{
    const e=byIndex.get(i);if(!e)return structuredClone(m);
    const [x,z]=e.position,{c,s}=e.old;
    return {...structuredClone(m),x:x*c+z*s,z:-x*s+z*c,adjustment:e.adjustment};
  });
}
// Match the apparent crossing widths at the game's normal camera focus.
// The depth direction is foreshortened by the camera, so an equal ground
// measurement makes the screen-vertical rail look substantially wider.
export function walkwayProjectionRatio(yaw){
  const range=Math.hypot(11,18),right=18/range,down=11/range;
  const elevation=17.6/Math.hypot(range,17.6);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const x=Math.hypot(right*c+down*s,elevation*(down*c-right*s));
  const z=Math.hypot(right*s-down*c,elevation*(down*s+right*c));
  return z/x;
}
// Only the eight T-shaped walkways in the recognised Crossroads network
// are balanced. Keep the central grate, disconnected pads, rotations,
// floor, and every other placement intact. Reflow touching edges exactly.
export function balanceCrossroadsWalkways(level){
  if(!level?.models||level.settings?.crossroadsWalkwayVersion===1)return level;
  const settings=values(level.settings),records=level.models,raw=contactPanels(records,settings);
  const items=raw.map((p,i)=>p&&({p,i})).filter(Boolean);
  const panels=items.map(({p})=>p),joints=grateJoints(panels);
  const connected=items.filter((_,i)=>joints[i].sides.some(Boolean));
  const shaft=connected.filter(({p})=>p.shaft);
  const middle=shaft.length?shaft:connected.filter(({p})=>p.drop&&Math.hypot(p.x,p.z)<1e-4);
  if(items.length!==13||connected.length!==9||middle.length!==1)return level;
  const arms=connected.filter(({i})=>i!==middle[0].i);
  if(arms.length!==8||arms.some(({p})=>Math.max(p.hx,p.hz)<1.4*Math.min(p.hx,p.hz)
      ||Math.abs(Math.sin(p.rotation-middle[0].p.rotation))>1e-4))return level;
  const horizontal=arms.filter(({p})=>p.hx>p.hz),vertical=arms.filter(({p})=>p.hz>p.hx);
  if(horizontal.length!==4||vertical.length!==4)return level;
  const copy=structuredClone(level),widths=horizontal.map(({p})=>p.hz).sort((a,b)=>a-b);
  const targetZ=(widths[1]+widths[2])/2,targetX=targetZ*walkwayProjectionRatio(middle[0].p.rotation);
  for(const {p,i} of arms){
    const record=copy.models[i],adj=readAdjustment(record.adjustment)??{};
    const axis=p.hx>p.hz?1:0,extent=[p.hx,p.hz],target=axis?targetZ:targetX;
    const spec=grateLayoutSpec(settings,adj),cells=(p.cells??spec?.cells??adj.cells).slice();
    const dim=layoutPanelSize(settings.grateFrameWidth,settings.grateFrameWidth?settings.grateGap:0,...cells,spec?.whole??adj.boxSnap,grateBoxUnits(settings),spec);
    extent[axis]=target;
    cells[axis]=snapGrateCount(cells[axis]*target/[p.hx,p.hz][axis],grateBoxUnits(settings));
    record.adjustment={...adj,cells,boxSnap:true,scale:[1,adj.scale?.[1]??1,1],
      layoutSize:settings.grateSize,layoutFootprint:extent,layoutPitch:dim.step};
  }
  const after=contactPanels(copy.models,settings),positions=reflowGrateContacts(raw,after);
  positions.forEach((p,i)=>{if(p)Object.assign(copy.models[i],p)});
  const adjusted=contactPanels(copy.models,settings).filter(Boolean);
  // Do not damage a customised map if a nearby isolated panel would be
  // clipped or an authored joint could not be retained.
  const adjJoints=grateJoints(adjusted);
  if(adjJoints.some((j,i)=>JSON.stringify(j.sides)!==JSON.stringify(joints[i].sides)))return level;
  const intersects=(a,b)=>{
    const extent=(p,x,z)=>Math.abs(x*p.c-z*p.s)*p.hx+Math.abs(x*p.s+z*p.c)*p.hz;
    return [a,b].every(p=>[[p.c,-p.s],[p.s,p.c]].every(([x,z])=>
      Math.abs((b.x-a.x)*x+(b.z-a.z)*z)<extent(a,x,z)+extent(b,x,z)-1e-5));
  };
  if(adjusted.some((a,i)=>adjusted.slice(i+1).some(b=>intersects(a,b))))return level;
  copy.settings.crossroadsWalkwayVersion=1;
  return copy;
}
export function wholeCrossroadsLayout(settings,scale=CROSSROADS_GAME_SCALE){
  const models=snapCrossroadsGrates(crossroadsLayout(settings,scale),settings);
  return balanceCrossroadsWalkways({models,settings:{...settings,crossroadsWalkwayVersion:0}}).models;
}
export function refineCrossroads(level){
  if(!level)return null;
  const copy=structuredClone(level);
  copy.models=snapCrossroadsGrates(copy.models,copy.settings);
  return copy;
}

// Reflow only connected grates; isolated and deliberately detached panels
// keep their authored position. A shaft anchors its network at the centre.
function contactPanels(records,settings){
  return records.map(record=>{
    const p=fixedGrateFootprint(record,settings)??pickupGrates([record],settings)[0];
    if(!p)return null;
    return {...p,rotation:Math.atan2(p.s,p.c),drop:record.key===DROP_GRATE_KEY,
      shaft:record.adjustment?.gemShaft,edited:record.jointEdited};
  });
}
// Resize the entire assembly about its central shaft (or the level origin).
// Scale centre offsets and exact outer extents together, not individual
// placements. Every pair's separation and every touching seam is preserved.
export function resizeGrateLayout(level,previousSettings,livePanels=null){
  if(!level?.models||!previousSettings)return;
  const prev=values(previousSettings),old=prev.grateSize,requested=level.settings.grateSize??old;
  if(!Number.isFinite(old)||old<.1||old>8||Math.abs(requested-old)<1e-9)return;
  const panels=(livePanels??contactPanels(level.models,prev)).filter(Boolean);
  const grates=level.models.filter(m=>isGrate(m.key));
  if(!grates.length)return;
  const centre=grates.find(m=>m.adjustment?.gemShaft)??{x:0,z:0};
  let factor=requested/old;
  // Stop expansion at the existing arena border rather than compressing
  // separate pads into each other or changing the map dimensions.
  if(factor>1&&Number.isFinite(level.settings.mapSize)){
    const {corners,width,depth}=dimensions(level.settings),a=corners[0],b=corners[1],d=corners[3];
    const axes=[[{x:(b.x-a.x)/width,z:(b.z-a.z)/width},width],[{x:(d.x-a.x)/depth,z:(d.z-a.z)/depth},depth]];
    let max=Infinity;
    for(const p of panels){
      const c=Math.cos(p.rotation),s=Math.sin(p.rotation);
      for(const [u,span] of axes){
        const origin=(centre.x-a.x)*u.x+(centre.z-a.z)*u.z;
        const mid=(p.x-centre.x)*u.x+(p.z-centre.z)*u.z;
        const extent=Math.abs(u.x*c-u.z*s)*p.hx+Math.abs(u.x*s+u.z*c)*p.hz;
        if(mid+extent>0)max=Math.min(max,(span-origin-.05)/(mid+extent));
        if(mid-extent<0)max=Math.min(max,(origin-.05)/(extent-mid));
      }
    }
    if(Number.isFinite(max)&&factor>max)factor=Math.max(1,Math.floor((max*old+1e-8)*20)/20/old);
  }
  if(Math.abs(factor-1)<1e-9){level.settings.grateSize=old;return;}
  level.settings.grateSize=Math.round(old*factor*1000000)/1000000;
  factor=level.settings.grateSize/old;
  const pivot={...centre};
  for(const m of grates){
    const live=livePanels?.[level.models.indexOf(m)];
    Object.assign(m,seedGrateLayout(m,prev,live?{footprint:[live.hx,live.hz],cells:live.cells,pitch:live.pitch}:null));
    m.x=pivot.x+(m.x-pivot.x)*factor;m.z=pivot.z+(m.z-pivot.z)*factor;
  }
}
export function reflowLevelGrates(level,previousSettings){
  if(!level?.models||!previousSettings)return;
  resizeGrateLayout(level,previousSettings);
  const before=contactPanels(level.models,{...previousSettings,grateSize:level.settings.grateSize??previousSettings.grateSize}),after=contactPanels(level.models,level.settings);
  const positions=reflowGrateContacts(before,after);
  positions.forEach((p,i)=>{if(p&&Math.hypot(p.x-level.models[i].x,p.z-level.models[i].z)>1e-8)Object.assign(level.models[i],p)});
}
export function closeWalkwayGaps(level){
  if(!level?.models)return;
  // A resized assembly already has exact recorded joins. Legacy proximity
  // repair would snap intentionally separate pads together at smaller scales.
  const grates=level.models.filter(m=>isGrate(m.key));
  if(grates.length&&grates.every(m=>m.adjustment?.layoutSize))return;
  const current=contactPanels(level.models,level.settings);
  // Recover the exact old joins of a map saved with the zero-gap slider
  // before contact-aware resizing existed.
  const reference=contactPanels(level.models,{...level.settings,grateGap:squareGrateDefaults.grateGap});
  const positions=reflowGrateContacts(current,current,{reference,repair:true});
  positions.forEach((p,i)=>{if(p&&Math.hypot(p.x-level.models[i].x,p.z-level.models[i].z)>1e-8)Object.assign(level.models[i],p)});
}
