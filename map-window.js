import * as THREE from "./vendor/three.module.js";
import { chooseHiddenSpawn, hiddenWaveSpawn } from "./sim-runtime-20260724g.js?v=464e77181478";

export const TILE_SIZE=18;
export const ITEM_MARGIN=4;

export const arenaOrigin={x:0,z:0};
export const multiplayerBounds=mapBounds(arenaOrigin,5);
// Older square levels keep their original multiplayer arena.
export function matchBounds(size,depth=size){
  if(size!==depth||size%1===.5)return mapBounds(arenaOrigin,size,0,depth);
  return size===3||size===4?mapBounds(arenaOrigin,size):multiplayerBounds;
}
export function itemDistance(bounds){
  return Math.min(25,Math.min(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ)*.4);
}

// Ground axes of the gameplay camera (11,18,18). Enclose the original
// spawn square so existing placements remain reachable on all devices.
const span=Math.hypot(11,18),cos=18/span,sin=11/span;
function worldPoint(p,right,down){
  p.x=cos*right+sin*down;
  p.z=cos*down-sin*right;
  return p;
}
export function clampBattlefield(p,bounds,inset=0){
  // Rectangles follow the floor axes so spawn points and movement share the same limits.
  if(bounds.maxX!==bounds.maxZ){
    p.x=Math.max(bounds.minX+inset,Math.min(bounds.maxX-inset,p.x));
    p.z=Math.max(bounds.minZ+inset,Math.min(bounds.maxZ-inset,p.z));
    return p;
  }
  const half=bounds.maxX*(cos+sin)-inset;
  const right=cos*p.x-sin*p.z,down=sin*p.x+cos*p.z;
  if(Math.abs(right)<=half&&Math.abs(down)<=half)return p;
  const limit=n=>Math.max(-half,Math.min(half,n));
  return worldPoint(p,limit(right),limit(down));
}

// The editor outline uses the exact same playable limits as movement.
export function battlefieldCorners(bounds){
  if(bounds.maxX!==bounds.maxZ)return [
    {x:bounds.minX,z:bounds.minZ},{x:bounds.maxX,z:bounds.minZ},
    {x:bounds.maxX,z:bounds.maxZ},{x:bounds.minX,z:bounds.maxZ}
  ];
  const half=bounds.maxX*(cos+sin);
  return [[-half,-half],[half,-half],[half,half],[-half,half]].map(([right,down])=>worldPoint({},right,down));
}

// Project the viewport onto the ground. Perspective makes the near edge
// narrower, so the horizontal stopping distance depends on depth.
export function edgeFocus(point,bounds,zoom,aspect,offset=0,magnification=1){
  const halfWidth=bounds.maxX*cos+bounds.maxZ*sin,half=bounds.maxX*sin+bounds.maxZ*cos;
  const right=cos*point.x-sin*point.z,down=sin*point.x+cos*point.z;
  const height=18/zoom,range=span/zoom,aim=height-.4;
  const distance=Math.hypot(range,aim),slope=Math.tan(37*Math.PI/360)/magnification;
  function ground(y){
    const k=(y-2*offset)*slope;
    return range-height*(range+k*aim)/Math.max(.001,aim-k*range);
  }
  const front=Math.min(half,Math.max(0,ground(-.9)));
  const back=Math.min(half,Math.max(0,-ground(.88)));
  const focusZ=Math.max(-half+back,Math.min(half-front,down));
  const depth=((range-(down-focusZ))*range+height*aim)/distance;
  const width=Math.min(halfWidth,.94*depth*slope*aspect);
  return worldPoint(point,Math.max(-halfWidth+width,Math.min(halfWidth-width,right)),focusZ);
}
export function mapBounds(center,mapSize,inset=0,depth=mapSize){
  const half=mapSize*TILE_SIZE/2-inset,halfDepth=depth*TILE_SIZE/2-inset;
  return {minX:center.x-half,maxX:center.x+half,minZ:center.z-halfDepth,maxZ:center.z+halfDepth};
}

export function insideMap(point,bounds){
  return point.x>=bounds.minX&&point.x<=bounds.maxX&&point.z>=bounds.minZ&&point.z<=bounds.maxZ;
}

// Each camera-relative quarter gets a chance regardless of how much of it is offscreen.
export function chooseItemSpawn(center,bounds,rightAngle,occupied,random,allowed){
  const quarter=Math.PI/2,minimum=itemDistance(bounds);
  const sides=Array.from({length:4},(_,i)=>({i,count:0,tie:random()}));
  for(const p of occupied){
    const angle=Math.atan2(p.z-center.z,p.x-center.x)-rightAngle;
    sides[(Math.round(angle/quarter)+4)%4].count++;
  }
  sides.sort((a,b)=>a.count-b.count||a.tie-b.tie);
  for(const {i} of sides){
    for(let j=0;j<60;j++){
      const angle=rightAngle+(i+random()-.5)*quarter;
      const x=Math.cos(angle),z=Math.sin(angle);
      const limit=Math.min(x===0?Infinity:((x>0?bounds.maxX:bounds.minX)-center.x)/x,
        z===0?Infinity:((z>0?bounds.maxZ:bounds.minZ)-center.z)/z);
      if(limit<minimum)continue;
      const distance=minimum+random()*(limit-minimum);
      const point=new THREE.Vector3(center.x+x*distance,center.y,center.z+z*distance);
      if(insideMap(point,bounds)&&allowed(point))return point;
    }
  }
  return null;
}

export function clampToMap(point,bounds){
  point.x=Math.max(bounds.minX,Math.min(bounds.maxX,point.x));
  point.z=Math.max(bounds.minZ,Math.min(bounds.maxZ,point.z));
  return point;
}

const tile=value=>Math.floor(value/TILE_SIZE);
export function bufferedFloorKeys(bounds){
  const keys=new Set();
  const x0=tile(bounds.minX)-1,x1=tile(bounds.maxX)+1;
  const z0=tile(bounds.minZ)-1,z1=tile(bounds.maxZ)+1;
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)keys.add(x+","+z);
  return keys;
}

const corner=new THREE.Vector3(),view=new THREE.Frustum(),projection=new THREE.Matrix4();
const tileBox=new THREE.Box3();

// Very wide or zoomed-out views may see beyond the buffer. These tiles are
// visual only and never become eligible spawn points.
export function addVisibleFloor(keys,camera){
  camera.updateMatrixWorld(true);
  const eye=camera.position;
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(const x of [-1,1])for(const y of [-1,1]){
    corner.set(x,y,1).unproject(camera);
    if(corner.y<.01)corner.lerp(eye,(.01-corner.y)/(eye.y-corner.y));
    minX=Math.min(minX,corner.x);maxX=Math.max(maxX,corner.x);
    minZ=Math.min(minZ,corner.z);maxZ=Math.max(maxZ,corner.z);
  }
  const x0=tile(minX),x1=tile(maxX),z0=tile(minZ),z1=tile(maxZ);
  if(keys.has(x0+","+z0)&&keys.has(x1+","+z1))return;
  view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
    const key=x+","+z;
    if(keys.has(key))continue;
    tileBox.min.set(x*TILE_SIZE,.01,z*TILE_SIZE);
    tileBox.max.set((x+1)*TILE_SIZE,.01,(z+1)*TILE_SIZE);
    if(view.intersectsBox(tileBox))keys.add(key);
  }
}

// Search from CH outward, while keeping visibility and spacing constraints on every pass.
export function chooseHordeSpawn({center,bounds,baseAngle,avoid,minimumDistance,minGap,isVisible}){
  const half=Math.max(bounds.maxX-center.x,center.x-bounds.minX,bounds.maxZ-center.z,center.z-bounds.minZ);
  const free=candidate=>insideMap(candidate,bounds)&&avoid.every(point=>
    Math.hypot(candidate.x-point.x,candidate.z-point.z)>=minGap);
  // Subtracting a fractional CH position can round a 28-unit candidate down
  // to 27.999999999999996. Keep the same direction on either side of a seam.
  const tolerance=4*Number.EPSILON*Math.max(half,Math.abs(center.x),Math.abs(center.z));
  const pick=candidates=>chooseHiddenSpawn(center,candidates.filter(free),minimumDistance-tolerance,isVisible);
  for(let ring=0;ring<10&&minimumDistance+ring*12<=Math.SQRT2*half;ring++){
    const candidates=[];
    for(let i=0;i<24;i++){
      candidates.push(hiddenWaveSpawn(center,baseAngle+i*Math.PI/12,minimumDistance+ring*12+(i%3)*3));
    }
    const hidden=pick(candidates);
    if(hidden)return hidden;
  }
  // A small map can have safe spaces at the boundary between search rings.
  const edge=[];
  for(let i=0;i<64;i++){
    const angle=baseAngle+i*Math.PI/32;
    const distance=half/Math.max(Math.abs(Math.sin(angle)),Math.abs(Math.cos(angle)));
    edge.push(clampToMap(hiddenWaveSpawn(center,angle,distance),bounds));
  }
  return pick(edge);
}
