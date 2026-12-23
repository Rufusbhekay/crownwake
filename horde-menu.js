import {heroes as hordeProfiles,progress,heroValues,buyOrChoose} from "./horde-roster.js?v=8c6aa88db922";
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

export function initHordeMenu(settings) {
  const screen=byId("title-screen"), canvas=byId("menu-stage"), choices=byId("horde-choices");
  const action=byId("hero-action"),notice=byId("hero-notice");
  const pages={intro:"enter-home",home:"begin",play:"open-hordes",room:"room-code"};
  let selected=profileFor(progress.choice),view="intro";
  const room=initRoom(()=>progress.choice);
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
    if(action.disabled||room.busy()||room.active())return;
    if(!buyOrChoose(selected)){
      notice.textContent="Could not save. Check browser storage.";
      return;
    }
    refreshOwnership();
    updateAction();
  };
  for (const node of screen.querySelectorAll("[data-symbol]")) node.innerHTML=icon(node.dataset.symbol);

  function show(next) {
    if (room.busy() || next===view) return;
    if (room.active()) {
      byId("leave-room").focus();
      byId("room-status").textContent="Leave this room first to change screens.";
      return;
    }
    select(profileFor(progress.choice));
    view=canvas.dataset.view=screen.dataset.view=next;
    byId("open-hordes").setAttribute("aria-pressed",String(view==="play"));
    byId("horde-select").hidden=view!=="play";
    byId("room-menu").hidden=view!=="room";
    byId("hq-info").hidden=view!=="play";
    byId("mode-cards").hidden=view!=="home";
    caption();
    byId("back-home").hidden=view==="home"||view==="intro";
    screen.scrollTop=0;
    if(view==="play")choices.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest"});
    const focusId=view==="room"&&matchMedia("(pointer:coarse)").matches?"room-change":pages[view];
    byId(focusId).focus({preventScroll:true});
  }

  function caption() {
    const peer=profileFor(Number(canvas.dataset.rival));
    byId("selected-horde-name").textContent=peer?selected.name.slice(4)+" vs "+peer.name.slice(4):selected.name;
    byId("selected-horde-tag").textContent=view==="room"?"Multiplayer":selected.tag;
    byId("selected-horde-description").textContent=peer?"Two players connected":"";
  }
  canvas.addEventListener("peerchange",caption);

  function select(profile) {
    if(room.busy()||room.active())return;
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
  byId("friends").onclick=byId("go-multi").onclick=()=>show("room");
  byId("enter-home").onclick=byId("back-home").onclick=byId("open-home").onclick=()=>show("home");
  byId("menu-exit").onclick=()=>show("intro");
  byId("room-change").onclick=()=>{show("play");choices.querySelector('[aria-pressed="true"]').focus()};
  const panel=byId("menu-panel");
  for(const button of screen.querySelectorAll("[data-panel]")){
    button.onclick=()=>{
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
    if(view==="intro"||panel.open)return;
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

function initRoom(getHorde) {
  const form = byId("room-form"), input = byId("room-code"), members = byId("room-members");
  const change = byId("room-change"), status = byId("room-status"), copy = byId("copy-room");
  const initial = status.textContent;
  let session = null, timer, pending = false;

  async function request(action, data) {
    const result = await fetch("./api/room", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action, ...data}), keepalive:action === "leave",
      signal:AbortSignal.timeout(8000)
    });
    if (!result.ok || !result.headers.get("content-type")?.includes("application/json"))
      throw new Error("This host does not support rooms. Local Play is available.");
    return result.json();
  }

  function updatePeer(peer) {
    const canvas=byId("menu-stage");
    if (Number(canvas.dataset.rival || 0)===(peer?.id ?? 0)) return;
    if (peer) {
      canvas.dataset.rival=peer.id;
      canvas.dataset.peer=peer.tint;
    } else {
      delete canvas.dataset.rival;
      delete canvas.dataset.peer;
    }
    canvas.dispatchEvent(new Event("peerchange"));
  }
  function lock(locked) {
    for (const button of document.querySelectorAll('#room-change')) button.disabled=locked;
    byId("back-home").hidden=locked;
    byId("title-screen").classList.toggle("in-room",locked);
    if (!locked) updatePeer(null);
  }
  function reset(message) {
    lock(false);
    clearTimeout(timer);
    session = null;
    change.disabled = form.hidden = false;
    members.hidden = true;
    status.textContent = message;
  }

  function leave() {
    if (!session) return;
    request("leave", session).catch(() => {});
    reset(initial);
    input.value = "";
    change.focus();
  }

  async function poll(current, data) {
    if (!data) {
      try { data = await request("poll", current); }
      catch { data = {error:"Connection lost. Please rejoin the room."}; }
    }
    if (current !== session) return;
    if (data.error) return reset(data.error);
    const peer = profileFor(data.peer);
    updatePeer(peer);
    const peerIcon=members.querySelector(".hq-squad");
    peerIcon.dataset.id=peer?.id??0;
    peerIcon.style.setProperty("--tint",peer?"#"+peer.tint.toString(16).padStart(6,"0"):"");
    byId("room-peer").textContent = peer?.name ?? "Waiting for player";
    const message = peer ? "Lobby full. Shared battles are in development." : "Share the code with a player on this server.";
    if (status.textContent !== message) status.textContent = message;
    timer = setTimeout(() => poll(current), 2000);
  }

  async function enter(action) {
    if (pending || session) return;
    const code = input.value.trim().toUpperCase();
    if (action === "join" && !/^[A-Z0-9]{6}$/.test(code)) {
      input.focus();
      status.textContent = "Enter the six characters from the room host.";
      return;
    }
    pending = change.disabled = true;
    for (const field of form.elements) field.disabled = true;
    status.textContent = "Connecting…";
    try {
      const data = await request(action, {code, horde:getHorde()});
      if (data.error) return reset(data.error);
      lock(true);
      session = {code:data.code, token:data.token};
      form.hidden = true;
      members.hidden = false;
      copy.firstElementChild.textContent = data.code;
      copy.focus();
      poll(session, data);
    } catch (error) {
      reset(error.message);
    } finally {
      pending = false;
      change.disabled = !!session;
      for (const field of form.elements) field.disabled = false;
    }
  }

  form.onsubmit = e => { e.preventDefault(); enter("join"); };
  byId("create-room").onclick = () => enter("create");
  byId("leave-room").onclick = leave;
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(session.code); status.textContent = "Room code copied."; }
    catch { status.textContent = "Select the room code to copy it."; }
  };
  window.addEventListener("pagehide", leave);
  return {active:() => !!session, busy:() => pending, leave};
}
