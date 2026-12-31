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
