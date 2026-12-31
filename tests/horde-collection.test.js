import test from "node:test";
import assert from "node:assert/strict";
import {hordeProfiles,collectionPage,statSegments,HORDE_PAGE_SIZE,STAT_SEGMENTS,ARROW_STAT_MAX,STAT_ANIMATION_MS,interpolateStatSegments} from "../horde-menu.js";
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
test("eighteen stat segments are proportional and arrows use a maximum of 360",()=>{
  assert.deepEqual([statSegments(35.2,100),statSegments(2.55,3),statSegments(9,30),statSegments(120,ARROW_STAT_MAX)],[6,15,5,6]);
  assert.equal(statSegments(-1,100),0);
  assert.equal(statSegments(101,100),STAT_SEGMENTS);
  assert.equal(statSegments(NaN,100),0);
  assert.equal(statSegments(360,ARROW_STAT_MAX),18);
  assert.equal(statSegments(500,ARROW_STAT_MAX),18);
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

test("the roster uses eight cards per page for a four-column, two-row grid",()=>{
  assert.equal(HORDE_PAGE_SIZE,8);
  const all=Array.from({length:5},(_,page)=>collectionPage(hordeProfiles,[1,2],"all",page,HORDE_PAGE_SIZE));
  assert.ok(all.every(p=>p.visible.length===8&&p.pages===5));
  assert.deepEqual(all.flatMap(p=>p.visible.map(h=>h.id)),Array.from({length:40},(_,i)=>i+1));
});


test("stat animation eases up and down from the current displayed value",()=>{
  const half=STAT_ANIMATION_MS/2;
  assert.equal(interpolateStatSegments(6,17,0),6);
  assert.equal(interpolateStatSegments(6,17,half),11.5);
  assert.equal(interpolateStatSegments(6,17,STAT_ANIMATION_MS),17);
  assert.equal(interpolateStatSegments(17,6,half),11.5);
  assert.equal(interpolateStatSegments(17,6,STAT_ANIMATION_MS+100),6);
  assert.equal(interpolateStatSegments(11.5,3,0),11.5);
  assert.equal(interpolateStatSegments(11.5,3,half),7.25);
  assert.equal(interpolateStatSegments(6,6,half),6);
  assert.equal(interpolateStatSegments(6,17,0,0),17);
});
