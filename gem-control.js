import {onGrate,pickupGrates} from "./grate-pickups.js?v=f0f6574754f4";
import {DROP_GRATE_KEY,FIXED_GRATE_KEY,grateBoxUnits} from "./blueprint-transforms.js?v=de8b013b0857";
import {gemDefaults,gemFlightTicks,gemChargeTicks,gemSpawnCycleTicks,gemFirstSpawnTicks} from "./gem-pickup.js?v=691eb46929a7";
import {fixedGrateFootprint,closeWalkwayGaps} from "./crossroads.js?v=e8b3093fbdf9";

export const GEM_MODE="campaign-gem";
export const GEM_RULES=Object.freeze({target:10,holdTicks:150,spawnTicks:70,spawnRadius:10,maxLoose:24,pickupRadius:14});
// All clients use the same published placements, not their private editor
// draft. The extra hatch exists in Gem Rush only and is never saved to a level.
export function centerGemPanel(records){
  return records.filter(m=>m.key===DROP_GRATE_KEY&&Math.hypot(m.x,m.z)<12)
    .sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];
}
// The central shaft is the only gap in its panel. Give one of the outer
// side crossbars a single functional trapdoor instead, without moving any
// panel or changing its snapped footprint. Reusing the same side is idempotent.
function configureGemPanels(records,source,settings){
  for(const m of records)if(m!==source&&m.adjustment?.gemShaft)delete m.adjustment.gemShaft;
  source.adjustment={...source.adjustment,gemShaft:true,openings:0};
  const eligible=records.filter(m=>m!==source&&m.adjustment?.boxSnap&&
    (m.key===FIXED_GRATE_KEY||m.key===DROP_GRATE_KEY)&&
    Math.hypot(m.x-source.x,m.z-source.z)>=12&&
    (m.adjustment.scale??[1,1,1]).every(n=>Math.abs(n-1)<1e-6)&&
    Math.max(...(m.adjustment.cells??[0]))>=2*grateBoxUnits(settings));
  // Prefer the long outer crossbar over the small detached islands.
  if(eligible.some(m=>m.key===DROP_GRATE_KEY||m.adjustment.openings!==undefined))return;
  const side=eligible.sort((a,b)=>Math.max(...b.adjustment.cells)-Math.max(...a.adjustment.cells))[0];
  if(side){
    side.key=DROP_GRATE_KEY;
    side.adjustment={...side.adjustment,openings:1,openingSeed:1202,cellReferenceSize:side.adjustment.cellReferenceSize??settings.grateSize??1};
  }
}
export function withCentralGemShaft(level){
  if(!level)return level;
  const copy=structuredClone(level),panel=centerGemPanel(copy.models);
  if(panel)configureGemPanels(copy.models,panel,copy.settings);
  return copy;
}
export function gemArenaLayout(records=[],settings={}){
  const placements=structuredClone(records);
  let source=centerGemPanel(placements);
  const units=grateBoxUnits(settings),singleBay={boxSnap:true,cells:[units,units],cellReferenceSize:settings.grateSize??1,openings:1,openingSeed:1202};
  if(!source){
    source={key:DROP_GRATE_KEY,x:0,z:0,adjustment:singleBay};
    const opening=pickupGrates([source],settings)[0];
    const occupied=placements.map(m=>fixedGrateFootprint(m,settings)??pickupGrates([m],settings)[0]).filter(Boolean);
    const candidates=[{x:0,z:0}];
    for(const radius of [3,6,9])for(let i=0;i<8;i++)candidates.push({x:radius*Math.cos(i*Math.PI/4),z:radius*Math.sin(i*Math.PI/4)});
    const point=candidates.find(p=>!onGrate(occupied,p,opening.hx+.1,opening.hz+.1));
    if(point)Object.assign(source,point);
    else{
      // A centre fully covered by existing panels must still get a real hatch;
      // only the Gem Rush copy omits conflicting panels.
      for(let i=placements.length-1;i>=0;i--){
        const area=fixedGrateFootprint(placements[i],settings)??pickupGrates([placements[i]],settings)[0];
        if(area&&onGrate([area],source,opening.hx+.1,opening.hz+.1))placements.splice(i,1);
      }
    }
    placements.push(source);
  }
  // Preserve the full central panel and connected approaches. Only the
  // square shaft is open; the surrounding lattice remains walkable.
  configureGemPanels(placements,source,settings);
  closeWalkwayGaps({models:placements,settings});
  return {placements,source,grates:pickupGrates(placements,settings)};
}
const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;

// Sample in relay units. Check the rounded point too, so even edge throws
// stay inside the displayed ring. The match supplies its replayable RNG.
export function gemLanding(origin,radius,random,allowed){
  const limit=radius*10;
  for(let attempt=0;attempt<96;attempt++){
    const angle=random()*2*Math.PI,distance=limit*Math.sqrt(random());
    const p={x:origin.x+Math.round(Math.cos(angle)*distance),z:origin.z+Math.round(Math.sin(angle)*distance)};
    const d2=dist(p,origin);
    if(d2>0&&d2<=limit*limit&&allowed(p))return p;
  }
  return null;
}

// Relay coordinates are tenths of a world unit. Spawn positions derive from
// the same opening grate layout on every peer; the level file stays untouched.
export function createGemControl(game,seed,grates=[]){
  const {units,bounds}=game,values={...gemDefaults,...game.campaign},rules={...GEM_RULES,spawnTicks:gemSpawnCycleTicks(values),spawnRadius:values.gemSpawnRadius,pickupRadius:values.gemPickupRadius*10};
  const central=grates.find(g=>g.gemShaftHalf)||grates.filter(g=>Math.hypot(g.x,g.z)<12).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];
  const origin={x:Math.round((central?.x??0)*10),z:Math.round((central?.z??0)*10)};
  const state={origin,radius:rules.spawnRadius,leader:null,hold:0,winner:null,nextSpawn:gemFirstSpawnTicks(values),lastSpawn:null};
  game.gemControl=state;
  for(const u of units)u.gems=0;
  let serial=0,randomState=seed>>>0;
  const random=()=>((randomState=(Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296);
  const inBounds=p=>p.x>bounds.minX*10+5&&p.x<bounds.maxX*10-5&&p.z>bounds.minZ*10+5&&p.z<bounds.maxZ*10-5;
  const unsafeGrates=grates.map(g=>g.gemShaftHalf?{...g,hx:g.gemShaftHalf,hz:g.gemShaftHalf}:g);
  const safe=p=>inBounds(p)&&!onGrate(unsafeGrates,{x:p.x/10,z:p.z/10},.45);
  const drop=(p,from=origin)=>game.drops.push({kind:"gem",fromShaft:from===origin,id:++serial,x:Math.round(p.x),z:Math.round(p.z),fromX:Math.round(from.x),fromZ:Math.round(from.z),born:game.tick,alive:true});
  const spawnPoint=()=>gemLanding(origin,rules.spawnRadius,random,p=>
    safe(p)&&game.drops.every(g=>dist(g,p)>7**2)&&!game.items.some(b=>b.alive&&b.box&&dist(b,p)<20**2));
  function spill(u){
    for(let j=0;j<u.gems;j++){
      let p={x:u.x,z:u.z};
      for(let k=0;k<48;k++){
        const angle=(j+k)*2.399963229728653,rad=6+Math.sqrt(j+k)*6;
        const q={x:u.x+Math.cos(angle)*rad,z:u.z+Math.sin(angle)*rad};
        if(safe(q)){p=q;break}
      }
      if(!safe(p))p=spawnPoint();
      if(p)drop(p,{x:u.x,z:u.z});
    }
    u.gems=0;
  }
  const living=()=>units.filter(u=>u.hp>0&&!u.left&&u.members.length>0);
  function update(){
    for(const u of units)if((!u.hp||u.left)&&u.gems)spill(u);
    if(game.tick>=state.nextSpawn){
      state.nextSpawn=game.tick+gemSpawnCycleTicks(values,random);
      if(game.drops.length<Math.floor(values.gemMaxLoose)){const p=spawnPoint();if(p){drop(p);state.lastSpawn=game.tick}}
    }
    const alive=living();
    game.drops=game.drops.filter(g=>{
      if(game.tick-g.born<gemFlightTicks(values))return true;
      let closest=null,best=rules.pickupRadius**2;
      for(const u of alive)for(const s of u.members){
        const distance=dist(s,g);
        if(s.hp>0&&distance<=best&&(closest===null||distance<best||u.i<closest.i)){closest=u;best=distance}
      }
      if(!closest)return true;
      closest.gems++;g.alive=false;return false;
    });
    const ordered=alive.slice().sort((a,b)=>b.gems-a.gems||a.i-b.i);
    const top=ordered[0],unique=top&&top.gems>(ordered[1]?.gems??-1);
    const leader=unique&&top.gems>=rules.target?top.i:null;
    state.hold=leader===null?0:leader===state.leader?state.hold+1:1;
    state.leader=leader;
    if(leader!==null&&state.hold>=rules.holdTicks)state.winner=leader;
    else if(!alive.length||game.tick>=game.limit)state.winner=unique&&top.gems>0?top.i:-1;
  }
  return update;
}

// Origins, drops and radius are all in relay tenths.
export function nearestLandedGem(drops,tick,settings,origin,radius,available=()=>true){
  const flight=gemFlightTicks(settings);
  let target=null,best=radius*radius;
  for(const g of drops){
    if(!g.alive||tick-g.born<flight)continue;
    const d=dist(origin,g);
    if(d<=best&&(!target||d<best)&&available(g)){target=g;best=d}
  }
  return target;
}

// Solo and editor-simulation use the same throw geometry and charge clock,
// without changing the normal campaign victory condition. Coordinates are
// relay tenths, just as in multiplayer. A real marked shaft is required.
export function createSoloGemControl(settings=gemDefaults,random=Math.random){
  let tick=0,serial=0,collected=0,drops=[];
  const state={nextSpawn:gemFirstSpawnTicks(settings),lastSpawn:null};
  function update(dt,values,origin,allowed,soldiers=[]){
    tick+=Math.max(0,dt)*10;
    if(tick>=state.nextSpawn){
      state.nextSpawn=tick+gemSpawnCycleTicks(values,random);
      if(drops.length<Math.floor(values.gemMaxLoose??gemDefaults.gemMaxLoose)){
        const p=gemLanding(origin,values.gemSpawnRadius??gemDefaults.gemSpawnRadius,random,q=>allowed(q)&&drops.every(g=>dist(g,q)>49));
        if(p){drops.push({id:++serial,fromShaft:true,x:p.x,z:p.z,fromX:origin.x,fromZ:origin.z,born:tick,alive:true});state.lastSpawn=tick}
      }
    }
    const range=(values.gemPickupRadius??gemDefaults.gemPickupRadius)*10;
    drops=drops.filter(g=>{
      if(tick-g.born<gemFlightTicks(values))return true;
      let winner=null,best=range*range;
      for(const s of soldiers){
        const d=dist(s,g);
        if(d<=best&&(!winner||d<best)){winner=s;best=d}
      }
      if(!winner)return true;
      if(winner.horde)winner.horde.gems=(winner.horde.gems??0)+1;
      else collected++;
      g.alive=false;return false;
    });
  }
  return {state,update,get tick(){return tick},get drops(){return drops},get collected(){return collected}};
}
