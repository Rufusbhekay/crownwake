import test from "node:test";
import assert from "node:assert/strict";
import {hordeProfiles,collectionPage,statSegments,HORDE_PAGE_SIZE} from "../horde-menu.js";
import {hordeFormation} from "../horde-inspection.js";

test("all forty actual hordes are available in five eight-card collection pages",()=>{
  const all=Array.from({length:5},(_,page)=>collectionPage(hordeProfiles,[1,2],"all",page));
  assert.ok(all.every(p=>p.visible.length===HORDE_PAGE_SIZE&&p.pages===5&&p.total===40));
  assert.deepEqual(all.flatMap(p=>p.visible.map(h=>h.id)),Array.from({length:40},(_,i)=>i+1));
  assert.equal(collectionPage(hordeProfiles,[1,2],"all",90).page,4);
  assert.equal(collectionPage(hordeProfiles,[1,2],"all",-1).page,0);
});
test("owned filter paginates only unlocked profiles and clamps stale pages",()=>{
  const owned=collectionPage(hordeProfiles,[1,2,8],"owned",4);
  assert.equal(owned.page,0);
  assert.deepEqual(owned.visible.map(h=>h.id),[1,2,8]);
  assert.equal(owned.pages,1);
});
test("eight stat segments are proportional and cannot overflow",()=>{
  assert.deepEqual([statSegments(35.2,100),statSegments(2.55,3),statSegments(9,30),statSegments(120,500)],[3,7,2,2]);
  assert.equal(statSegments(-1,100),0);
  assert.equal(statSegments(101,100),8);
  assert.equal(statSegments(NaN,100),0);
});
test("close-up formation uses real unit count, thumbnails use four models",()=>{
  for(let n=1;n<=40;n++){
    const positions=hordeFormation(n);
    assert.equal(positions.length,n);
    assert.equal(new Set(positions.map(p=>p.join(","))).size,n);
    assert.ok(positions.every(pos=>pos.every(Number.isFinite)));
  }
  assert.equal(hordeFormation(40,true).length,4);
});
