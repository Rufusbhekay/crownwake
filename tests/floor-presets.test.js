import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

test("floor copies update from the current canvas without loading over edits",()=>{
  const source=fs.readFileSync(new URL("../game.js",import.meta.url),"utf8");
  const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const controls={};
  const $=id=>{
    assert.equal(html.split('id="'+id+'"').length,2,id);
    return controls[id]??={replaceChildren(...options){this.options=options}};
  };
  let saved;
  const context=vm.createContext({$,Option:class{constructor(text){this.text=text}},
    gridDefaults:{gridScale:.65},lightBounds:{gridScale:[.1,5]},blueprints:{},refreshEditor(){},
    migrateRetiredFloor(){},localStorage:{getItem:()=>saved,setItem:(key,data)=>saved=data}});
  const start=source.indexOf("const staggeredPreset=");
  vm.runInContext(source.slice(start,source.indexOf('$("floor-style").onchange',start)),context);
  const floor=context.blueprints,list=$("floor-preset"),name=$("floor-name");
  const select=index=>{list.selectedIndex=index;list.onchange()};
  const copy=title=>{name.value=title;name.oninput();$("floor-copy").onclick()};
  $("floor-load").onclick();
  copy("Sand");
  copy("Slate");
  floor.pavingGrey=0xb08a69;
  floor.gridScale=1.22;floor.pavingStyle=7;floor.pavingMix=200;floor.pavingNoise=200;
  select(1);
  assert.equal(floor.gridScale,1.22);
  assert.equal($("floor-update").disabled,false);
  $("floor-update").onclick();
  assert.equal(JSON.parse(saved).length,2);
  assert.equal(JSON.parse(saved)[1].settings.gridScale,.65);
  floor.pavingMix=0;floor.pavingNoise=0;floor.gridScale=.5;floor.pavingGrey=1;
  vm.runInContext("wireFloorPresets()",context);
  select(1);
  $("floor-load").onclick();
  assert.equal(floor.gridScale,1.22);
  assert.equal(floor.pavingGrey,0xb08a69);
  assert.equal(floor.pavingMix,200);
  assert.equal(floor.pavingNoise,200);
  name.value="Slate";name.oninput();
  assert.equal($("floor-update").disabled,true);
  const previous=saved;
  $("floor-update").onclick();
  select(0);
  assert.equal($("floor-update").disabled,true);
  $("floor-update").onclick();
  assert.equal(saved,previous);
  const latest=JSON.parse(saved);
  latest[0].settings.gridScale=1.45;
  saved=JSON.stringify(latest);
  select(1);
  $("floor-load").onclick();
  assert.equal(floor.gridScale,1.45);
});
