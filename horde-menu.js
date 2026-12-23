export const hordeProfiles=[
  {id:1,name:"The Vanguard",tag:"Balanced",tint:0xde002c,speed:6,attack:6,health:6,range:6,detail:"Balanced speed, power and health."},
  {id:2,name:"The Swift",tag:"Fast",tint:0x00b6ba,speed:9,attack:5,health:4,range:6,detail:"Closes gaps quickly but has less health."},
  {id:3,name:"The Guard",tag:"Resilient",tint:0x7650ed,speed:4,attack:5,health:9,range:5,detail:"Trades speed for extra health."},
  {id:4,name:"The Strikers",tag:"Powerful",tint:0xf58912,speed:5,attack:9,health:5,range:5,detail:"Hits hardest in close combat."}
];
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
  speed: '<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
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
const savedKey = "horde.multiplayer.choice";


function squadMarkup() {
  return '<i></i><i></i><i></i><i></i><i></i>';
}

export function initHordeMenu() {
  const screen=byId("title-screen"), canvas=byId("menu-stage"), choices=byId("horde-choices");
  const pages={play:"open-hordes", room:"open-room"};
  let selected=hordeProfiles[0], view="play";
  try { selected=profileFor(Number(localStorage.getItem(savedKey))) ?? selected; } catch {}
  const room=initRoom(()=>selected.id);
  for (const node of screen.querySelectorAll("[data-symbol]")) node.innerHTML=icon(node.dataset.symbol);

  function show(next) {
    if (room.busy() || next===view) return;
    if (room.active()) {
      byId("leave-room").focus();
      byId("room-status").textContent="Leave this room first to change screens.";
      return;
    }
    view=canvas.dataset.view=screen.dataset.view=next;
    for(const [page,id] of Object.entries(pages)) byId(id).setAttribute("aria-pressed",String(view===page));
    byId("room-menu").hidden=view!=="room";
    byId("hq-info").hidden=view==="room";
    caption();
    byId("go-multi").hidden=view!=="play";
    byId("begin").hidden=view==="room";
    byId("back-home").hidden=view==="play";
    screen.scrollTop=0;
    byId(pages[view]).focus({preventScroll:true});
  }

  function caption() {
    const peer=profileFor(Number(canvas.dataset.rival));
    byId("selected-horde-name").textContent=peer?selected.name.slice(4)+" vs "+peer.name.slice(4):selected.name;
    byId("selected-horde-tag").textContent=view==="room"?"Multiplayer":selected.tag;
    byId("selected-horde-description").textContent=peer?"Two players connected":selected.detail;
  }
  canvas.addEventListener("peerchange",caption);

  function select(profile) {
    if(room.busy()||room.active())return;
    selected=profile;
    for (const button of choices.children) button.setAttribute("aria-pressed",String(Number(button.value)===profile.id));
    for (const [i,mark] of [...byId("hq-index").children].entries()) mark.classList.toggle("current",i===profile.id-1);
    caption();
    canvas.dataset.unit=profile.tint;
    byId("room-horde").textContent=profile.name;
    byId("room-change").firstElementChild.dataset.id=profile.id;
    const stats=byId("menu-horde-stats");

    for(const [label,key] of [["Speed","speed"],["Attack","attack"],["Health","health"],["Detection","range"]]) {
      let row=stats.querySelector('[data-stat="'+key+'"]');
      if(!row){ row=document.createElement("div"); row.dataset.stat=key; stats.append(row); row.innerHTML=icon(key==="attack"?"swords":key)+'<span>'+label+'</span><strong>'+profile[key]+'<small> / 10</small></strong><div class="hq-meter" aria-hidden="true"><b></b></div>'; }
      row.querySelector('strong').firstChild.nodeValue=profile[key];
      row.querySelector("b").style.width=profile[key]*10+"%";
    }
  }
  function choose(profile){
    if(room.active()||room.busy())return;
    select(profile);
    try {localStorage.setItem(savedKey,profile.id)} catch {}
  }
  function cycle(offset) {
    const n=hordeProfiles.length;
    choose(hordeProfiles[(hordeProfiles.indexOf(selected)+offset+n)%n]);
  }
  for(const profile of hordeProfiles) {
    const button=document.createElement("button");
    button.value=profile.id;
    button.innerHTML='<span class="hq-squad" aria-hidden="true"></span><span><strong>'+profile.name.replace(/^The /,"")+'</strong><small>'+profile.tag+'</small></span><i aria-hidden="true">Selected</i>';
    button.firstElementChild.dataset.id=profile.id;
    button.onclick=()=>choose(profile);
    choices.append(button);
  }
  for(const node of screen.querySelectorAll(".hq-squad")) node.innerHTML=squadMarkup();

  select(selected);
  for(const [page,id] of Object.entries(pages))byId(id).onclick=()=>show(page);
  byId("go-multi").onclick=()=>show("room");
  byId("back-home").onclick=()=>show("play");
  byId("room-change").onclick=()=>{show("play");choices.querySelector('[aria-pressed="true"]').focus()};
  byId("prev-horde").onclick=()=>cycle(-1);
  byId("next-horde").onclick=()=>cycle(1);
  document.addEventListener("keydown",event=>{
    if(screen.classList.contains("hidden")||event.defaultPrevented)return;
    if(event.key==="Escape")return room.active()?room.leave():show("play");
    if(event.target.tagName==="INPUT"||event.altKey||event.ctrlKey||event.metaKey)return;
    if(["ArrowLeft","ArrowRight"].includes(event.key)){
      event.preventDefault();
      cycle(event.key==="ArrowLeft"?-1:1);
      if(choices.contains(document.activeElement))choices.querySelector('[aria-pressed="true"]').focus();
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
    for (const button of document.querySelectorAll('#horde-choices button, #prev-horde, #next-horde, #room-change')) button.disabled=locked;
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
    members.querySelector(".hq-squad").dataset.id = peer?.id ?? 0;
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
