import {grateCornerPreference,grateCornerSegments,GRATE_CORNER_COLOUR,GRATE_RIM} from "./grate-appearance.js?v=d596a066f286";
import {FIXED_GRATE_KEY} from "./blueprint-transforms.js?v=08f81803892d";
import {careerPropLayout} from "./career-preview.js?v=68ca2b1a339f";

// Lightweight fallback when WebGL is unavailable: still uses only the
// selected level floor and grates, without gameplay actors or pickups.
export function careerMap(level){
  const layout=careerPropLayout(level);if(!layout)return "";
  const point=p=>[100+p.x*10,100+p.z*10];
  const polygon=layout.corners.map(p=>point(p).map(n=>n.toFixed(2)).join(",")).join(" ");
  const grates=layout.grates.map(g=>{
    const [x,z]=point(g),w=g.hx*20,h=g.hz*20;
    const shaftOuter=(g.shaftHalf+(g.shaftRim??0))*10;
    const cornerSvg=(segments,colour)=>segments.map(([cx,cz,cw,cd])=>'<rect x="'+(x+cx-cw/2).toFixed(2)+'" y="'+(z+cz-cd/2).toFixed(2)+'" width="'+cw.toFixed(2)+'" height="'+cd.toFixed(2)+'" fill="#'+colour.toString(16).padStart(6,"0")+'"/>').join("");
    const outerColour=level.settings.grateCornerColor??GRATE_CORNER_COLOUR;
    const corner=grateCornerPreference(globalThis.localStorage,level.settings.grateCornerMarks)
      ?cornerSvg(grateCornerSegments(w/2,h/2,g.turns),outerColour)+(g.shaftHalf?cornerSvg(grateCornerSegments(shaftOuter,shaftOuter),level.settings.gemShaftCornerColor??outerColour):""):"";
    const shaft=g.shaftHalf?'<rect x="'+(x-g.shaftHalf*10).toFixed(2)+'" y="'+(z-g.shaftHalf*10).toFixed(2)+'" width="'+(g.shaftHalf*20).toFixed(2)+'" height="'+(g.shaftHalf*20).toFixed(2)+'" fill="#'+(level.settings.gemShaftInteriorColor??level.settings.gemShaftEdgeColor??0x334754).toString(16).padStart(6,"0")+'" stroke="#'+(level.settings.gemShaftEdgeColor??0x334754).toString(16).padStart(6,"0")+'"/>':"";
    return '<g transform="rotate('+(-g.rotation*180/Math.PI).toFixed(2)+' '+x.toFixed(2)+' '+z.toFixed(2)+')"><rect x="'+(x-w/2).toFixed(2)+'" y="'+(z-h/2).toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" fill="#303d48" stroke="#'+GRATE_RIM.toString(16)+'"/>'+shaft+corner+'</g>';
  }).join("");
  return '<svg viewBox="0 0 200 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><polygon points="'+polygon+'" fill="#777d78" stroke="#a9b4a9" stroke-width="1"/>'+grates+'</svg>';
}

// Resolve the same snapshots for the preview and for Play. The shipped
// Level 2 was originally just a copy of the bundled fallback (not the live
// published arena). Never use that stale placeholder instead of duplicating
// the current primary. An edited saved copy always takes precedence.
export function resolveCareerLevels({published=null,bundledPrimary=null,bundledCopy=null,savedOriginal=null,savedCopy=null,draft=null}={}){
  const primary=published??draft??savedOriginal??bundledPrimary;
  const placeholder=bundledCopy&&bundledPrimary&&JSON.stringify(bundledCopy)===JSON.stringify(bundledPrimary);
  const copy=savedCopy??(!placeholder&&bundledCopy?bundledCopy:primary?structuredClone(primary):bundledCopy);
  return {primary,copy};
}
export function careerEntries(primary,copy){
  return [
    {id:1,title:"Level 1",subtitle:"Original arena",level:primary},
    {id:2,title:copy?.models?.some(m=>m.key===FIXED_GRATE_KEY)?"Crossroads":"Level 2",subtitle:"Duplicate arena",level:copy}
  ];
}
// Keep the planned five-level strip visible without manufacturing playable maps.
export function careerSelectionCards(entries,plannedCount=5){
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const count=Math.max(plannedCount,...entries.map(entry=>entry.id));
  return Array.from({length:count},(_,i)=>byId.get(i+1)??{
    id:i+1,title:"Level "+(i+1),subtitle:"Coming soon",level:null
  });
}
export function careerLevelFromURL(url){
  const value=new URL(url).searchParams.get("careerLevel");
  return value==="2"?2:value==="1"?1:0;
}
export function careerLevelURL(url,level){
  const next=new URL(url);
  if(level===1||level===2)next.searchParams.set("careerLevel",String(level));
  else next.searchParams.delete("careerLevel");
  return next;
}
