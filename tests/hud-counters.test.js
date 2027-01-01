import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createAnimatedCounter,createHudCounters} from "../hud-counters.js";
test("generic counters smoothly rise, fall and settle",()=>{
  const c=createAnimatedCounter(1);
  assert.deepEqual(c.set(5,0),{value:5,direction:0});
  assert.deepEqual(c.set(15,1),{value:5,direction:1});
  assert.deepEqual(c.read(1.5),{value:10,direction:1});
  assert.deepEqual(c.read(2),{value:15,direction:0});
  assert.deepEqual(c.set(7,3),{value:15,direction:-1});
  assert.deepEqual(c.read(3.5),{value:11,direction:-1});
  assert.deepEqual(c.read(4),{value:7,direction:0});
});
test("rapid increases continue from current value, resets snap without animation",()=>{
  const c=createAnimatedCounter(1);
  c.set(0,0);
  c.set(10,1);
  assert.deepEqual(c.set(20,1.5),{value:5,direction:1});
  assert.deepEqual(c.read(2),{value:12.5,direction:1});
  assert.deepEqual(c.set(2,2.1,false),{value:2,direction:0});
});
test("DOM counters animate in both directions and clear the motion when settled",()=>{
  const tokens=new Set(),field={isConnected:true,textContent:"",classList:{add:key=>tokens.add(key),toggle:(key,value)=>value?tokens.add(key):tokens.delete(key)}};
  const hud=createHudCounters();
  hud.set(field,4,0,{suffix:"/7"});
  assert.equal(field.textContent,"4/7");
  hud.set(field,6,1,{suffix:"/7"});
  assert.ok(tokens.has("counter-up"));
  hud.tick(1.4);
  assert.equal(field.textContent,"5/7");
  hud.tick(1.8);
  assert.equal(field.textContent,"6/7");
  assert.ok(!tokens.has("counter-up"));
  hud.set(field,3,2,{suffix:"/7"});
  assert.ok(tokens.has("counter-down"));
  hud.tick(2.8);
  assert.equal(field.textContent,"3/7");
  assert.ok(!tokens.has("counter-down"));
});

test("all counter direction styles change motion only, never colour or glow",()=>{
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,selector])=>/\.counter-(up|down)\b/.test(selector));
  assert.ok(rules.length>=2);
  for(const [,selector,declarations] of rules){
    assert.doesNotMatch(declarations,/(?:^|;)\s*(?:color|text-shadow|background(?:-color)?|filter|opacity)\s*:/i,selector);
  }
  assert.match(css,/\.counter-up\{animation:hud-counter-bob \.14s/);
  assert.match(css,/\.counter-down\{animation:hud-counter-bob \.14s[^}]*reverse/);
});

test("reference inventory has five compact slots, white outline icons and live counts",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const row=html.match(/<div id="attack-choice"[\s\S]*?<\/div>/)[0];
  const slots=[...row.matchAll(/<button([^>]+)>([\s\S]*?)<\/button>/g)];
  assert.equal(slots.length,5);
  const expected=["data-weapon=\"arrow\"","data-item=\"health\"","data-item=\"shield\"","data-item=\"invincible\"","data-item=\"speed\""];
  slots.forEach(([,attrs,body],i)=>{
    assert.ok(attrs.includes(expected[i]));
    assert.ok(attrs.includes('data-slot="'+(i+1)+'"'));
    assert.doesNotMatch(body,/inventory-index/);
    assert.match(body,/<b(?: id="volley-count")?>0<\/b>/);
  });
  assert.match(slots[0][1],/data-selected="true"/);
  assert.match(source,/inventorySampleCounts=\[24,3,2,5,8\]/);
  assert.match(source,/button\.querySelector\("b"\)\.textContent=count/);
  assert.match(source,/volley-count"\)\.textContent=String\(shown\)/);
  assert.match(source,/selectInventorySlot\(slot\.button\)/);
  assert.match(source,/selectInventorySlot\(arrowButton\)/);
  assert.match(css,/\.inventory-row svg\{[^}]*fill:none;stroke:currentColor/);
  assert.match(css,/\.inventory-row button\[data-selected="true"\][^{]*\{[^}]*border-color:var\(--shade/);
  assert.match(css,/\.inventory-row button\[data-selected="true"\]::after/);
  assert.doesNotMatch(css,/#attack-choice b\[hidden\]/);
});

test("inventory style migration applies approved palette without changing old bottom alignment",()=>{
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const defaults=source.match(/const inventoryDefaults=(\{[^;]+\});/)[1];
  const migration=source.match(/function upgradeBoard\(settings,source\)\{\s*(if\(source\?\.inventoryStyleVersion!==2\)\{[\s\S]*?\n  \})/)[1];
  const apply=new Function("settings","source","const inventoryDefaults="+defaults+";"+migration+";return settings;");
  const upgraded=apply({inventoryColour:0xffb609,inventoryOffset:31},{});
  assert.equal(upgraded.inventoryColour,0x15171d);
  assert.equal(upgraded.inventoryShade,0xff8b32);
  assert.equal(upgraded.inventoryStyleVersion,2);
  assert.equal(upgraded.inventoryOffset,31);
  const custom={...upgraded,inventoryColour:0x333333,inventorySize:92};
  assert.deepEqual(apply({...custom},custom),custom);
});

test("inventory pane border, appearance and sizing controls are independently saved and bound to the live preview",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const defaults=new Function("return "+source.match(/const inventoryDefaults=(\{[^;]+\});/)[1])();
  const bounds=new Function("return "+source.match(/const inventoryBounds=(\{[^;]+\});/)[1])();
  assert.equal(defaults.inventoryPaneBorderColour,0xffffff);
  assert.ok(defaults.inventoryPaneBorderOpacity>=70);
  for(const [key,value] of Object.entries(defaults)){
    assert.ok(bounds[key]&&value>=bounds[key][0]&&value<=bounds[key][1],key);
    assert.ok(html.includes('id="editor-'+key+'-value"'),key);
    if(/(Colour|Shade)$/.test(key))assert.ok(html.includes('data-floor-key="'+key+'"'),key);
    else {
      const input=html.match(new RegExp('<input id="editor-'+key+'" type="range" min="([^"]+)" max="([^"]+)"'));
      assert.ok(input,key);assert.deepEqual(input.slice(1).map(Number),bounds[key]);
    }
  }
  assert.match(source,/rgba\(b.inventoryPaneBorderColour,b.inventoryPaneBorderOpacity\)/);
  assert.match(source,/for\(const row of \[\$\("attack-choice"\),\$\("inventory-preview"\)\]\)/);
  assert.match(css,/border:var\(--pane-border-width,1px\) solid var\(--pane-border,#ffffffcc\)/);
  for(const key of ["pane-padding","pane-radius","slot-ratio","icon-gap","icon-stroke","count-size","slot-height-ratio","marker-width"])assert.ok(css.includes("var(--"+key),key);
});

test("compact unlabeled slots are centered vertically without losing stock counts or selection",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const game=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  assert.doesNotMatch(html,/inventory-index|editor-inventoryIndex(?:Size|Colour)/);
  const rule=css.match(/\.inventory-row button\{([^}]+)\}/)[1];
  assert.match(rule,/align-items:center/);
  assert.match(rule,/padding:0;/);
  assert.match(rule,/height:calc\(var\(--slot\)\*var\(--slot-height-ratio,\.82\)\)/);
  assert.match(game,/inventorySlotHeightRatio:\.82/);
  assert.match(game,/"slot-height-ratio":b.inventorySlotHeightRatio/);
});

test("inventory glyphs have explicit equal sides and counts use regular sans-serif proportions",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const row=html.match(/<div id="attack-choice"[\s\S]*?<\/div>/)[0];
  assert.equal((row.match(/preserveAspectRatio="xMidYMid meet"/g)||[]).length,6);
  const rule=css.match(/\.inventory-row button>span\{([^}]+)\}/)[1];
  assert.match(rule,/width:var\(--glyph-side\);height:var\(--glyph-side\)/);
  assert.match(rule,/flex:0 0 var\(--glyph-side\)/);
  const counts=css.match(/\.inventory-row b\{([^}]+)\}/)[1];
  assert.match(counts,/Arial,"Segoe UI",system-ui,sans-serif/);
  assert.match(counts,/font-stretch:normal/);
  assert.match(counts,/flex:0 0 auto/);
});

test("editor shows the full live inventory without allowing actions when simulation is paused",()=>{
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const update=source.slice(source.indexOf("function updateAttackChoice()"),source.indexOf("function sendNetworkOrder"));
  assert.match(update,/const editing=mode==="editor"&&!editingHome,usable=canUseArrowMode\(\)&&!editingHome/);
  assert.match(update,/el.hidden=!editing&&!usable/);
  assert.match(update,/el.inert=editing&&!usable/);
  assert.match(update,/classList.toggle\("weapon-only",Boolean\(coop\)\)/);
  assert.match(update,/const disabled=!left\|\|!usable/);
  assert.match(source,/ResizeObserver\(syncInventoryEditorPlacement\)/);
  assert.match(css,/left:var\(--inventory-editor-left,50%\)/);
  assert.match(css,/var\(--inventory-editor-bottom,0px\)/);
  assert.match(css,/#attack-choice\[inert\] button\{pointer-events:none\}/);
});
