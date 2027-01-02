import test from "node:test";
import assert from "node:assert/strict";
import {careerEntries,careerSelectionCards,careerMap,careerLevelFromURL,careerLevelURL} from "../career-levels.js";
const level=(size,depth)=>({settings:{mapSize:size,mapDepth:depth},scene:{player:{x:0,z:0},enemies:[{x:10,z:10}]},models:[{x:0,z:10}]});
test("Career offers separate level snapshots and does not invent unavailable levels",()=>{
  const primary=level(5,5),copy=level(5,7);
  const entries=careerEntries(primary,copy);
  assert.equal(entries[0].level,primary);
  assert.equal(entries[1].level,copy);
  assert.equal(careerEntries(primary,null)[1].level,null);
  assert.notEqual(careerMap(primary).match(/polygon points="([^"]+)"/)[1],careerMap(copy).match(/polygon points="([^"]+)"/)[1]);
  assert.doesNotMatch(careerMap(copy),/<circle/);
  assert.equal(careerMap(null),"");
});
test("Career URLs isolate the level while preserving unrelated parameters",()=>{
  const base="https://example.com/game/?access=abc#main";
  assert.equal(careerLevelFromURL(base),0);
  for(const n of [1,2]){
    const url=careerLevelURL(base,n);
    assert.equal(careerLevelFromURL(url),n);
    assert.equal(url.searchParams.get("access"),"abc");
    assert.equal(careerLevelURL(url,0).href,base);
  }
  assert.equal(careerLevelFromURL(base.replace("?access","?careerLevel=3&access")),0);
});

import {careerPropLayout} from "../career-preview.js";
test("Career miniatures emphasise real grates, preserve positions and exclude props and spawn points",()=>{
  const source=level(5,7);
  source.models=[
    {key:"builtin:drop-grate",x:0,z:0,adjustment:{cells:[48,24],cellReferenceSize:1}},
    {key:"builtin:drop-grate",x:20,z:10,adjustment:{rotation:[0,Math.sin(Math.PI/8),0,Math.cos(Math.PI/8)]}},
    {key:"builtin:coin-v3",x:5,z:5},
    {key:"builtin:drop-grate",x:100,z:100}
  ];
  const before=JSON.stringify(source),layout=careerPropLayout(source);
  assert.equal(layout.grates.length,2);
  assert.equal(Math.max(layout.width,layout.depth),10);
  assert.equal(layout.grates[0].x,0);
  assert.ok(layout.grates[0].hx>layout.grates[0].hz);
  assert.ok(layout.grates[0].hz>3.6*layout.scale);
  assert.ok(Math.abs(layout.grates[1].rotation-Math.PI/4)<1e-9);
  assert.equal(layout.grates[1].x,20*layout.scale);
  assert.equal(JSON.stringify(source),before);
  assert.equal(careerPropLayout(level(5,5)).grates.length,0);
  assert.equal(careerPropLayout(null),null);
});
test("Enlarged preview grates stay inside rectangular and rotated square map edges",()=>{
  for(const depth of [5,7]){
    const source=level(5,depth);
    source.models=[{key:"builtin:drop-grate",x:depth===5?49:40,z:0,adjustment:{cells:[72,72]}}];
    const layout=careerPropLayout(source),g=layout.grates[0];
    assert.ok(g);
    const corners=layout.corners;
    for(const dx of [-g.hx,g.hx])for(const dz of [-g.hz,g.hz]){
      const p={x:g.x+dx,z:g.z+dz};
      for(let i=0;i<4;i++){
        const a=corners[i],b=corners[(i+1)%4];
        assert.ok((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)>=-1e-9);
      }
    }
  }
});

import {CAREER_SLAB_HEIGHT,CAREER_GRATE_EMPHASIS,careerFloorSettings} from "../career-preview.js";
test("Career prop thickness and grate scale reflect visual-only refinements",()=>{
  assert.ok(Math.abs(CAREER_SLAB_HEIGHT-.68*.30)<1e-9);
  assert.ok(Math.abs(CAREER_GRATE_EMPHASIS/2.15-1.20)<1e-9);
  const source=level(5,7);
  source.models=[{key:"builtin:drop-grate",x:0,z:0}];
  const layout=careerPropLayout(source);
  assert.ok(Math.abs(layout.grates[0].hx/layout.scale/3.6-CAREER_GRATE_EMPHASIS)<1e-9);
  const settings={pavingStyle:7,pavingGrey:0x727272,showGridLines:false};
  assert.equal(careerFloorSettings(settings).pavingStyle,6);
  assert.equal(careerFloorSettings(settings).showGridLines,true);
  assert.equal(settings.pavingStyle,7);
  assert.equal(settings.showGridLines,false);
});

import {resolveCareerLevels} from "../career-levels.js";
test("Career uses published grate locations and duplicates the current level instead of a stale placeholder",()=>{
  const old=level(5,5);
  const published=level(5,5);published.models=[{key:"builtin:drop-grate",x:-17,z:13},{key:"builtin:drop-grate",x:22,z:-3}];
  const {primary,copy}=resolveCareerLevels({published,bundledPrimary:old,bundledCopy:structuredClone(old)});
  assert.equal(primary,published);
  assert.deepEqual(copy,published);assert.notEqual(copy,published);
  assert.deepEqual(careerPropLayout(primary).grates,careerPropLayout(copy).grates);
  copy.models[0].x=9;assert.equal(primary.models[0].x,-17);
});
test("Saved duplicate positions remain independent of subsequent primary edits; new authored bundled maps are preserved",()=>{
  const original=level(5,5),published=level(5,7),copy=level(7,5);
  original.models=[{key:"builtin:drop-grate",x:1,z:2}];
  published.models=[{key:"builtin:drop-grate",x:8,z:12}];
  copy.models=[{key:"builtin:drop-grate",x:-10,z:-12}];
  let resolved=resolveCareerLevels({published,bundledPrimary:original,bundledCopy:copy,savedOriginal:original,savedCopy:copy});
  assert.equal(resolved.primary,published);assert.equal(resolved.copy,copy);
  const g=careerPropLayout(resolved.copy).grates[0];assert.equal(g.x,copy.models[0].x*careerPropLayout(copy).scale);
  resolved=resolveCareerLevels({bundledPrimary:original,bundledCopy:copy});
  assert.equal(resolved.copy,copy);
  resolved=resolveCareerLevels({bundledPrimary:original,draft:published});
  assert.equal(resolved.primary,published);assert.deepEqual(resolved.copy,published);
});

test("latest local Level 1 draft takes precedence over the archived original without a publish",()=>{
 const draft={settings:{grateGapColor:0x112233,gridScale:.9}},savedOriginal={settings:{grateGapColor:0,gridScale:1}},savedCopy={settings:{grateGapColor:0,gridScale:1}};
 const resolved=resolveCareerLevels({draft,savedOriginal,savedCopy});
 assert.equal(resolved.primary,draft);assert.equal(resolved.copy,savedCopy);
 assert.equal(resolveCareerLevels({published:savedOriginal,draft,savedOriginal,savedCopy}).primary,savedOriginal);
});

test("Career level rail displays planned slots without making them playable",()=>{
  const primary=level(5,5),copy=level(5,7);
  const entries=careerEntries(primary,copy),cards=careerSelectionCards(entries);
  assert.equal(cards.length,5);
  assert.deepEqual(cards.map(card=>card.id),[1,2,3,4,5]);
  assert.deepEqual(cards.map(card=>!!card.level),[true,true,false,false,false]);
  assert.equal(cards[2].subtitle,"Coming soon");
  assert.equal(entries.length,2);
  assert.equal(careerSelectionCards(careerEntries(primary,null))[1].level,null);
  assert.equal(careerSelectionCards([...entries,{id:6,level:primary}]).length,6);
});


import {readFileSync} from "node:fs";
test("flat Career tiles are 15 percent smaller with symmetric centred selection brackets",()=>{
 const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 const tile=css.match(/#title-screen \.career-level-card\{([^}]+)\}/)[1];
 assert.match(tile,/width:clamp\(26\.35px,3\.57vw,45\.9px\);height:clamp\(26\.35px,3\.57vw,45\.9px\)/);
 assert.match(tile,/box-shadow:none/);
 const selected=css.match(/#title-screen \.career-level-card\[aria-pressed=true\]\{([^}]+)\}/)[1];
 assert.match(selected,/box-shadow:none/);
 const outline=css.match(/#title-screen \.career-level-card\[aria-pressed=true\]::after\{([^}]+)\}/)[1];
 assert.match(outline,/inset:-6px/);
 for(const corner of ["left top","right top","left bottom","right bottom"]){
   assert.ok(outline.includes(corner+"/13px 4px"));
   assert.ok(outline.includes(corner+"/4px 13px"));
 }
 assert.match(outline,/filter:none/);
});


test("All non-gameplay menus use square flat surfaces without overriding battle or editor UI",()=>{
 const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
 const flat=css.slice(css.indexOf("/* Flat menu design system."));
 const rule=flat.match(/:is\(#title-screen,#end-screen\),\s*:is\(#title-screen,#end-screen\) \*,\s*:is\(#title-screen,#end-screen\) \*::before,\s*:is\(#title-screen,#end-screen\) \*::after\{([^}]+)\}/)[1];
 assert.match(rule,/border-radius:0!important/);
 assert.match(rule,/box-shadow:none!important/);
 assert.doesNotMatch(flat,/#hud\b|#arena\b|#editor-panel\b|\.inventory-row/);
 assert.match(flat,/#title-screen #room-menu\{[^}]*background:#252b32eb/);
 assert.match(flat,/#end-screen\{background:#18232d;color:#f6f6f6/);
 assert.match(flat,/#title-screen #match-progress::-webkit-progress-value\{[^}]*border-radius:0/);
 assert.match(css,/#title-screen \.hq-top nav\{[^}]*backdrop-filter:blur\(14px\)/);
});
