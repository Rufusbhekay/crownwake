import {arrowDefaults,arrowBounds,blockedArrowTile} from "./arrow-projectile.js?v=506bbadb0b68";

// Independent saved profiles, with exactly one equipped for the level.
// All values are fictional game units.
export const weaponLibrary=Object.freeze({
  arrow:{name:"Arrow"},dagger:{name:"Dagger"}
});
// Landing depth is a shared cosmetic preference, not part of either weapon's
// individual profile or simulation. 100% preserves the former buried-head look.
export const weaponSelectionDefaults={weaponSelection:0,weaponLandingDepth:100};
export const equippedWeapon=settings=>settings?.weaponSelection===1?"dagger":"arrow";
export const weaponStock=weapon=>weapon==="dagger"?"daggers":"volleys";
export const projectileTargetDefaults={arrowAimTrail:true,arrowAimRing:true,arrowAimColor:0xfff5da,arrowAimOpacity:85,
  arrowAimSize:100,arrowAimWidth:.12,arrowAimRingOpacity:95,arrowAimRingWidth:.15,arrowAimRingFade:65,arrowNoFireFade:65,arrowTargetFade:65,arrowGridSize:1,arrowTargetGridSize:1,arrowAimGridVisible:true,arrowAimGridSize:1,arrowAimGridWidth:.5,arrowTargetVisible:true,arrowTargetOpacity:100,arrowTargetSize:100,
  arrowTargetGridVisible:true,arrowTargetGridWidth:1,arrowTargetRingVisible:true,arrowTargetRingWidth:1,arrowTargetColor:0xff423a};
const excluded=new Set(["refillCount","refillRadius","refillSize","refillFloat","refillGlow","refillDelayMin","refillDelayMax","featherRows","featherWidth","featherHeight","featherSpacing","featherPrimary","featherSecondary"]);
const base={...arrowDefaults,...projectileTargetDefaults,arrowHudSize:1,consistentArrowSize:true};
const primary={...Object.fromEntries(Object.entries(base).filter(([key])=>!excluded.has(key))),
  weaponRange:0,ribbonTint:0xd08428}; // Authored ochre grip wrapping; dagger only.
export const daggerKey=key=>"dagger"+key[0].toUpperCase()+key.slice(1);
export const daggerKeys=new Set(Object.keys(primary));
export function weaponPaletteKey(key,weapon,scope="shared"){
  if(scope==="dagger")return daggerKey(key);
  if(scope==="arrow")return key;
  return weapon==="dagger"&&daggerKeys.has(key)?daggerKey(key):key;
}
export const daggerDefaults=Object.fromEntries(Object.entries(primary).map(([key,value])=>[daggerKey(key),value]));
export const daggerBoundsFrom=bounds=>Object.fromEntries([...daggerKeys].filter(k=>typeof primary[k]==="number").map(k=>[daggerKey(k),k==="weaponRange"?[0,12]:k==="arrowNoFireSize"?[0,12]:k==="ribbonTint"?[0,0xffffff]:bounds[k]??arrowBounds[k]]));
export const daggerFlagsFrom=stored=>Object.fromEntries([...daggerKeys].filter(k=>typeof primary[k]==="boolean").map(k=>[daggerKey(k),typeof stored[daggerKey(k)]==="boolean"?stored[daggerKey(k)]:primary[k]]));
const oldDefaults={...primary,arrowArc:.65,arrowCurve:0,arrowStrength:0,arrowScale:1.5,arrowNoFireSize:0,arrowSpread:.35,
  startingArrows:120,enStartingArrows:0,arrowsPerPickup:60,headTint:0xcbd0d5,shaftTint:0xa95b1b,
  frontBandTint:0xe79b27,rearBandTint:0xe79b27,arrowTrailColor:0xffe3bd,weaponRange:4};
// Seed missing fields and replace the original factory profile on older levels.
export function seedDagger(settings={}){
  const legacy=settings.daggerWeaponRange===4&&settings.daggerArrowArc===.65&&
    settings.daggerArrowStrength===0&&settings.daggerArrowNoFireSize===0&&settings.daggerArrowCurve===0;
  const profile={};
  for(const key of daggerKeys){
    const name=daggerKey(key);
    profile[name]=(legacy&&settings[name]===oldDefaults[key]?undefined:settings[name])??settings[key]??primary[key];
  }
  return profile;
}
export function weaponSettings(settings,weapon="arrow"){
  if(weapon!=="dagger")return settings;
  const result={weapon:"dagger"};
  for(const key of daggerKeys)result[key]=settings[daggerKey(key)]??settings[key]??primary[key];
  return result;
}
export function weaponTargetAllowed(from,to,settings,cell){
  const diameter=2*Math.round((settings.arrowNoFireSize??arrowDefaults.arrowNoFireSize)/2);
  return !blockedArrowTile(to,from,cell,diameter)&&
    (settings.weapon!=="dagger"||!settings.weaponRange||Math.hypot(to.x-from.x,to.z-from.z)<=settings.weaponRange*cell);
}
