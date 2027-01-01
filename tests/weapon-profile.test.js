import test from "node:test";
import assert from "node:assert/strict";
import {seedDagger,weaponSettings,daggerDefaults,weaponTargetAllowed,equippedWeapon} from "../weapon-profile.js";
import {arrowDefaults,arrowPoint} from "../arrow-projectile.js";
import {planVolley} from "../arrow-volley.js";
import {previewVolley} from "../arrow-aim.js";
import {campaignMatch} from "../campaign-match.js";
import {makeDagger,styleDagger} from "../dagger-model.js";
const origin={x:0,y:.7,z:0},close={x:3,y:.45,z:0},far={x:15,y:.45,z:0};
test("weapon choices have independent settings and compatible defaults",()=>{
 const settings={...arrowDefaults,...daggerDefaults,arrowArc:7,daggerArrowNoFireSize:0,daggerWeaponRange:4,daggerArrowArc:.3,daggerArrowAimRingFade:230};
 assert.equal(equippedWeapon(settings),"arrow");assert.equal(equippedWeapon({...settings,weaponSelection:1}),"dagger");
 const primary=weaponSettings(settings,"dagger");
 assert.equal(primary.arrowArc,.3);assert.equal(primary.arrowAimRingFade,230);
 assert.equal(weaponSettings(settings,"arrow").arrowArc,7);
 assert.equal(weaponTargetAllowed(origin,close,primary,1.8),true);
 assert.equal(weaponTargetAllowed(origin,close,settings,1.8),false);
 assert.equal(weaponTargetAllowed(origin,far,primary,1.8),false);
});
test("dagger preview matches close shot, rejects long shots and has editable flatter arc",()=>{
 const b=weaponSettings({...arrowDefaults,daggerArrowSpread:0,daggerArrowNoFireSize:0,daggerWeaponRange:4,daggerArrowArc:.35},"dagger");
 const shots=planVolley([origin],[close],b,()=>0,1.8);
 assert.equal(shots.length,1);assert.equal(shots[0].shot.weapon,"dagger");
 assert.equal(planVolley([origin],[far],b,()=>0,1.8).length,0);
 const p=previewVolley([{position:{...origin,y:0},userData:{alive:true}}],origin,close,b,1.8);
 assert.equal(p.shot.arc,shots[0].shot.arc);
 assert.deepEqual(arrowPoint(shots[0].shot,Infinity).done,true);
});
test("deterministic campaign dagger command uses only equipped weapon stock",()=>{
 const game=campaignMatch([1,2],123,{weaponSelection:1,chSoldierCount:2,daggerStartingArrows:15,daggerArrowNoFireSize:0,daggerArrowSpread:0});
 const u=game.units[0],arrows=u.volleys;
 game.advance(1,[[1,0,-90,0,2,1]]);
 assert.equal(u.volleys,arrows);assert.equal(u.daggers,13);
 assert.equal(game.arrows.length,2);assert.ok(game.arrows.every(s=>s.weapon==="dagger"));
});
test("dagger visual has independent faceted blade and grip",()=>{
 const d=makeDagger();styleDagger(d,weaponSettings({},"dagger"));
 assert.ok(d.getObjectByName("Dagger_Blade"));assert.ok(d.getObjectByName("Dagger_Guard"));
 assert.equal(d.userData.weapon,"dagger");
});

test("inactive projectile cannot be selected by a network command",()=>{
 const g=campaignMatch([1,2],123,{weaponSelection:1,chSoldierCount:2,daggerStartingArrows:15});
 const u=g.units[0];g.advance(1,[[1,0,-250,0,2,0]]);
 assert.equal(g.arrows.length,0);assert.equal(u.daggers,15);
 const old=campaignMatch([1,2],123,{chSoldierCount:2,daggerStartingArrows:15});
 old.advance(1,[[1,0,-90,0,2,1]]);assert.equal(old.arrows.length,0);assert.equal(old.units[0].daggers,15);
});

test("daggers inherit current arrow settings and range until customized",()=>{
 const saved={arrowArc:8,arrowTrailVisible:false,enStartingArrows:23,arrowDamage:72};
 const d=weaponSettings(seedDagger(saved),"dagger");
 for(const [key,value] of Object.entries(saved))assert.equal(d[key],value);
 assert.equal(weaponTargetAllowed(origin,far,d,1.8),true);
 assert.equal(weaponTargetAllowed(origin,close,d,1.8),false);
 assert.equal(seedDagger({...saved,daggerArrowDamage:11}).daggerArrowDamage,11);
});
