import {test} from "node:test";
import assert from "node:assert/strict";
import {validScene,defaultLevel} from "../level-json.js";

test("only use saved scenes with valid spawn points and lighting at startup",()=>{
  const scene={player:{x:0,z:1},enemies:[{x:2,z:3}],sun:1,sky:2};
  assert.ok(validScene(scene));
  for(const invalid of [null,{}, {...scene,enemies:null}, {...scene,player:{}}, {...scene,enemies:[null]}, {...scene,sky:-1}]){
    assert.ok(!validScene(invalid));
  }
});

test("a stalled level download can be cancelled on startup",async t=>{
  const controller=new AbortController();
  t.mock.method(globalThis,"fetch",async (url,{signal})=>{
    assert.equal(signal,controller.signal);
    return new Promise((resolve,reject)=>signal.addEventListener("abort",()=>reject(signal.reason)));
  });
  const request=defaultLevel(data=>data,controller.signal);
  controller.abort();
  await assert.rejects(request,{name:"AbortError"});
});
