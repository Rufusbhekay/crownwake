import {heroes as hordeProfiles,progress,heroValues,buyOrChoose} from "./horde-roster.js?v=3bbf06a7ef9b";
export {hordeProfiles};
const symbols = {
  rotate:'<path d="M4 9C7 4 20 6 21 12s-10 8-16 4l-2-2m0 5v-5h5M10 9v6l5-3Z"/>',
  edit:'<path d="m3 17 14-14 4 4-14 14H3zm11-11 4 4"/>',
  swords: '<path d="m3 3 4 1 13 16m-5-1 5-5M4 20l5-6m-6 0 6 6m5-11 4-5 3-1-1 4-4 5M3 3l1 4 6 6"/>',
  players: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-2a5 5 0 0 1 5-4h4a5 5 0 0 1 5 4v2M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6"/>',
  play: '<path fill="currentColor" d="M6 3v18l15-9z"/>',
  group: '<path d="m2 9 4-2 4 2v10l-4 2-4-2zm12 0 4-2 4 2v10l-4 2-4-2zM8 6V4l4-2 4 2v2M2 9l4 2 4-2M6 11v10m8-12 4 2 4-2m-4 2v10"/>',
  book: '<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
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
export function updateMenuCoins(){
  byId("menu-coins").textContent=progress.coins.toLocaleString("en-US").replaceAll(","," ");
}
function heroTile(profile,preview){
  const tile=document.createElement("button");
  tile.value=profile.id;
  tile.style.setProperty("--tint","#"+profile.tint.toString(16).padStart(6,"0"));
  tile.innerHTML='<span class="hero-face"><i class="hero-prism"></i><strong></strong><i class="badge"></i></span>';
  tile.querySelector("strong").textContent=profile.name.slice(4);
  tile.onclick=()=>preview(profile);
  return tile;
}

export function initHordeMenu(settings,launch,getMatchCapacity=()=>settings.multiplayerHordeCount??10,releaseVersion=0) {
  const screen=byId("title-screen"), canvas=byId("menu-stage"), choices=byId("horde-choices");
  const action=byId("hero-action"),notice=byId("hero-notice");
  const pages={home:"begin",play:"open-hordes",room:"campaign-match"};
  let selected=profileFor(progress.choice),view="home";
  const room=initMatch(()=>progress.choice,launch,getMatchCapacity,releaseVersion);
  for(const profile of hordeProfiles){
    const values=heroValues(settings,profile.id);
    Object.assign(profile,{tint:values.chHorde1Color,secondary:values.chHorde1SecondaryColor,
      speed:values.chSeekSpeed,attack:values.chDamage,health:values.chHealth,count:values.chSoldierCount});
  }
  function refreshOwnership(){
    updateMenuCoins();
    document.querySelector(".roster-head span").textContent=progress.owned.length+" / "+hordeProfiles.length+" unlocked";
    for(const tile of choices.children){
      const id=Number(tile.value),owned=progress.owned.includes(id),chosen=progress.choice===id;
      tile.setAttribute("aria-label",profileFor(id).name+(chosen?", chosen":owned?", owned":", locked"));
      const badge=tile.querySelector(".badge");
      badge.hidden=owned&&!chosen;
      badge.classList.toggle("chosen",chosen);
      badge.innerHTML=chosen?
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" stroke="currentColor" stroke-width="4" fill="none"/></svg>':
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="white" stroke-width="3" fill="none"/><rect x="4" y="10" width="16" height="12" rx="2" fill="white"/><path d="M12 14v4" stroke="currentColor" stroke-width="2"/></svg>';
    }
  }
  function updateAction(){
    const owned=progress.owned.includes(selected.id),chosen=progress.choice===selected.id;
    const missing=selected.price-progress.coins;
    action.disabled=chosen||(!owned&&missing>0);
    action.textContent=chosen?"Chosen":owned?"Choose unit":"Buy";
    if(!owned){
      const price=document.createElement("span");
      price.className="hq-balance";
      price.innerHTML="<i></i>"+selected.price.toLocaleString("en-US");
      price.setAttribute("aria-label",selected.price+" coins");
      action.append(price);
    }
    notice.textContent=!owned&&missing>0?missing.toLocaleString("en-US")+" more coins needed":"";
  }
  action.onclick=()=>{
    if(action.disabled||room.active())return;
    if(!buyOrChoose(selected)){
      notice.textContent="Could not save. Check browser storage.";
      return;
    }
    refreshOwnership();
    updateAction();
  };
  for (const node of screen.querySelectorAll("[data-symbol]")) node.innerHTML=icon(node.dataset.symbol);

  function show(next) {
    if (next===view) return;
    if(room.active())room.leave();
    select(profileFor(progress.choice));
    view=canvas.dataset.view=screen.dataset.view=next;
    byId("open-hordes").setAttribute("aria-pressed",String(view==="play"));
    byId("horde-select").hidden=view!=="play";
    byId("room-menu").hidden=view!=="room";
    byId("hq-info").hidden=view!=="play";
    byId("mode-cards").hidden=view!=="home";
    caption();
    byId("back-home").hidden=view==="home";
    screen.scrollTop=0;
    if(view==="play")choices.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest"});
    const focusId=view==="room"&&matchMedia("(pointer:coarse)").matches?"room-change":pages[view];
    byId(focusId).focus({preventScroll:true});
  }

  function caption() {
    byId("selected-horde-name").textContent=selected.name;
    byId("selected-horde-tag").textContent=view==="room"?"Multiplayer":selected.tag;
  }

  function select(profile) {
    if(room.active())return;
    selected=profile;
    for (const button of choices.querySelectorAll("button:enabled")) button.setAttribute("aria-pressed",String(Number(button.value)===profile.id));

    caption();
    canvas.dataset.unit=profile.tint;
    byId("room-horde").textContent=profile.name;
    const portrait=byId("room-change").firstElementChild;
    portrait.dataset.id=profile.id;
    portrait.style.setProperty("--tint","#"+profile.tint.toString(16).padStart(6,"0"));
    canvas.dataset.count=profile.count;
    canvas.dataset.secondary=profile.secondary;
    canvas.dataset.speed=profile.speed;
    const stats=byId("menu-horde-stats");
    for(const [label,key,symbol,max] of [["Speed","speed","speed",3],["Attack","attack","swords",30],["Health","health","health",100],["Soldiers","count","players",40]]){
      let row=stats.querySelector('[data-stat="'+key+'"]');
      if(!row){
        row=document.createElement("div");
        row.dataset.stat=key;
        row.setAttribute("role","img");
        stats.append(row);
        row.innerHTML=icon(symbol)+'<strong></strong><div class="hq-meter" aria-hidden="true"><b></b></div>';
      }
      const display=Number(profile[key].toFixed(2))+(key==="speed"?"\u00d7":"");
      row.setAttribute("aria-label",row.title=label+" "+display);
      row.querySelector("strong").textContent=display;
      row.querySelector("b").style.width=profile[key]/max*100+"%";
    }
    updateAction();
  }
  function cycle(offset) {
    const n=hordeProfiles.length;
    select(hordeProfiles[(hordeProfiles.indexOf(selected)+offset+n)%n]);
  }
  for(const hero of hordeProfiles)choices.append(heroTile(hero,select));
  refreshOwnership();
  select(selected);
  byId("quick-play").onclick=()=>byId("begin").click();
  byId("open-hordes").onclick=()=>show("play");
  byId("go-multi").onclick=()=>show("room");
  byId("back-home").onclick=byId("open-home").onclick=()=>show("home");
  byId("room-change").onclick=()=>{show("play");choices.querySelector('[aria-pressed="true"]').focus()};
  const panel=byId("menu-panel");
  for(const button of screen.querySelectorAll("[data-panel]")){
    button.onclick=()=>{
      if(room.active())room.leave();
      const name=button.dataset.panel;
      if(name==="Shop"){
        show("play");
        if(view!=="play")return;
        select(hordeProfiles.find(hero=>!progress.owned.includes(hero.id))??profileFor(progress.choice));
        choices.querySelector('[aria-pressed="true"]').focus();
        return;
      }
      const content={
        Career:profileFor(progress.choice).name+" · " + progress.owned.length + " of 40 heroes unlocked · "+byId("menu-coins").textContent+" coins",
        Leaderboard:"Rankings are not available yet.",
        Settings:"Sound"
      };
      byId("panel-name").textContent=name;
      byId("panel-body").textContent=content[name];
      byId("menu-sound").hidden=name!=="Settings";
      panel.showModal();
    };
  }
  document.addEventListener("keydown",event=>{
    if(screen.classList.contains("hidden")||event.defaultPrevented)return;
    if(panel.open)return;
    if(event.key==="Escape")return room.active()?room.leave():show("home");
    if(view!=="play")return;
    if(event.target.tagName==="INPUT"||event.altKey||event.ctrlKey||event.metaKey)return;
    if(["ArrowLeft","ArrowRight"].includes(event.key)){
      event.preventDefault();
      cycle(event.key==="ArrowLeft"?-1:1);
      choices.querySelector('[aria-pressed="true"]').focus();
    }
  });
}

function initMatch(getHero,launch,getMatchCapacity,releaseVersion){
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
    const mode=card.dataset.match,hero=getHero();
    let cap=Math.max(2,Math.min(10,Math.round(Number(getMatchCapacity())||10)));
    const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
    const s=current={card,mode,cap,hero};
    s.send=async(action,extra={})=>{
      const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),3500);
      try{
        const res=await fetch("./quick-match.php",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({mode,token,hero,releaseVersion,capacity:cap,action,...extra}),signal:ctrl.signal,keepalive:action==="leave"});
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
