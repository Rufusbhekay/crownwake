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

test("inventory has five regular slots and a conditional dynamite slot",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const bottom=html.match(/<div id="attack-choice"[\s\S]*?<\/div>/)[0];
  const above=html.match(/<div id="ch-attack-choice"[\s\S]*?<\/div>/)[0];
  assert.equal((bottom.match(/<button/g)||[]).length,4);
  assert.equal((above.match(/<button/g)||[]).length,2);
  assert.match(above,/data-weapon="arrow"/);
  assert.match(above,/data-item="invincible"/);
  assert.doesNotMatch(bottom,/data-weapon="arrow"|data-item="invincible"/);
  const slots=[...(bottom+above).matchAll(/<button([^>]+)>([\s\S]*?)<\/button>/g)].sort((a,b)=>Number(a[1].match(/data-slot="(\d+)"/)[1])-Number(b[1].match(/data-slot="(\d+)"/)[1]));
  assert.equal(slots.length,6);assert.match(slots[5][1],/hidden disabled/);
  const expected=["data-weapon=\"arrow\"","data-item=\"health\"","data-item=\"shield\"","data-item=\"invincible\"","data-item=\"speed\"","data-item=\"dynamite\""];
  slots.forEach(([,attrs,body],i)=>{
    assert.ok(attrs.includes(expected[i]));
    assert.ok(attrs.includes('data-slot="'+(i+1)+'"'));
    assert.doesNotMatch(body,/inventory-index/);
    assert.match(body,/<b(?: id="volley-count")?>0<\/b>/);
  });
  assert.match(slots[0][1],/data-selected="true"/);
  assert.match(source,/inventorySampleCounts=\[24,3,2,5,8,1\]/);
  assert.match(source,/button\.querySelector\("b"\)\.textContent=count/);
  assert.match(source,/volley-count"\)\.textContent=String\(shown\)/);
  assert.match(source,/selectInventorySlot\(slot\.button\)/);
  assert.match(source,/selectInventorySlot\(arrowButton\)/);
  assert.match(css,/\.inventory-row svg\{[^}]*fill:none;stroke:currentColor/);
  assert.match(css,/\.inventory-row button:is\(\[data-selected="true"\],\[aria-pressed="true"\],:enabled:active\)\{[^}]*background:transparent;border-color:transparent/);
  assert.match(css,/\.inventory-row button:is\(\[data-selected="true"\],\[aria-pressed="true"\],:enabled:active\)::after\{content:none\}/);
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
  assert.match(source,/rgba\(pane\("PaneBorderColour"\),pane\("PaneBorderOpacity"\)\)/);
  assert.match(source,/for\(const row of \[\$\("attack-choice"\),\$\("ch-attack-choice"\),\$\("inventory-preview"\),\$\("inventory-overhead-preview"\)\]\)/);
  assert.match(css,/border:var\(--pane-border-width,1px\) solid var\(--pane-border,#ffffffcc\)/);
  for(const key of ["pane-padding","pane-radius","slot-ratio","icon-gap","icon-stroke","count-size","slot-height-ratio"])assert.ok(css.includes("var(--"+key),key);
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
  assert.match(game,/"slot-height-ratio":pane\("SlotHeightRatio"\)/);
});

test("inventory glyphs have explicit equal sides and counts use regular sans-serif proportions",()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const row=html.match(/<div id="attack-choice"[\s\S]*?<\/div>/)[0]+html.match(/<div id="ch-attack-choice"[\s\S]*?<\/div>/)[0];
  assert.equal((row.match(/preserveAspectRatio="xMidYMid meet"/g)||[]).length,7);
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
  assert.match(update,/inventoryVisible=editing\|\|usable/);
  assert.match(update,/inventory.hidden=!inventoryVisible\|\|Boolean\(coop\)/);
  assert.match(update,/row.inert=editing&&!usable/);
  assert.match(update,/classList.toggle\("weapon-only",Boolean\(coop\)\)/);
  assert.match(update,/const disabled=!left\|\|!usable/);
  assert.match(source,/ResizeObserver\(syncInventoryEditorPlacement\)/);
  assert.match(css,/left:var\(--inventory-editor-left,50%\)/);
  assert.match(css,/var\(--inventory-editor-bottom,0px\)/);
  assert.match(css,/\.inventory-row\[inert\] button\{pointer-events:none\}/);
});


test("both frosted panes have independent blur and tint opacity",()=>{
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  assert.match(source,/inventoryPaneOpacity:48,inventoryPaneBlur:8/);
  assert.match(source,/rgba\(pane\("PaneColour"\),pane\("PaneOpacity"\)\)/);
  assert.match(source,/setProperty\("--pane-blur",pane\("PaneBlur"\)\+"px"\)/);
  assert.match(css,/#attack-choice,#inventory-preview,#ch-attack-choice,#inventory-overhead-preview\{[^}]*backdrop-filter:blur\(var\(--pane-blur,8px\)\)/);
  assert.doesNotMatch(css,/\.inventory-row\{[^}]*backdrop-filter:/);
  assert.match(source,/inventorySlots=\[\.\.\.chInventory.children,\.\.\.inventory.children\]/);
  assert.match(source,/inventorySlots.filter\(button=>button.dataset.item\)/);
});

test("CH attack pane follows selected soldiers, hides offscreen, and keeps action stocks shared",()=>{
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const fn=source.slice(source.indexOf("function updateCHInventoryPosition()"),source.indexOf("function sendNetworkOrder"));
  const point={x:0,y:0,z:0,copy(p){Object.assign(this,p);return this},project(){return this}};
  const chInventory={hidden:false,style:{transform:""}};
  const soldiers=[
    {position:{x:-.4,y:-.5,z:0},visible:true,userData:{alive:true,companyId:0}},
    {position:{x:.6,y:-.5,z:0},visible:true,userData:{alive:true,companyId:1}}
  ];
  const blueprints={inventoryOverheadSize:65,inventorySize:64,inventoryOverheadSlotRatio:1.2,inventorySlotRatio:1.6,inventorySpacing:4,inventoryOverheadPanePadding:7,inventoryOverheadPaneBorderWidth:1,inventoryOverheadSpacing:4,inventoryOverheadSlotHeightRatio:.82,inventorySlotHeightRatio:1.25,inventoryOverheadOffset:8};
  const run=new Function("inventoryVisible","selectedCompanyId","inventoryEditorSpace","viewWidth","viewHeight","followers","soldierSettings","chInventoryPoint","camera","chInventory","blueprints","coop",fn+";updateCHInventoryPosition();");
  const apply=(company,area=null)=>run(true,company,area,1000,600,soldiers,{chSize:0},point,{},chInventory,blueprints,null);
  apply(0);assert.equal(chInventory.hidden,false);assert.match(chInventory.style.transform,/translate\(300px,/);
  apply(1);assert.match(chInventory.style.transform,/translate\(800px,/);
  apply(1,{width:500,height:600});assert.equal(chInventory.hidden,true);
  soldiers[1].visible=false;apply(1);assert.equal(chInventory.hidden,true);
  assert.match(source,/camera.updateMatrixWorld\(\);\s*updateCHInventoryPosition\(\)/);
});

test("Both inventories use icon-only selection on their independent frosted panes",()=>{
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const overhead=css.match(/\.inventory-overhead\{([^}]+)\}/)[1];
  assert.doesNotMatch(overhead,/padding:0|background:transparent|border:0/);
  assert.match(overhead,/64px \* var\(--overhead-scale/);
  const floating=css.match(/\.inventory-row button:is\(\[data-selected="true"\],\[aria-pressed="true"\],:enabled:active\)\{([^}]+)\}/)[1];
  assert.match(floating,/background:transparent;border-color:transparent/);
  assert.match(css,/\.inventory-row button:is\(\[data-selected="true"\],\[aria-pressed="true"\],:enabled:active\)::after\{content:none\}/);
  assert.match(css,/\.inventory-row button:is\(\[data-selected="true"\],\[aria-pressed="true"\],:enabled:active\)>span\{color:var\(--shade,#ff8b32\)\}/);
  assert.doesNotMatch(css,/\.inventory-row button[^{}]*\{[^}]*background:var\(--face/);
  assert.match(css,/\.inventory-row\{[^}]*border:var\(--pane-border-width/);
  const section=html.match(/<summary>CH &amp; EN overhead<\/summary>[\s\S]*?<\/div><\/details>/)[0];
  for(const key of ["inventoryOverheadSize","inventoryOverheadOffset","hud-size","hud-offset"])assert.ok(section.includes('id="editor-'+key+'"'),key);
  assert.match(source,/slot=Math.min\(64\*scale,room\//);
});

test("overhead arrow preserves its original outline while dagger and bomb remain solid",()=>{
  const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.match(css,/\.inventory-overhead svg:is\(\.glyph-dagger,\.glyph-invincible\)\{fill:currentColor\}/);
  assert.match(css,/\.inventory-row svg\{[^}]*fill:none/);
  const above=html.match(/<div id="ch-attack-choice"[\s\S]*?<\/div>/)[0];
  assert.match(above,/glyph-invincible[^>]*><circle[^>]*\/><path fill="none"/);
  assert.match(above,/class="glyph-arrow"[^>]*><path d="M4 20 20 4M13 4h7v7M4 9l6-6M4 3h6v6M2 16l6 6M5 13l6 6"\/>/);
  assert.match(above,/class="glyph-dagger"[^>]*><path[^>]*d="[^"]+Z"/);
  assert.doesNotMatch(css,/\.inventory-overhead svg:is\([^)]*\.glyph-arrow[^)]*\)\{fill:currentColor/);
});


test("floating pane inherits legacy bottom controls once and saves its independent values, including zero",()=>{
 const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
 const migration=source.slice(source.indexOf('for(const suffix of ["PaneColour"'),source.indexOf('  if(source?.gemShaftCornerColor'));
 const seed=new Function("settings","source",migration+";return settings");
 const bottom={inventoryPaneColour:0x112233,inventoryPaneOpacity:0,inventoryPaneBlur:16,inventoryPaneBorderColour:0xaabbcc,inventoryPaneBorderOpacity:65,inventoryPaneBorderWidth:2,inventoryPaneRadius:6,inventoryPanePadding:10,inventorySpacing:12,inventorySlotRatio:1.35,inventorySlotHeightRatio:1,inventorySlotRadius:8,inventoryIcon:55,inventoryIconGap:12,inventoryIconStroke:2,inventoryIconColour:0x112233,inventoryCountSize:20,inventoryCountColour:0xeeeeee,inventoryShade:0x112299};
 const legacy=seed({...bottom},bottom);
 assert.equal(legacy.inventoryOverheadPaneColour,0x112233);
 assert.equal(legacy.inventoryOverheadPaneOpacity,0);
 assert.equal(legacy.inventoryOverheadPaneBlur,16);
 assert.equal(legacy.inventoryOverheadSpacing,12);
 assert.equal(legacy.inventoryOverheadIcon,55);
 assert.equal(legacy.inventoryOverheadSlotRatio,1.35);
 assert.equal(legacy.inventoryOverheadShade,0x112299);
 const saved={...legacy,inventoryOverheadPaneBlur:0,inventoryOverheadPaneColour:0,inventoryOverheadPanePadding:0,inventoryPaneBlur:24,inventoryOverheadIcon:70,inventoryOverheadSlotRatio:1.5,inventoryOverheadSlotHeightRatio:.7,inventoryOverheadShade:0,inventoryOverheadIconColour:0xabcdef,inventoryOverheadCountSize:30};
 assert.deepEqual(seed({...saved},saved),saved);
 const defaults=new Function("return "+source.match(/const inventoryDefaults=(\{[^;]+\});/)[1])();
 const paint=source.slice(source.indexOf("function paintInventory()"),source.indexOf("for(const key of Object.keys(inventoryDefaults)){",source.indexOf("function paintInventory()")));
 const maps={};
 const ids=["attack-choice","ch-attack-choice","inventory-preview","inventory-overhead-preview"];
 for(const id of ids)maps[id]={classList:{contains:()=>id.includes("overhead")||id==="ch-attack-choice"},style:{values:{},setProperty(k,v){this.values[k]=v}},querySelector:()=>null};
 new Function("blueprints","$",paint+"} paintInventory();")({...defaults,...saved},id=>maps[id]);
 for(const id of ["attack-choice","inventory-preview"]){
   assert.equal(maps[id].style.values["--pane-blur"],"24px");
   assert.equal(maps[id].style.values["--pane-padding"],"10px");
   assert.equal(maps[id].style.values["--slot-ratio"],1.35);
   assert.equal(maps[id].style.values["--glyph"],.55);
   assert.equal(maps[id].style.values["--shade"],"#112299");
 }
 for(const id of ["ch-attack-choice","inventory-overhead-preview"]){
   assert.equal(maps[id].style.values["--pane-blur"],"0px");
   assert.equal(maps[id].style.values["--pane-padding"],"0px");
   assert.equal(maps[id].style.values["--pane-bg"],"rgba(0,0,0,0)");
   assert.equal(maps[id].style.values["--slot-ratio"],1.5);
   assert.equal(maps[id].style.values["--slot-height-ratio"],.7);
   assert.equal(maps[id].style.values["--glyph"],.7);
   assert.equal(maps[id].style.values["--shade"],"#000000");
   assert.equal(maps[id].style.values["--icon-colour"],"#abcdef");
   assert.equal(maps[id].style.values["--count-size"],.3);
 }
});

test("floating icon selector adjusts bomb and arrow independently in game and editor preview",async()=>{
 const source=readFileSync(new URL("../game.js",import.meta.url),"utf8");
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const defaults=new Function("return "+source.match(/const inventoryDefaults=(\{[^;]+\});/)[1])();
 const state={...defaults,arrowHudSize:1.25,daggerArrowHudSize:.8};
 const nodes=new Map(),groups=["all","weapon","bomb"].map(value=>({dataset:{floatingIconSize:value},hidden:false}));
 let weapon="arrow";
 function style(){return {values:{},setProperty(key,value){this.values[key]=value}}}
 function slot(){const span={style:style()},label={};return {dataset:{},span,querySelector:k=>k==="small"?label:span}}
 for(const id of ["attack-choice","inventory-preview","ch-attack-choice","inventory-overhead-preview"]){
  const overhead=id.includes("overhead")||id==="ch-attack-choice",bomb=slot(),arrow=slot();
  nodes.set(id,{classList:{contains:()=>overhead},style:style(),bomb,arrow,querySelector:k=>overhead?(k.includes("invincible")?bomb:arrow):null});
 }
 const $=id=>{if(!nodes.has(id))nodes.set(id,{value:id==="editor-floating-icon-target"?"all":"",textContent:""});return nodes.get(id)};
 const block=source.slice(source.indexOf("function paintInventory()"),source.indexOf("const supplies=new Map",source.indexOf("function paintInventory()")));
 const colourKeys=new Set(Object.keys(defaults).filter(k=>/(Colour|Shade)$/.test(k)));
 const editKey=k=>weapon==="dagger"?"daggerArrowHudSize":k;
 const {paintInventory}=new Function("blueprints","inventoryDefaults","inventoryColourKeys","inventoryPercentKeys","$","document","THREE","activeWeapon","activeWeaponSettings","editWeaponKey",block+"return {paintInventory};")(
  state,defaults,colourKeys,new Set(),$,{querySelectorAll:()=>groups},{MathUtils:{clamp:(v,min,max)=>Math.min(max,Math.max(min,v))}},()=>weapon,()=>({arrowHudSize:state[editKey("arrowHudSize")]}),editKey);
 const target=$("editor-floating-icon-target");
 const glyph=(id,which)=>Math.round(nodes.get(id)[which].span.style.values["--glyph"]*10000)/10000;
 const select=value=>{target.value=value;target.onchange();assert.deepEqual(groups.filter(g=>!g.hidden).map(g=>g.dataset.floatingIconSize),[value])};
 const arrowInput=$("editor-floating-weapon-icon-size"),bombInput=$("editor-inventoryOverheadBombScale");
 assert.match(html,/<select id="editor-floating-icon-target">/);
 assert.equal(glyph("ch-attack-choice","arrow"),.45);
 assert.equal(glyph("ch-attack-choice","bomb"),.36);
 select("bomb");bombInput.valueAsNumber=1.6;bombInput.oninput();
 assert.equal(state.arrowHudSize,1.25);
 assert.equal(glyph("ch-attack-choice","bomb"),.576);
 assert.equal(glyph("inventory-overhead-preview","bomb"),.576);
 select("weapon");arrowInput.oninput({target:{valueAsNumber:1.5}});
 assert.equal(state.inventoryOverheadBombScale,1.6);
 assert.equal(glyph("ch-attack-choice","arrow"),.54);
 assert.equal(glyph("inventory-overhead-preview","arrow"),.54);
 assert.equal(glyph("ch-attack-choice","bomb"),.576);
 assert.equal($("editor-arrow-hud-size").value,1.5);
 assert.equal(nodes.get("attack-choice").style.values["--glyph"],.36);
 assert.equal(nodes.get("ch-attack-choice").style.values["--slot-ratio"],1.2);
 weapon="dagger";paintInventory();
 assert.equal($("editor-floating-weapon-option").textContent,"Dagger");
 arrowInput.oninput({target:{valueAsNumber:1.1}});
 assert.equal(state.daggerArrowHudSize,1.1);
 assert.equal(state.arrowHudSize,1.5);
 assert.equal(state.inventoryOverheadBombScale,1.6);
 const {sharedHudSettings}=await import("../settings-management.js");
 const published=sharedHudSettings(state);
 assert.equal(published.inventoryOverheadBombScale,1.6);
 assert.equal(published.arrowHudSize,1.5);
 assert.equal(published.daggerArrowHudSize,1.1);
});
