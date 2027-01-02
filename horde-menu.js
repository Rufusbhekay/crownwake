import {grateCornerPreference} from "./grate-appearance.js?v=d596a066f286";
import {createCareerPreview} from "./career-preview.js?v=831b5062f566";
import {careerEntries,careerMap,careerSelectionCards} from "./career-levels.js?v=f231704edfd3";
import {heroes as hordeProfiles,progress,heroValues,buyOrChoose} from "./horde-roster.js?v=fd6753a0843f";
import {createHordeInspection} from "./horde-inspection.js?v=741a15c04af0";
import {arrowDefaults} from "./arrow-projectile.js?v=506bbadb0b68";
export {hordeProfiles};
const symbols = {
  gear:'<path d="M9 2h6l.8 3.2 2 .9 2.8-1.7 2.8 4.9-2.5 2.2v2.9l2.5 2.2-2.8 4.9-2.8-1.7-2 .9L15 24H9l-.8-3.3-2-.9-2.8 1.7-2.8-4.9 2.5-2.2v-2.9L.6 9.3l2.8-4.9 2.8 1.7 2-.9Z"/><circle cx="12" cy="13" r="4"/>',
  chevron:'<path d="m5 9 7 7 7-7"/>',
  rotate:'<path d="M4 9C7 4 20 6 21 12s-10 8-16 4l-2-2m0 5v-5h5M10 9v6l5-3Z"/>',
  edit:'<path d="m3 17 14-14 4 4-14 14H3zm11-11 4 4"/>',
  swords: '<path d="m3 3 4 1 13 16m-5-1 5-5M4 20l5-6m-6 0 6 6m5-11 4-5 3-1-1 4-4 5M3 3l1 4 6 6"/>',
  players: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-2a5 5 0 0 1 5-4h4a5 5 0 0 1 5 4v2M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6"/>',
  play: '<path fill="currentColor" d="M6 3v18l15-9z"/>',
  group: '<path d="m2 9 4-2 4 2v10l-4 2-4-2zm12 0 4-2 4 2v10l-4 2-4-2zM8 6V4l4-2 4 2v2M2 9l4 2 4-2M6 11v10m8-12 4 2 4-2m-4 2v10"/>',
  book: '<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  bolt: '<path d="M13 2 3 14h8l-1 8L21 10h-8l1-8Z"/>',
  arrow: '<path d="M4 20 20 4M13 4h7v7M4 14v6h6M8 16l-5-1m5 1 1 5"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="2" fill="currentColor" stroke="none"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/><path d="M12 14v4" stroke="#252b2b" stroke-width="2.5" stroke-linecap="round"/>',
  speed: '<circle cx="16" cy="4" r="2"/><path d="M7 9l4-2 4 2 2 3h4M14 9l-4 5 5 2-3 5M10 14l-4 5H2M2 11h4M4 6h3"/>',
  health: '<path d="M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6z"/>',
  range: '<circle cx="12" cy="12" r="8"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="1"/>',
  move: '<path d="m4 3 5 17 3-7 8-3zM15 15l6 6"/>',
  box: '<path d="M3 7 12 2l9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7 5l9 5v4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>'
};

function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + symbols[name] + '</svg>';
}

const byId = id => document.getElementById(id);
const profileFor = id => hordeProfiles.find(h => h.id === id);
export const HORDE_PAGE_SIZE=8;
export function collectionPage(profiles,owned,filter,page,pageSize=HORDE_PAGE_SIZE){
  const list=filter==="owned"?profiles.filter(p=>owned.includes(p.id)):profiles;
  const pages=Math.max(1,Math.ceil(list.length/pageSize));
  const index=Math.max(0,Math.min(Math.floor(Number(page)||0),pages-1));
  return {page:index,pages,total:list.length,visible:list.slice(index*pageSize,(index+1)*pageSize)};
}
export const STAT_SEGMENTS=18;
export const ARROW_STAT_MAX=360;
export function statSegments(value,max){
  return Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(STAT_SEGMENTS,Math.round(value/max*STAT_SEGMENTS))):0;
}
// Interpolate from the currently displayed fill (not zero or the previous target).
// A mid-animation selection can therefore reverse without jumping.
export const STAT_ANIMATION_MS=480;
export function interpolateStatSegments(from,to,elapsed,duration=STAT_ANIMATION_MS){
  const t=duration<=0?1:Math.max(0,Math.min(1,elapsed/duration));
  return from+(to-from)*(t*t*(3-2*t));
}
const statMeterStates=new WeakMap();
function setStatMeter(row,target,animate){
  const meter=row.querySelector(".hq-meter");
  let state=statMeterStates.get(row);
  if(!state){
    state={value:target,target,frame:0,bars:[...meter.querySelectorAll("i")]};
    statMeterStates.set(row,state);
    animate=false;
  }
  if(animate&&state.target===target)return;
  if(state.frame)cancelAnimationFrame(state.frame);
  state.frame=0;
  state.target=target;
  const paint=value=>{
    state.value=value;
    for(let i=0;i<state.bars.length;i++){
      const fill=Math.max(0,Math.min(1,value-i));
      state.bars[i].style.setProperty("--stat-fill",String(fill));
      state.bars[i].classList.toggle("on",fill===1);
    }
    meter.dataset.fill=String(value);
  };
  if(!animate||state.value===target){paint(target);return}
  const start=state.value,started=performance.now();
  const tick=now=>{
    const elapsed=now-started;
    paint(interpolateStatSegments(start,target,elapsed));
    state.frame=elapsed<STAT_ANIMATION_MS?requestAnimationFrame(tick):0;
  };
  state.frame=requestAnimationFrame(tick);
}
export function updateMenuCoins(){
  byId("menu-coins").textContent=progress.coins.toLocaleString("en-US").replaceAll(","," ");
}
// A card is an inspection link, not a purchase or an equip action.
function heroTile(profile,account,inspect,selected){
  const tile=document.createElement("button");
  const chosen=account.choice===profile.id,owned=account.owned.includes(profile.id);
  tile.type="button";tile.value=profile.id;tile.className="horde-card";
  tile.classList.toggle("equipped",chosen);
  tile.classList.toggle("locked",!owned);
  tile.setAttribute("aria-pressed",String(selected===profile.id));
  tile.style.setProperty("--tint","#"+profile.tint.toString(16).padStart(6,"0"));
  tile.style.setProperty("--secondary","#"+profile.secondary.toString(16).padStart(6,"0"));
  tile.setAttribute("aria-label",profile.name+(chosen?", equipped":owned?", owned":", locked, "+profile.price+" coins"));
  tile.innerHTML='<span class="card-model"><span class="card-id"></span><span class="card-fallback" aria-hidden="true"><i></i><i></i><i></i><i></i></span><img alt="" hidden><span class="card-equipped" aria-hidden="true" hidden>✓</span><span class="card-lock" aria-hidden="true" hidden></span></span><span class="card-footer"><span><strong></strong><small></small></span><span class="card-status"></span></span>';
  tile.querySelector(".card-id").textContent=String(profile.id).padStart(2,"0");
  tile.querySelector("strong").textContent=profile.name.slice(4);
  tile.querySelector("small").textContent=profile.tag;
  tile.querySelector(".card-equipped").hidden=!chosen;
  const lock=tile.querySelector(".card-lock");
  lock.hidden=owned;lock.innerHTML=icon("lock");
  const status=tile.querySelector(".card-status");
  if(owned){status.classList.add("owned");status.textContent=chosen?"Equipped":"Owned"}
  else{status.classList.add("hq-balance");status.innerHTML="<i aria-hidden='true'></i>"+profile.price.toLocaleString("en-US")}
  tile.onclick=()=>inspect(profile);
  return tile;
}

export function initHordeMenu(settings,launch,getMatchCapacity=()=>settings.multiplayerHordeCount??10,releaseVersion=0,getModel=()=>null,career={}) {
  const screen=byId("title-screen"),canvas=byId("menu-stage"),choices=byId("horde-choices");
  const action=byId("hero-action"),notice=byId("hero-notice");
  let account=progress,busy=false;
  const walletNote=byId("wallet-note");
  async function wallet(action,hero){
    const res=await fetch("./player-wallet.php",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,hero}),signal:AbortSignal.timeout(7000),redirect:"error",cache:"no-store"});
    const data=await res.json();
    if(!res.ok)throw Error(data.error||"Wallet unavailable");
    return data;
  }
  function walletStatus(){
    walletNote.textContent=account.coins+" multiplayer coins · Earn 1 per 10 seconds connected with another player. Keep this browser’s cookies to retain access.";
  }
  let selected=profileFor(account.choice),view="home",gameMode="solo",filter="all",page=0,galleryRevision=0;
  const thumbnailCache=new Map();
  const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  const pageSize=()=>HORDE_PAGE_SIZE;
  let inspection;
  const inspectionCanvas=byId("horde-inspection-stage");
  const getInspection=()=>inspection??=createHordeInspection(inspectionCanvas,getModel,(settings.chBodyGradient??0)/100);
  const modeButton=byId("menu-mode"),modeLabel=byId("menu-mode-label"),playButton=byId("quick-play");
  const syncMode=()=>{
    const solo=gameMode==="solo", name=solo?"Solo":"Multiplayer", alternative=solo?"Multiplayer":"Solo";
    modeLabel.textContent=name;
    modeButton.setAttribute("aria-label","Game mode: "+name+". Switch to "+alternative);
    playButton.setAttribute("aria-label","Play "+name);
  };
  modeButton.onclick=()=>{gameMode=gameMode==="solo"?"multiplayer":"solo";syncMode()};
  syncMode();
  const room=initMatch(()=>account,launch,getMatchCapacity,releaseVersion);
  for(const profile of hordeProfiles){
    const values=heroValues(settings,profile.id);
    Object.assign(profile,{tint:values.chHorde1Color,secondary:values.chHorde1SecondaryColor,
      speed:values.chSeekSpeed,attack:values.chDamage,health:values.chHealth,count:values.chSoldierCount,
      arrow:settings.startingArrows??arrowDefaults.startingArrows});
  }
  function refreshOwnership(){
    byId("menu-coins").textContent=account.coins.toLocaleString("en-US").replaceAll(","," ");
    byId("menu-coins").parentElement.title=account===progress?"Solo coins":"Multiplayer coins";
    byId("roster-unlocked").textContent=account.owned.length+" / "+hordeProfiles.length+" unlocked";
  }
  function updateAction(){
    const owned=account.owned.includes(selected.id),chosen=account.choice===selected.id;
    const missing=selected.price-account.coins;
    action.disabled=busy||chosen||(!owned&&missing>0);
    action.textContent=busy?"Please wait":chosen?"Equipped":owned?"Select horde":"";
    action.setAttribute("aria-label",busy?"Please wait":chosen?"Equipped":owned?"Select horde":"Buy "+selected.name+" for "+selected.price+" coins");
    byId("inspect-ownership").textContent=chosen?"Equipped":owned?"Owned":"Locked";
    if(!owned&&!busy){
      const price=document.createElement("span");
      price.className="hq-balance";
      price.innerHTML="<i aria-hidden='true'></i>"+selected.price.toLocaleString("en-US");
      price.setAttribute("aria-label",selected.price+" coins");
      action.append(price);
    }
    notice.textContent=chosen?"Currently equipped":owned?"Owned and ready to equip":missing>0?missing.toLocaleString("en-US")+" more coins needed":"Unlock this horde";
  }
  action.onclick=async()=>{
    if(action.disabled||room.active()||view!=="play")return;
    if(account!==progress){
      const current=account,hero=selected.id;
      busy=true;updateAction();
      try{
        Object.assign(current,await wallet("choose",hero));
        if(account===current){walletStatus();refreshOwnership();if(view==="play")renderGallery()}
      }catch{
        busy=false;updateAction();notice.textContent="Could not confirm. Reopen multiplayer to check.";return;
      }
      busy=false;updateAction();return;
    }
    if(!buyOrChoose(selected)){
      notice.textContent="Could not save. Check browser storage.";
      return;
    }
    refreshOwnership();renderGallery();updateAction();
  };
  for (const node of screen.querySelectorAll("[data-symbol]")) node.innerHTML=icon(node.dataset.symbol);
  function syncPortrait(){
    const portrait=byId("inspect-portrait-image"),src=thumbnailCache.get([selected.id,selected.tint,selected.secondary].join(":"));
    portrait.hidden=!src;
    if(src)portrait.src=src;
  }
  function renderGallery(focusId){
    const revision=++galleryRevision,collection=collectionPage(hordeProfiles,account.owned,filter,page,pageSize());
    const {visible,pages,total}=collection;page=collection.page;
    if(!visible.some(p=>p.id===selected.id)&&visible.length)select(visible[0]);
    choices.replaceChildren(...visible.map(p=>heroTile(p,account,inspect,selected.id)));
    for(const button of byId("horde-filter").querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.filter===filter));
    byId("roster-prev").disabled=page===0;
    byId("roster-next").disabled=page===pages-1;
    byId("roster-page-label").textContent=(total?String(page*pageSize()+1).padStart(2,"0")+"–"+String(page*pageSize()+visible.length).padStart(2,"0"):"00")+" / "+total;
    const dots=byId("roster-pages");dots.replaceChildren();
    for(let index=0;index<pages;index++){
      const dot=document.createElement("button");dot.type="button";
      dot.setAttribute("aria-label","Page "+(index+1));dot.setAttribute("aria-current",index===page?"page":"false");
      dot.onclick=()=>changePage(index);dots.append(dot);
    }
    const renderNext=index=>{
      if(revision!==galleryRevision||view!=="play"||index>=visible.length)return;
      const p=visible[index],tile=choices.children[index],key=[p.id,p.tint,p.secondary].join(":");
      try{
        if(!thumbnailCache.has(key))thumbnailCache.set(key,getInspection().thumbnail(p));
        const img=tile.querySelector("img");img.src=thumbnailCache.get(key);img.hidden=false;
        tile.querySelector(".card-fallback").hidden=true;
        if(p.id===selected.id)syncPortrait();
      }catch(error){console.warn("Using horde card fallback",error);return}
      requestAnimationFrame(()=>renderNext(index+1));
    };
    requestAnimationFrame(()=>renderNext(0));
    if(focusId)choices.querySelector('button[value="'+focusId+'"]')?.focus({preventScroll:true});
  }
  function changePage(index){page=index;renderGallery()}
  byId("roster-prev").onclick=()=>changePage(page-1);
  byId("roster-next").onclick=()=>changePage(page+1);
  for(const button of byId("horde-filter").querySelectorAll("button"))button.onclick=()=>{
    filter=button.dataset.filter;page=0;renderGallery();button.focus({preventScroll:true});
  };
  function caption(){
    byId("selected-horde-name").textContent=selected.name;
    byId("selected-horde-tag").textContent=account!==progress?"Multiplayer":selected.tag;
  }
  function select(profile){
    if(room.active()||!profile)return;
    selected=profile;
    caption();syncPortrait();
    canvas.dataset.unit=profile.tint;
    byId("room-horde").textContent=profile.name;
    const portrait=byId("room-change").firstElementChild;
    portrait.dataset.id=profile.id;
    portrait.style.setProperty("--tint","#"+profile.tint.toString(16).padStart(6,"0"));
    canvas.dataset.count=profile.count;
    canvas.dataset.secondary=profile.secondary;
    canvas.dataset.speed=profile.speed;
    byId("inspect-id").querySelector("span").textContent="Horde "+String(profile.id).padStart(2,"0")+" / "+hordeProfiles.length;
    byId("inspect-id").querySelector("i").style.background="#"+profile.tint.toString(16).padStart(6,"0");
    const name=byId("inspect-name");
    const suffix=document.createElement("span");suffix.textContent=profile.name.slice(4);
    name.replaceChildren(document.createTextNode("The "),suffix);
    byId("inspect-tag").textContent=profile.tag;
    byId("inspect-count").textContent=profile.count+" units";
    const descriptions={Fast:"Quick on the move, ready to outpace the opposition.",Balanced:"A balanced horde ready for the arena.",Resilient:"Built for endurance in the arena.",Powerful:"A formidable horde with powerful attacks.",Rapid:"Quick attacks keep pressure on the opposition."};
    byId("inspect-description").textContent=descriptions[profile.tag]??"Inspect this horde before entering the arena.";
    const stats=byId("menu-horde-stats");
    for(const [label,key,symbol,max] of [["Health","health","health",100],["Speed","speed","bolt",3],["Attack","attack","swords",30],["Arrow","arrow","arrow",ARROW_STAT_MAX]]){
      let row=stats.querySelector('[data-stat="'+key+'"]');
      if(!row){
        row=document.createElement("div");row.dataset.stat=key;row.setAttribute("role","img");
        row.innerHTML=icon(symbol)+'<span class="stat-label"></span><div class="hq-meter" aria-hidden="true">'+Array.from({length:STAT_SEGMENTS},()=>"<i></i>").join("")+'</div><strong></strong>';
        stats.append(row);
      }
      const value=Number(profile[key]),display=Number(value.toFixed(2))+(key==="speed"?"×":"");
      row.setAttribute("aria-label",row.title=label+" "+display+(key==="arrow"?" / "+ARROW_STAT_MAX:""));
      row.querySelector(".stat-label").textContent=label;
      row.querySelector("strong").textContent=display+(key==="arrow"?"/"+ARROW_STAT_MAX:"");
      const lit=statSegments(value,max);
      setStatMeter(row,lit,view==="play"&&!reducedMotion.matches);
    }
    updateAction();
  }
  let careerSelection=1,careerPreview;
  const careerCanvas=byId("career-stage"),careerFallback=byId("career-map-fallback");
  const prevLevel=byId("career-previous"),nextLevel=byId("career-next");
  prevLevel.innerHTML=icon("back");nextLevel.innerHTML=icon("next");
  function switchCareer(delta){
    const index=levels.findIndex(entry=>entry.id===careerSelection),available=levels.filter(entry=>entry.level);
    if(!available.length)return;
    const i=available.findIndex(entry=>entry.id===levels[index]?.id);
    careerSelection=available[(i+delta+available.length)%available.length].id;refreshCareerDetail();
  }
  prevLevel.onclick=()=>switchCareer(-1);nextLevel.onclick=()=>switchCareer(1);
  function showCareerPreview(level){
    careerFallback.hidden=true;careerCanvas.hidden=false;
    if(!level){careerCanvas.hidden=true;return}
    careerPreview??=createCareerPreview(careerCanvas);
    careerPreview.show({...level,settings:{...level.settings,grateCornerMarks:grateCornerPreference(globalThis.localStorage,level.settings.grateCornerMarks)}});
  }
  careerCanvas.addEventListener("previewerror",()=>{
    careerCanvas.hidden=true;careerFallback.hidden=false;
    careerFallback.innerHTML=careerMap(levels.find(entry=>entry.id===careerSelection)?.level);
  });
  const levels=careerEntries(career.primary,career.copy);
  const levelButtons=byId("career-levels");
  function refreshCareer(){
    const available=levels.filter(entry=>entry.level).length;
    byId("career-available").textContent=available+" levels available";
    prevLevel.disabled=nextLevel.disabled=available<2;
    levelButtons.replaceChildren(...careerSelectionCards(levels).map(entry=>{
      const button=document.createElement("button");
      button.type="button";button.className="career-level-card";
      button.dataset.level=String(entry.id);button.disabled=!entry.level;
      button.dataset.available=String(!!entry.level);
      button.setAttribute("aria-pressed",String(entry.id===careerSelection));
      button.textContent=String(entry.id).padStart(2,"0");button.setAttribute("aria-label",entry.title+(entry.level?"":", coming soon"));
      button.onclick=()=>{careerSelection=entry.id;refreshCareerDetail();};
      return button;
    }));
    refreshCareerDetail();
  }
  function refreshCareerDetail(){
    const selected=levels.find(entry=>entry.id===careerSelection);
    for(const button of levelButtons.children)button.setAttribute("aria-pressed",String(Number(button.dataset.level)===careerSelection));
    byId("career-level-number").textContent="LEVEL "+String(selected.id).padStart(2,"0");
    byId("career-level-name").textContent=selected.title;
    showCareerPreview(selected.level);
    byId("career-level-info").textContent=selected.level?selected.level.settings.mapSize+" × "+(selected.level.settings.mapDepth??selected.level.settings.mapSize)+" map tiles":"This level could not be loaded.";
    byId("career-play").disabled=!selected.level;
    byId("career-status").textContent="";
  }
  byId("career-play").onclick=()=>{
    if(view!=="career"||byId("career-play").disabled)return;
    byId("career-play").disabled=true;
    Promise.resolve(career.launch?.(careerSelection)).catch(error=>{
      byId("career-status").textContent=error.message||"Could not open level.";byId("career-play").disabled=false;
    });
  };
  byId("open-career").onclick=()=>show("career");
  function show(next,{preserve=false,focusId}={}){
    if(next===view&&next!=="play")return;
    if(room.active())room.leave();
    galleryRevision++;
    inspection?.hide();
    if(next!=="career"&&careerPreview){careerPreview.dispose();careerPreview=null}
    if(next==="home"||next==="career")account=progress;
    if(next==="home"||next==="room")select(profileFor(account.choice));
    view=canvas.dataset.view=screen.dataset.view=next;
    byId("open-lobby").setAttribute("aria-pressed",String(view==="home"||view==="room"));
    byId("open-hordes").setAttribute("aria-pressed",String(view==="play"||view==="detail"));
    byId("horde-select").hidden=view!=="play";
    byId("career-screen").hidden=view!=="career";
    byId("open-career").setAttribute("aria-pressed",String(view==="career"));
    byId("horde-inspection").hidden=true;
    // The shared preview canvas also supplies gallery thumbnails while hidden.
    byId("menu-home").hidden=view!=="room";
    byId("room-menu").hidden=view!=="room";
    byId("hq-info").hidden=view!=="play";
    byId("mode-cards").hidden=view!=="home";
    byId("back-home").hidden=view==="home"||view==="play"||view==="career";
    screen.scrollTop=0;
    refreshOwnership();
    if(view==="play"){
      if(!preserve){filter="all";select(profileFor(account.choice));page=Math.floor((account.choice-1)/pageSize())}
      renderGallery(focusId);
      if(!focusId)byId("horde-filter").querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    }else{
      // Keep gallery thumbnails but free its WebGL resources outside the collection.
      if(inspection){inspection.dispose();inspection=null}
      if(view==="career"){refreshCareer();levelButtons.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});return;}
      const focus=view==="home"?"quick-play":matchMedia("(pointer:coarse)").matches?"room-change":"campaign-match";
      byId(focus).focus({preventScroll:true});
    }
  }
  function inspect(profile){
    if(busy)return;
    select(profile);
    for(const tile of choices.children)tile.setAttribute("aria-pressed",String(Number(tile.value)===profile.id));
  }
  inspectionCanvas.addEventListener("previewerror",()=>{byId("inspect-preview-fallback").hidden=false});
  byId("inspect-rotate").onclick=()=>inspection?.rotate();
  refreshOwnership();select(selected);
  playButton.onclick=()=>byId(gameMode==="solo"?"begin":"go-multi").click();
  byId("open-hordes").onclick=()=>show("play",{preserve:view==="play"});
  byId("go-multi").onclick=async()=>{
    show("room");
    const button=byId("campaign-match"),change=byId("room-change");
    button.disabled=change.disabled=true;
    walletNote.textContent="Connecting to multiplayer…";
    try{
      const player=await wallet("open");
      if(view!=="room")return;
      account=player;
      refreshOwnership();select(profileFor(player.choice));walletStatus();
      button.disabled=change.disabled=false;
    }catch{walletNote.textContent="Multiplayer unavailable. Return home and try again."}
  };
  byId("open-home").onclick=()=>show("home");
  byId("open-lobby").onclick=()=>show(view==="play"&&account!==progress?"room":"home");
  byId("back-home").onclick=()=>show(view==="play"&&account!==progress?"room":"home");
  byId("room-change").onclick=()=>show("play");
  const panel=byId("menu-panel");
  for(const button of screen.querySelectorAll("[data-panel]")){
    button.onclick=()=>{
      if(room.active())room.leave();
      const name=button.dataset.panel;
      if(name==="Shop"){
        show("play");
        const hero=hordeProfiles.find(hero=>!account.owned.includes(hero.id))??profileFor(account.choice);
        filter="all";select(hero);page=Math.floor((hero.id-1)/pageSize());renderGallery(hero.id);return;
      }
      const content={
        Leaderboard:"Rankings are not available yet.",
        Settings:"Sound"
      };
      byId("panel-name").textContent=name==="Leaderboard"?"Ranks":name;
      byId("panel-body").textContent=content[name];
      byId("menu-settings-controls").hidden=name!=="Settings";
      byId("menu-sound").hidden=name!=="Settings";
      byId("training").hidden=view!=="home";
      byId("panel-body").hidden=name==="Settings";
      panel.showModal();
    };
  }
  document.addEventListener("keydown",event=>{
    if(screen.classList.contains("hidden")||event.defaultPrevented||panel.open)return;
    if(event.key==="Escape"){
      if(room.active())return room.leave();
      return show(view==="play"&&account!==progress?"room":"home");
    }
    if(view!=="play"||event.altKey||event.ctrlKey||event.metaKey)return;
    const tile=event.target.closest(".horde-card");
    if(!tile)return;
    const columns=getComputedStyle(choices).gridTemplateColumns.split(" ").length;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
    if(delta===undefined)return;
    event.preventDefault();
    const index=[...choices.children].indexOf(tile),next=index+delta;
    if(next>=0&&next<choices.children.length)choices.children[next].focus({preventScroll:true});
  });
}

function initMatch(getAccount,launch,getMatchCapacity,releaseVersion){
  const options=byId("match-options"),search=byId("match-search"),cancel=byId("cancel-match");
  const title=byId("room-title"),note=byId("match-note"),status=byId("match-status");
  let current=null;
  function clear(s){
    clearTimeout(s.poll);clearInterval(s.timer);clearTimeout(s.deadline);
    current=null;
  }
  function leave(){
    const s=current;
    if(!s)return;
    clear(s);
    s.send("leave").catch(()=>{});
    options.hidden=false;search.hidden=true;title.textContent="Multiplayer";
    byId("room-change").disabled=false;
    byId("back-home").hidden=false;
    s.card.focus({preventScroll:true});
  }
  function begin(card){
    if(current)return;
    const mode=card.dataset.match,hero=getAccount().choice;
    let cap=Math.max(2,Math.min(10,Math.round(Number(getMatchCapacity())||10)));
    const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
    const s=current={card,mode,cap,hero,balance:getAccount().coins};
    s.send=async(action,extra={})=>{
      const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),3500);
      try{
        const res=await fetch("./quick-match.php",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({mode,token,hero,releaseVersion,capacity:cap,action,...extra}),signal:ctrl.signal,keepalive:action==="leave"});
        if([401,403,423,429].includes(res.status)&&action==="queue"&&s===current){
          leave();
          byId("wallet-note").textContent=res.status===423?"This player is already in a match.":"Could not join. Return home and retry multiplayer.";
          throw Error("Queue rejected");
        }
        if(res.status===409 && action==="queue" && s===current){
          clear(s);location.reload();
        }
        if(!res.ok)throw Error("Queue unavailable");
        const data=await res.json();
        if(!Array.isArray(data.players))throw Error("Invalid queue");
        if(Number.isInteger(data.cap)&&data.cap>=2&&data.cap<=10){cap=data.cap;s.cap=cap}
        return data;
      }finally{clearTimeout(timeout)}
    };
    title.textContent=card.querySelector("b").textContent;
    options.hidden=true;search.hidden=false;byId("room-change").disabled=true;byId("back-home").hidden=true;
    cancel.focus({preventScroll:true});
    let end=Date.now()+25000;
    function update(n,online){
      byId("match-count").textContent=n+" / "+cap;
      status.textContent=online?"Looking for players…":"Reconnecting…";
      note.hidden=online;
      note.textContent=online?"":"Connecting to the lobby…";
    }
    function clock(){
      byId("match-progress").value=Math.max(0,(end-Date.now())/1000);
    }
    function start(data){
      if(s!==current)return;
      clear(s);
      if(data.players.length===1)s.send("leave").catch(()=>{});
      launch({...s,...data});
    }
    async function poll(){
      try{
        const data=await s.send("queue");
        if(current!==s)return;
        if(data.ready)return start(data);
        if(data.players.length>1)clearTimeout(s.deadline);
        end=Math.min(end,Date.now()+data.wait);
        clock();update(Math.min(cap,data.players.length+(data.ai||0)),true);
        s.poll=setTimeout(poll,Math.min(300,data.wait+5));
      }catch{
        if(current!==s)return;
        update(1,false);
        s.poll=setTimeout(poll,1500);
      }
    }
    s.deadline=setTimeout(()=>start({me:0,players:[hero],seed:Date.now(),ai:cap-1,tick:0,moves:[]}),25000);
    update(1,true);clock();s.timer=setInterval(clock,150);

    poll();
  }
  for(const card of options.querySelectorAll("button"))card.onclick=()=>begin(card);
  cancel.onclick=leave;
  window.addEventListener("pagehide",leave);
  return {active:()=>!!current,leave};
}
