import test from "node:test";
import assert from "node:assert/strict";
import {campaignSpawn} from "../campaign-spawn.js";
import {mapBounds,arenaOrigin,clampBattlefield} from "../map-window.js";
import {onGrate} from "../grate-pickups.js";

const panel={x:0,z:0,hx:11,hz:4,c:Math.SQRT1_2,s:Math.SQRT1_2};
test("CH starts vary across rectangular and rotated fields with full formation clearance",()=>{
  let seed=42;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const depth of [5,3]){
    const bounds=mapBounds(arenaOrigin,5,0,depth),quadrants=new Set();
    for(let i=0;i<200;i++){
      const p=campaignSpawn(bounds,[panel],4,[{x:15,z:12}],12,rand);
      assert.ok(p&&!onGrate([panel],p,4));
      assert.deepEqual(clampBattlefield({...p},bounds,4),p);
      assert.ok(Math.hypot(p.x-15,p.z-12)>=16);
      quadrants.add([p.x>0,p.z>0].join());
    }
    assert.equal(quadrants.size,4);
  }
});
test("CH fallback keeps grates excluded even when random attempts all fail",()=>{
  const bounds=mapBounds(arenaOrigin,3,0,4);
  const pick=g=>campaignSpawn(bounds,[g],3,[],10,()=>.5);
  const p=pick(panel);
  assert.ok(p&&!onGrate([panel],p,3));
  assert.equal(pick({...panel,hx:100,hz:100}),null);
});
