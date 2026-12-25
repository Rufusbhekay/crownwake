import test from "node:test";
import assert from "node:assert/strict";
import {progress,earnCoins,buyOrChoose} from "../horde-roster.js";

test("local awards reject invalid amounts and purchases use roster prices",()=>{
  const initial={...progress};
  try{
    for(const amount of [-1,0,1.2,NaN,Infinity,"10"])assert.equal(earnCoins(amount),false);
    assert.equal(progress.coins,initial.coins);
    assert.equal(buyOrChoose({id:999,price:0}),false);
    assert.equal(buyOrChoose({id:3,price:0}),false);
    progress.coins=Number.MAX_SAFE_INTEGER;
    assert.equal(earnCoins(1),false);
  }finally{Object.assign(progress,initial)}
});
