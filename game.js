import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { STR } from "./strings.js";
import { DUEL_PHASE, FACTION, actorCollisionProfile, activeCombatantPoints, advanceDuelState, advanceGroundFragment, advanceLaggingHealthBar, advancePathFailure, arrivalSpeed, canApplyAttackDamage, canDivideCompany, chooseHiddenSpawn, chooseLocalDetour, combatVisualPose, companyFormationOffset, defeatRosterPlan, difficultyEncounter, duelAttackHits, encounterResolutionState, environmentGrade, floorTileKeys, hiddenWaveSpawn, hitKnockback, limitPointToRadius, makeCampaign, nextDuelTurn, particleBudgetAllows, playerThreatScore, resolveBoxOverlap, separationVector, smoothAngle, snapTacticalCell, soldierFragmentCount, soldierSpacingProfile, tacticalCameraFrame, tacticalCellAction, tacticalCellBlocked, tacticalCommandScale, tacticalInputEnabled } from "./sim-runtime-20260724g.js";

const $ = id => document.getElementById(id);
const ENVIRONMENT=environmentGrade();
for (const [id, key] of [["title","title"],["subtitle","subtitle"],["begin","begin"],["how-to","howTo"],["return","closeMap"],["army-label","army"],["territory-label","territory"],["objective","objective"],["map-hint","mapHint"],["fortify","lockedFortify"],["retry","retry"],["companies-kicker","yourArmy"],["companies-title","companies"],["companies-hint","companiesHint"],["companies-close","resume"]]) $(id).textContent = STR[key];
if(matchMedia("(pointer: coarse)").matches)$("how-to").textContent=STR.howToTouch;
$("divide-company").textContent=`\u2197 ${STR.divide}`;$("divide-company").setAttribute("aria-label",STR.divide);

const canvas = $("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = ENVIRONMENT.exposure;

const scene = new THREE.Scene();
scene.background = new THREE.Color(ENVIRONMENT.background);
scene.fog = new THREE.FogExp2(ENVIRONMENT.background, 0.013);
const camera = new THREE.PerspectiveCamera(37, innerWidth / innerHeight, 0.1, 160);
camera.position.set(12, 18, 18);
const gameplayCameraFocus = new THREE.Vector3();
let gameplayCameraScale = 1, cameraZoom = 1, ringThickness = .04;
let editorCamera=null,editorDrag=null;

scene.add(new THREE.HemisphereLight(0xf3f0e5, 0x566466, ENVIRONMENT.hemisphereIntensity));
const sun = new THREE.DirectionalLight(0xf7f1df, ENVIRONMENT.sunIntensity);
sun.position.set(-8, 18, 7); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.radius = 4; sun.shadow.bias = -.0004;
scene.add(sun,sun.target);

const COLORS = { player: 0x35c9c2, playerDark: 0x4383bd, coral: 0xef6d78, amber: 0xe4c45d, crown: 0x836bb7, warrior: 0xf7f2e4, master: 0xb94a4f, grass: 0xcdd69d, cliff: 0xf3f0df, water: 0xaec5c8, ink: 0x40565b };
const GROUND_Y=.015;
const battle = new THREE.Group(), overview = new THREE.Group();
scene.add(battle, overview); overview.visible = false;
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
const spawnProjection=new THREE.Matrix4(),spawnFrustum=new THREE.Frustum(),spawnSphere=new THREE.Sphere(new THREE.Vector3(),1.5);
const hoverable = [];
const flags = [];
let rngState = 0xC0FFEE;
function rand() { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; }
let campaign = makeCampaign(), mode = "title", activeEncounter = null;
const STARTING_SOLDIERS=4;
let CH_ROAM_RADIUS=2.6,EN_ROAM_RADIUS=2.6,CH_ATTACK_RADIUS=4,EN_DETECTION_RADIUS=12;
const editorSettingsKey="crownwake.editorSettings";
const defaultEditorSettings={chRoam:2.6,enRoam:2.6,attack:4,detection:12,thickness:.04,zoom:1,fog:.013,enRoamSpeed:1,enSeekSpeed:1,enDamage:8,enSize:1,enHealth:25.6,chRoamSpeed:1,chSeekSpeed:.7,chDamage:10,chSize:1,chHealth:32,showRings:true};
let soldierSettings={},showRings=true;
function applyEditorSettings(settings){
  CH_ROAM_RADIUS=settings.chRoam;EN_ROAM_RADIUS=settings.enRoam;CH_ATTACK_RADIUS=settings.attack;EN_DETECTION_RADIUS=settings.detection;
  ringThickness=settings.thickness;cameraZoom=settings.zoom;scene.fog.density=settings.fog;showRings=settings.showRings;
  soldierSettings={enRoamSpeed:settings.enRoamSpeed,enSeekSpeed:settings.enSeekSpeed,enDamage:settings.enDamage,enSize:settings.enSize,enHealth:settings.enHealth,chRoamSpeed:settings.chRoamSpeed,chSeekSpeed:settings.chSeekSpeed,chDamage:settings.chDamage,chSize:settings.chSize,chHealth:settings.chHealth};
}
function currentEditorSettings(){
  return {chRoam:CH_ROAM_RADIUS,enRoam:EN_ROAM_RADIUS,attack:CH_ATTACK_RADIUS,detection:EN_DETECTION_RADIUS,thickness:ringThickness,zoom:cameraZoom,fog:scene.fog.density,showRings,...soldierSettings};
}
function loadEditorSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(editorSettingsKey));
    const stored=saved&&{...defaultEditorSettings,...saved};
    if(stored){
      if(saved.chRoam===undefined&&Number.isFinite(saved.roam))stored.chRoam=saved.roam;
      if(saved.enRoam===undefined&&Number.isFinite(saved.roam))stored.enRoam=saved.roam;
      if(saved.enRoamSpeed===undefined&&Number.isFinite(saved.enSpeed))stored.enRoamSpeed=saved.enSpeed;
      if(saved.enSeekSpeed===undefined&&Number.isFinite(saved.enSpeed))stored.enSeekSpeed=saved.enSpeed;
      if(saved.chRoamSpeed===undefined&&Number.isFinite(saved.chSpeed))stored.chRoamSpeed=saved.chSpeed;
      if(saved.chSeekSpeed===undefined&&Number.isFinite(saved.chSpeed))stored.chSeekSpeed=Math.max(.25,Math.min(2,saved.chSpeed*.7));
    }
    const bounds={chRoam:[1,10.5],enRoam:[1,10.5],attack:[3.6,24],detection:[8.1,20],thickness:[.02,.2],zoom:[.35,1.5],fog:[0,.05],enRoamSpeed:[.25,2],enSeekSpeed:[.25,2],enDamage:[1,30],enSize:[.5,2],enHealth:[1,100],chRoamSpeed:[.25,2],chSeekSpeed:[.25,2],chDamage:[1,30],chSize:[.5,2],chHealth:[1,100]};
    if(!stored||typeof stored.showRings!=="boolean"||!Object.entries(bounds).every(([key,[min,max]])=>typeof stored[key]==="number"&&Number.isFinite(stored[key])&&stored[key]>=min&&stored[key]<=max))return {...defaultEditorSettings};
    return {...Object.fromEntries(Object.keys(bounds).map(key=>[key,stored[key]])),showRings:stored.showRings};
  }catch{return {...defaultEditorSettings}}
}
let savedEditorSettings=loadEditorSettings();
applyEditorSettings(savedEditorSettings);
const STARTING_POSITION=pointOnCircle(new THREE.Vector3(),Math.random()*Math.PI*2,Math.sqrt(Math.random())*7);
let followers=[],enemyUnits=[],enemyHordes=[];
const particles=[];
const MAX_ACTIVE_PARTICLES=180;
let totalTime = 0, shake = 0, reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches, audioOn = false;
let selectedRegion = 2, toastTimer = 0, nextWaveTimer = 0, waveNumber = 0;
let companyCount=1;
let selectedCompanyId=null,commandHoverCell=null;
const companyAnchors=new Map(),selectionVisuals=[],COMMAND_CELL=3.6,COMMAND_GRID_OFFSET=1.8;
const padPrev = new Set();
const sounds = {
  music: Object.assign(new Audio("./assets/battle_music.m4a"), { loop: true, volume: .16, muted: true }),
  move: Object.assign(new Audio("./assets/move_confirm.mp3"), { volume: .28 }),
  death: Object.assign(new Audio("./assets/commander_death.mp3"), { volume: .34 })
};
function playSound(name) {
  if (!audioOn || !sounds[name]) return;
  const a = sounds[name].cloneNode(); a.volume = sounds[name].volume; a.play().catch(()=>{});
}
function synthTone(freq=180, duration=.16, type="sine", volume=.035) {
  if (!audioOn) return;
  const ctx = synthTone.ctx ??= new (window.AudioContext||window.webkitAudioContext)();
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,ctx.currentTime);
  g.gain.setValueAtTime(volume,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
  o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration);
}

function mat(color, rough = .82) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: .02, flatShading: true });
}
function makeGridGroundMaterial(){
  const size=1024,canvas=document.createElement("canvas");canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d"),step=size/ENVIRONMENT.gridCells;
  ctx.fillStyle=`#${ENVIRONMENT.groundColor.toString(16).padStart(6,"0")}`;ctx.fillRect(0,0,size,size);
  ctx.strokeStyle=`#${ENVIRONMENT.gridColor.toString(16).padStart(6,"0")}`;ctx.lineWidth=2;
  for(let i=0;i<ENVIRONMENT.gridCells;i++){
    const p=Math.round(i*step)+.5;
    ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,size);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(size,p);ctx.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return new THREE.MeshStandardMaterial({map:texture,color:0xffffff,roughness:ENVIRONMENT.roughness,metalness:ENVIRONMENT.metalness});
}
const gridGroundMaterial=makeGridGroundMaterial();
const mats = {
  grass: mat(COLORS.grass), cliff: mat(COLORS.cliff), water: new THREE.MeshStandardMaterial({ color: COLORS.water, roughness: .3, transparent: true, opacity: .93 }),
  player: mat(COLORS.player), playerDark: mat(COLORS.playerDark), coral: mat(COLORS.coral), amber: mat(COLORS.amber), crown: mat(COLORS.crown),
  warrior: mat(COLORS.warrior), master: mat(COLORS.master), masterDark: mat(0x7f3438),
  stone: mat(0xd8ddcc), groundA:gridGroundMaterial, groundB:gridGroundMaterial
};
function setWidgetFill(mesh,ratio,width,height){
  const value=THREE.MathUtils.clamp(ratio,0,1);
  mesh.scale.set(width*value,height,1);mesh.position.x=-width*(1-value)*.5;
}
const soldierBarGeometry=new THREE.PlaneGeometry(1,1);
function makeActorHealthWidget(unit,commander=false){
  const group=new THREE.Group();
  const layer=(color,width,height,z,order)=>{
    const mesh=new THREE.Mesh(soldierBarGeometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.93,depthTest:false,depthWrite:false}));
    mesh.scale.set(width,height,1);mesh.position.z=z;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh);return mesh;
  };
  const width=commander?.88:.59,height=commander?.06:.055;
  layer(0x253033,commander?1:.68,commander?.12:.105,0,33);
  const lag=layer(0xffe0aa,width,height,.01,34),main=layer(0x35c9c2,width,height,.02,35);
  group.position.y=commander?1.52:1.42;group.visible=commander;unit.add(group);
  group.userData={current:unit.userData.hp,lagHealth:unit.userData.hp,hold:0,visibleTimer:0,main,lag,width,height,alwaysVisible:commander};
  unit.userData.healthWidget=group;
}
function showActorHealth(unit,previousHealth){
  const data=unit.userData.healthWidget?.userData;if(!data)return;
  data.current=Math.max(0,unit.userData.hp);data.lagHealth=Math.max(data.lagHealth,previousHealth);
  data.hold=.24;data.visibleTimer=data.alwaysVisible?Infinity:1.6;
  data.main.material.color.setHex(unit.userData.faction==="player"?COLORS.player:COLORS.amber);
  unit.userData.healthWidget.visible=true;
}
function updateActorHealthWidgets(dt){
  for(const unit of [...followers,...enemyUnits]){
    const widget=unit.userData.healthWidget,data=widget?.userData;if(!data)continue;
    if(!unit.userData.alive){widget.visible=false;continue}
    data.current=Math.max(0,unit.userData.hp);
    const state=advanceLaggingHealthBar({current:data.current,lag:data.lagHealth,hold:data.hold,visibleTimer:data.visibleTimer,dt});
    data.lagHealth=state.lag;data.hold=state.hold;data.visibleTimer=state.visibleTimer;
    widget.visible=data.current<unit.userData.maxHp;
    const max=Math.max(1,unit.userData.maxHp);
    setWidgetFill(data.lag,state.lag/max,data.width,data.height);setWidgetFill(data.main,data.current/max,data.width,data.height);
    widget.quaternion.copy(unit.quaternion).invert().multiply(camera.quaternion);
  }
}

const MODEL_SPECS = {
  playerServant: ["./Models/CH_Servant.glb", 1.22],
  enemyServant: ["./Models/Enemy_Servant.glb", 1.22]
};
const modelTemplates = {};
const gltfLoader = new GLTFLoader();
function loadCharacterModel([url, targetHeight]) {
  return gltfLoader.loadAsync(url).then(({ scene: model }) => {
    const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3());
    model.scale.multiplyScalar(targetHeight / Math.max(size.y, .001));
    model.updateMatrixWorld(true);
    const grounded = new THREE.Box3().setFromObject(model);
    model.position.y -= grounded.min.y;
    model.traverse(child => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
    });
    return model;
  });
}
await Promise.all(Object.entries(MODEL_SPECS).map(async ([key, spec]) => {
  try { modelTemplates[key] = await loadCharacterModel(spec); }
  catch (error) { console.warn(`Model fallback active for ${key}`, error); }
}));
function characterVisual(key) {
  const visual = modelTemplates[key]?.clone(true);
  if (visual) visual.userData.characterVisual = true;
  return visual;
}
function setCharacterVisual(character, key, fallback) {
  const previous = character.children.find(child => child.userData.characterVisual);
  if (previous) character.remove(previous);
  const visual = characterVisual(key) ?? fallback();
  visual.userData.characterVisual = true;
  visual.userData.basePosition=visual.position.clone();
  visual.userData.baseScale=visual.scale.clone();
  character.add(visual);
}
function restoreSoldierPose(character){
  character.rotation.x=0;character.rotation.z=0;character.position.y=GROUND_Y;
}
function prepareDamageVisual(character) {
  const visual=character.children.find(child=>child.userData.characterVisual), entries=[];
  visual?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const source=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const cloned=source.map(material=>material.clone());
    mesh.material=Array.isArray(mesh.material)?cloned:cloned[0];
    cloned.forEach(material=>entries.push({material,baseColor:material.color?.clone(),baseEmissive:material.emissive?.clone()}));
  });
  character.userData.damageMaterials=entries;
}
function tintCharacter(character,color) {
  const visual=character.children.find(child=>child.userData.characterVisual);
  visual?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const source=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const tinted=source.map(material=>{const clone=material.clone();clone.color?.setHex(color);clone.roughness=.88;return clone});
    mesh.material=Array.isArray(mesh.material)?tinted:tinted[0];
  });
}
function updateSoldierDamageEffects(dt) {
  for(const actor of [...followers,...enemyUnits]){
    if(!actor.userData.alive)continue;
    actor.userData.hitPulse=Math.max(0,(actor.userData.hitPulse||0)-dt*3.8);
    const pulse=actor.userData.hitPulse;
    for(const {material,baseColor,baseEmissive} of actor.userData.damageMaterials??[]){
      if(material.color&&baseColor)material.color.copy(baseColor).lerp(new THREE.Color(0xffe2c2),pulse*.32);
      if(material.emissive){material.emissive.copy(baseEmissive??new THREE.Color()).lerp(new THREE.Color(0xff5533),pulse);material.emissiveIntensity=.12+pulse*2}
    }
  }
}
function updateActorCombatAnimations(dt){
  for(const actor of [...followers,...enemyUnits]){
    const visual=actor.children.find(child=>child.userData.characterVisual);
    if(!visual)continue;
    actor.userData.attackAnim=Math.max(0,(actor.userData.attackAnim??0)-dt*3.8);
    actor.userData.damageAnim=Math.max(0,(actor.userData.damageAnim??0)-dt*3.2);
    const pose=combatVisualPose({attack:actor.userData.attackAnim,damage:actor.userData.damageAnim,reducedMotion});
    const basePosition=visual.userData.basePosition??new THREE.Vector3(),baseScale=visual.userData.baseScale??new THREE.Vector3(1,1,1);
    visual.position.copy(basePosition);visual.position.z+=pose.forward;visual.position.y+=pose.lift;
    const size=actor.userData.faction==="player"?soldierSettings.chSize:soldierSettings.enSize;
    visual.scale.set(baseScale.x*pose.scaleX*size,baseScale.y*pose.scaleY*size,baseScale.z*pose.scaleZ*size);
  }
}
function roundedBox(w, h, d, material, bevel = .12) {
  const shape = new THREE.Shape();
  const x = -w/2, y = -d/2, r = Math.min(bevel, w/3, d/3);
  shape.moveTo(x+r,y); shape.lineTo(x+w-r,y); shape.quadraticCurveTo(x+w,y,x+w,y+r); shape.lineTo(x+w,y+d-r);
  shape.quadraticCurveTo(x+w,y+d,x+w-r,y+d); shape.lineTo(x+r,y+d); shape.quadraticCurveTo(x,y+d,x,y+d-r); shape.lineTo(x,y+r); shape.quadraticCurveTo(x,y,x+r,y);
  const geo = new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:r*.55,bevelThickness:r*.55});
  geo.rotateX(Math.PI/2); geo.translate(0,h/2,d/2);
  const mesh = new THREE.Mesh(geo,material); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}

const TILE_SIZE=18,TILE_RADIUS=4,floorGeometry=new THREE.PlaneGeometry(TILE_SIZE+ENVIRONMENT.tileOverscan,TILE_SIZE+ENVIRONMENT.tileOverscan),floorTiles=new Map(),floorPool=[];
floorGeometry.rotateX(-Math.PI/2);
function updateFloorTiles(){
  const combatFrame=activeCombatCameraFrame();
  const floorCenter=mode==="editor"&&editorCamera?editorCamera.focus:combatFrame?{x:combatFrame.x,z:combatFrame.z}:playerCenter();
  const needed=new Set(floorTileKeys(floorCenter,TILE_SIZE,TILE_RADIUS));
  for(const [key,tile] of floorTiles)if(!needed.has(key)){battle.remove(tile);floorTiles.delete(key);floorPool.push(tile)}
  for(const key of needed){
    if(floorTiles.has(key))continue;
    const [x,z]=key.split(",").map(Number),tile=floorPool.pop()??new THREE.Mesh(floorGeometry,mats.groundA);
    tile.material=gridGroundMaterial;tile.position.set((x+.5)*TILE_SIZE,.01,(z+.5)*TILE_SIZE);tile.receiveShadow=true;
    floorTiles.set(key,tile);battle.add(tile);
  }
}

const commandGrid=new THREE.Group(),commandCellGeometry=new THREE.PlaneGeometry(COMMAND_CELL-.06,COMMAND_CELL-.06);
commandCellGeometry.rotateX(-Math.PI/2);commandGrid.visible=false;battle.add(commandGrid);

function livingCompanyMembers(companyId){
  const company=ensureCompanyLayout().find(item=>item.groupIndex===companyId);
  if(!company)return[];
  return company.soldiers;
}
function livingSelectionMembers(){
  return livingCompanyMembers(selectedCompanyId);
}
function companyCenter(companyId){
  const members=livingCompanyMembers(companyId);
  if(!members.length)return STARTING_POSITION.clone();
  return members.reduce((sum,actor)=>sum.add(actor.position),new THREE.Vector3()).multiplyScalar(1/members.length);
}
function tacticalSelectionCenter(){
  const members=livingSelectionMembers();
  if(!members.length)return playerCenter();
  return members.reduce((sum,actor)=>sum.add(actor.position),new THREE.Vector3()).multiplyScalar(1/members.length);
}
function ensureCompanyAnchor(companyId){
  let anchor=companyAnchors.get(companyId);
  if(!anchor){
    anchor=makeHordeAnchor(companyCenter(companyId),CH_ROAM_RADIUS,CH_ATTACK_RADIUS,COLORS.player);
    anchor.forward=new THREE.Vector3(0,0,-1);anchor.moving=false;
    companyAnchors.set(companyId,anchor);
  }
  return anchor;
}
function formationPoint(anchor,offset){
  const forward=anchor.forward?.clone().setY(0)??new THREE.Vector3(0,0,-1);
  if(forward.lengthSq()<.001)forward.set(0,0,-1);else forward.normalize();
  const lateral=new THREE.Vector3(-forward.z,0,forward.x);
  return anchor.position.clone().addScaledVector(lateral,offset.lateral).addScaledVector(forward,-offset.trailing);
}
function settleCompanyAnchors(){
  for(const company of ensureCompanyLayout()){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    anchor.position.copy(companyCenter(company.groupIndex));anchor.position.y=GROUND_Y;anchor.moving=false;
    for(const soldier of company.soldiers)soldier.userData.roamTarget=null;
  }
}
function clearSelectionVisuals(){
  for(const {actor,shell,shellMaterials,ring,materials} of selectionVisuals){
    actor?.remove(shell);
    shellMaterials.forEach(material=>material.dispose?.());
    battle.remove(ring);ring?.geometry?.dispose?.();ring?.material?.dispose?.();
    for(const snapshot of materials??[]){
      if(snapshot.material.color&&snapshot.color)snapshot.material.color.copy(snapshot.color);
      if(snapshot.material.emissive&&snapshot.emissive)snapshot.material.emissive.copy(snapshot.emissive);
      if(Number.isFinite(snapshot.emissiveIntensity))snapshot.material.emissiveIntensity=snapshot.emissiveIntensity;
    }
  }
  selectionVisuals.length=0;
}
function rebuildSelectionVisuals(){
  clearSelectionVisuals();
  if(selectedCompanyId===null)return;
  for(const actor of livingSelectionMembers()){
    const visual=actor.children.find(child=>child.userData.characterVisual);
    const shell=visual?.clone(true)??new THREE.Group();
    const shellMaterials=[];
    shell.scale.multiplyScalar(1.11);
    shell.traverse(child=>{
      if(!child.isMesh)return;
      const source=Array.isArray(child.material)?child.material:[child.material];
      const outlined=source.map(()=>new THREE.MeshBasicMaterial({
        color:0x172126,side:THREE.BackSide,transparent:true,opacity:.96,depthWrite:false
      }));
      shellMaterials.push(...outlined);
      child.material=Array.isArray(child.material)?outlined:outlined[0];child.castShadow=false;child.receiveShadow=false;child.renderOrder=42;
    });
    actor.add(shell);
    const ring=new THREE.Mesh(
      new THREE.RingGeometry(.3,.47,32),
      new THREE.MeshBasicMaterial({color:0xf7fff7,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false})
    );
    ring.rotation.x=-Math.PI/2;ring.visible=showRings;ring.position.copy(actor.position);ring.position.y=GROUND_Y+.028;ring.renderOrder=40;
    battle.add(ring);
    const materials=(actor.userData.damageMaterials??[]).map(({material})=>({
      material,color:material.color?.clone(),emissive:material.emissive?.clone(),emissiveIntensity:material.emissiveIntensity
    }));
    selectionVisuals.push({actor,shell,shellMaterials,ring,materials});
  }
}
const selectionColorLift=new THREE.Color(0xffffff),selectionEmissiveLift=new THREE.Color(0xf8fff3);
function updateSelectionVisuals(){
  const pulse=.5+.5*Math.sin(totalTime*4.5);
  for(const {actor,shell,shellMaterials,ring,materials} of selectionVisuals){
    if(!actor?.userData.alive){shell.visible=false;ring.visible=false;continue}
    shell.visible=true;ring.visible=true;ring.position.copy(actor.position);ring.position.y=GROUND_Y+.028;ring.material.opacity=.24+pulse*.14;
    for(const material of shellMaterials)material.opacity=.88+pulse*.1;
    for(const {material,color,emissive} of materials){
      if(material.color&&color)material.color.copy(color).lerp(selectionColorLift,.08+pulse*.1);
      if(material.emissive){material.emissive.copy(emissive??selectionColorLift).lerp(selectionEmissiveLift,.65);material.emissiveIntensity=.45+pulse*.5}
    }
  }
}
function tacticalActors(){
  return [...followers,...enemyUnits].map(actor=>({
    id:actor.id,x:actor.position.x,z:actor.position.z,alive:actor.visible&&actor.userData.alive
  }));
}
function isTacticalCellBlocked(cell){
  const excludedIds=livingSelectionMembers().map(actor=>actor.id),actors=tacticalActors();
  return tacticalCellBlocked({cell,actors,excludedIds,cellSize:COMMAND_CELL,offset:COMMAND_GRID_OFFSET});
}
function tacticalCellInRange(cell){
  const center=snapTacticalCell(tacticalSelectionCenter(),COMMAND_CELL,COMMAND_GRID_OFFSET);
  return Math.abs(cell.x-center.x)<=COMMAND_CELL*3.01&&Math.abs(cell.z-center.z)<=COMMAND_CELL*3.01;
}
function clearCommandGrid(){
  for(const child of [...commandGrid.children])child.material?.dispose?.();
  commandGrid.clear();
}
function refreshCommandGrid(){
  clearCommandGrid();
  if(selectedCompanyId===null){commandGrid.visible=false;return}
  const center=snapTacticalCell(tacticalSelectionCenter(),COMMAND_CELL,COMMAND_GRID_OFFSET);
  for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
    const cell={x:center.x+x*COMMAND_CELL,z:center.z+z*COMMAND_CELL};
    const blocked=isTacticalCellBlocked(cell);
    const hovered=commandHoverCell&&Math.abs(commandHoverCell.x-cell.x)<.01&&Math.abs(commandHoverCell.z-cell.z)<.01;
    const color=blocked?0xd45d65:hovered?0x62d493:0xe8eee4;
    const opacity=blocked?.3:hovered?.52:.13;
    const mesh=new THREE.Mesh(commandCellGeometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
    mesh.position.set(cell.x,GROUND_Y+.024,cell.z);mesh.renderOrder=39;mesh.userData={commandCell:cell,blocked};commandGrid.add(mesh);
  }
  commandGrid.visible=true;
}
function clearTacticalSelection(){
  selectedCompanyId=null;commandHoverCell=null;commandGrid.visible=false;clearCommandGrid();clearSelectionVisuals();
  updateDivideControl();
}
function selectCompany(companyId){
  selectedCompanyId=companyId;commandHoverCell=null;rebuildSelectionVisuals();refreshCommandGrid();updateDivideControl();showToast(STR.chooseGround,1300);synthTone(410,.12,"sine",.018);
}
function issueCompanyOrder(point){
  if(selectedCompanyId===null)return false;
  const cell=snapTacticalCell(point,COMMAND_CELL,COMMAND_GRID_OFFSET);
  const action=tacticalCellAction({inRange:tacticalCellInRange(cell),occupied:isTacticalCellBlocked(cell)});
  if(action==="reject"){showToast(STR.blockedGround,1000);commandHoverCell=cell;refreshCommandGrid();return true}
  if(action==="cancel"){
    clearTacticalSelection();showToast(STR.orderCancelled,1100);synthTone(220,.1,"sine",.014);return true;
  }
  const companyId=selectedCompanyId,anchor=ensureCompanyAnchor(companyId);
  const direction=new THREE.Vector3(cell.x,GROUND_Y,cell.z).sub(companyCenter(companyId)).setY(0);
  if(direction.lengthSq()>.001)anchor.forward.copy(direction.normalize());
  anchor.position.set(cell.x,GROUND_Y,cell.z);anchor.moving=true;
  for(const member of livingCompanyMembers(companyId)){
    const foe=member.userData.lockedTarget;
    if(foe?.userData.lockedTarget===member)resetDuel(foe);
    resetDuel(member);
    member.userData.roamTarget=null;
  }
  clearTacticalSelection();playSound("move");return true;
}

function makeBanner(color) {
  const g=new THREE.Group(), pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.85,6),mat(0xf3ead1));
  pole.position.y=1.2; g.add(pole);
  const shape=new THREE.Shape(); shape.moveTo(0,0); shape.lineTo(.88,.08); shape.lineTo(.68,.34); shape.lineTo(.9,.62); shape.lineTo(0,.55);
  const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat(color)); flag.position.set(.03,1.55,0); flag.rotation.y=-.18; flag.userData.flag=true; flags.push(flag); g.add(flag); return g;
}
function makeUnit(faction="player") {
  const g=new THREE.Group(), key=faction==="player"?"playerServant":"enemyServant";
  setCharacterVisual(g,key,()=>{const body=roundedBox(.42,1.22,.38,mats.warrior,.1);body.position.y=.03;return body});
  const player=faction==="player",maxHp=player?soldierSettings.chHealth:soldierSettings.enHealth,attack=player?soldierSettings.chDamage:soldierSettings.enDamage;
  g.userData={faction,hp:maxHp,maxHp,attack,alive:true,companyId:0,collisionHalf:actorCollisionProfile("soldier"),velocity:new THREE.Vector3(),hitPulse:0,attackAnim:0,damageAnim:0};
  if(!player)tintCharacter(g,0xe4c45d);
  prepareDamageVisual(g);makeActorHealthWidget(g,false);return g;
}
resetPlayerArmyAfterDefeat();

function pointOnCircle(center,angle,radius){
  return new THREE.Vector3(center.x+Math.cos(angle)*radius,GROUND_Y,center.z+Math.sin(angle)*radius);
}
function makeHordeAnchor(position,roamRadius,range,color){
  const makeRing=(radius,opacity)=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(Math.max(0,1-ringThickness/radius),1,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;
    ring.scale.setScalar(radius);
    ring.position.set(position.x,GROUND_Y+.025,position.z);
    battle.add(ring);
    return ring;
  };
  return {position,roamRing:makeRing(roamRadius,.38),rangeRing:makeRing(range,.64)};
}
function removeHordeRings(anchor){
  for(const ring of [anchor.roamRing,anchor.rangeRing]){battle.remove(ring);ring.geometry.dispose();ring.material.dispose()}
}
function updateHordeRings(anchor,center,visible=true){
  anchor.ringsActive=visible;
  anchor.roamRing.visible=visible&&showRings;anchor.rangeRing.visible=visible&&showRings;
  anchor.roamRing.position.set(anchor.position.x,GROUND_Y+.025,anchor.position.z);
  anchor.rangeRing.position.set(center.x,GROUND_Y+.025,center.z);
}
function hordeCenter(soldiers,fallback){
  if(!soldiers.length)return fallback;
  return soldiers.reduce((sum,unit)=>sum.add(unit.position),new THREE.Vector3()).multiplyScalar(1/soldiers.length);
}
function playerCenter(){
  return hordeCenter(followers.filter(unit=>unit.userData.alive),ensureCompanyAnchor(0).position);
}

function waveSpawnIsVisible(point){
  camera.updateMatrixWorld(true);
  spawnProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  spawnFrustum.setFromProjectionMatrix(spawnProjection);
  spawnSphere.center.set(point.x,.8,point.z);
  return spawnFrustum.intersectsSphere(spawnSphere);
}
function offscreenWaveSpawn(baseAngle=rand()*Math.PI*2,avoid=[]){
  const center=playerCenter();
  for(let ring=0;ring<6;ring++){
    const candidates=[];
    for(let i=0;i<16;i++)candidates.push(hiddenWaveSpawn(center,baseAngle+i*Math.PI/8,27+ring*12+(i%3)*3));
    const separated=candidates.filter(candidate=>avoid.every(point=>Math.hypot(candidate.x-point.x,candidate.z-point.z)>=18));
    const hidden=chooseHiddenSpawn(center,separated,27,waveSpawnIsVisible);
    if(hidden)return hidden;
  }
  const behindCamera=new THREE.Vector3().subVectors(camera.position,center).setY(0);
  if(behindCamera.lengthSq()<.001)behindCamera.set(1,0,0);
  behindCamera.normalize().multiplyScalar(96).add(center);
  if(avoid.some(point=>Math.hypot(behindCamera.x-point.x,behindCamera.z-point.z)<18)){
    const side=new THREE.Vector3(-behindCamera.z+center.z,0,behindCamera.x-center.x).normalize().multiplyScalar(28);
    behindCamera.add(side);
  }
  return {x:behindCamera.x,z:behindCamera.z};
}
function currentPlayerThreat(){
  const living=followers.filter(u=>u.userData.alive);
  const averageHealth=living.length?living.reduce((sum,u)=>sum+u.userData.hp/u.userData.maxHp,0)/living.length:0;
  return playerThreatScore({
    livingSoldiers:living.length,
    averageSoldierHealthRatio:averageHealth,
    commanderHealthRatio:0
  });
}
function openingEnemySpawn(angle){
  const center=playerCenter(),direction=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const projection=soldier=>soldier.position.clone().sub(center).dot(direction);
  const scout=followers.reduce((nearest,soldier)=>projection(soldier)>projection(nearest)?soldier:nearest);
  scout.userData.roamTarget=pointOnCircle(center,angle+(Math.random()-.5)*.3,CH_ROAM_RADIUS-.2);
  return pointOnCircle(center,angle,EN_DETECTION_RADIUS+projection(scout)+.12);
}
function spawnWave(count=null,initial=false){
  clearEnemyHordes();
  waveNumber++;
  nextWaveTimer=0;
  const director=initial
    ? {soldierCount:count??STARTING_SOLDIERS,swarmCount:1,swarmSizes:[count??STARTING_SOLDIERS],threatBudget:count??STARTING_SOLDIERS}
    : difficultyEncounter({wave:waveNumber,playerThreat:currentPlayerThreat(),fluctuationRoll:rand()});
  count=count??director.soldierCount;
  const faction=waveNumber%2?FACTION.CORAL:FACTION.AMBER;
  const baseAngle=(initial?Math.random():rand())*Math.PI*2;
  const swarmSpawns=[];
  director.swarmSizes.forEach((swarmSize,swarmIndex)=>{
    const spawn=initial?openingEnemySpawn(baseAngle):offscreenWaveSpawn(baseAngle+swarmIndex*Math.PI*.78,swarmSpawns);
    swarmSpawns.push(spawn);
    const center=new THREE.Vector3(spawn.x,GROUND_Y,spawn.z);
    const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,COLORS.amber);
    horde.soldiers=[];enemyHordes.push(horde);
    const forward=new THREE.Vector3(0,0,-1);
    for(let i=0;i<swarmSize;i++){
      const soldier=makeUnit(faction);
      soldier.position.copy(formationSlot(i,swarmSize,center,forward));
      horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
    }
  });
  activeEncounter={regionId:selectedRegion,faction,totalServants:count,done:false,victoryResolved:false,wave:waveNumber,swarmCount:director.swarmCount,threatBudget:director.threatBudget};
}
spawnWave(STARTING_SOLDIERS,true);updateFloorTiles();

function formationSlot(i,count,leaderPos,forward,spread=0){
  const heading=Math.atan2(forward.x,forward.z), ring=Math.floor(i/8), slot=i%8;
  const ringCount=Math.min(8,count-ring*8), radius=1.65+ring*1.15+spread*.42;
  const angle=heading+slot/ringCount*Math.PI*2+(ring%2)*Math.PI/ringCount;
  return leaderPos.clone().add(new THREE.Vector3(Math.sin(angle)*radius,0,Math.cos(angle)*radius));
}
function resetDuel(unit){
  unit.userData.lockedTarget=null;unit.userData.faceoffAxis=null;unit.userData.faceoffHold=null;
  unit.userData.duelTurnId=null;
  unit.userData.duelPhase=DUEL_PHASE.APPROACH;unit.userData.duelTimer=0;unit.userData.pathPreviousDistance=Infinity;unit.userData.pathStallTimer=0;unit.userData.pathFailures=0;unit.scale.set(1,1,1);
}
function releaseStaleDuel(unit){
  const foe=unit.userData.lockedTarget;
  resetDuel(unit);
  if(foe?.userData.lockedTarget===unit)resetDuel(foe);
}
function duelPathNeedsRelock(unit,desired,dt){
  if(unit.userData.duelPhase!==DUEL_PHASE.APPROACH||unit.position.distanceTo(desired)<=.18){
    unit.userData.pathPreviousDistance=Infinity;unit.userData.pathStallTimer=0;unit.userData.pathFailures=0;return false;
  }
  const state=advancePathFailure({
    previousDistance:unit.userData.pathPreviousDistance,distance:unit.position.distanceTo(desired),
    timer:unit.userData.pathStallTimer??0,failures:unit.userData.pathFailures??0,dt
  });
  unit.userData.pathPreviousDistance=state.previousDistance;unit.userData.pathStallTimer=state.timer;unit.userData.pathFailures=state.failures;
  return state.relock;
}
function lockDuel(unit,foe,center){
  const axis=unit.position.clone().sub(center).setY(0);
  if(axis.lengthSq()<.001)axis.set(unit.id<foe.id?1:-1,0,0);
  axis.normalize();
  resetDuel(unit);
  unit.userData.lockedTarget=foe;
  unit.userData.faceoffAxis=axis;
  unit.userData.faceoffHold=center.clone().addScaledVector(axis,.68);
}
function assignEngagements(allies,enemies,attackCenters){
  const availableAllies=new Set(allies),availableEnemies=new Set(enemies);
  for(const soldier of [...allies,...enemies]){
    const foe=soldier.userData.lockedTarget;
    if(foe&&(!foe.userData.alive||foe.userData.lockedTarget!==soldier))resetDuel(soldier);
  }
  for(const soldier of allies){
    const foe=soldier.userData.lockedTarget;
    if(availableEnemies.has(foe)){availableAllies.delete(soldier);availableEnemies.delete(foe)}
  }
  while(availableAllies.size&&availableEnemies.size){
    let bestAlly,bestEnemy,bestDistance=Infinity;
    for(const ally of availableAllies){
      const center=attackCenters.get(ally.userData.companyId);
      if(!center)continue;
      for(const enemy of availableEnemies){
        if(enemy.position.distanceToSquared(center)>CH_ATTACK_RADIUS**2)continue;
        const distance=ally.position.distanceToSquared(enemy.position);
        if(distance<bestDistance){bestAlly=ally;bestEnemy=enemy;bestDistance=distance}
      }
    }
    if(!bestAlly)break;
    const center=bestAlly.position.clone().lerp(bestEnemy.position,.5);
    lockDuel(bestAlly,bestEnemy,center);lockDuel(bestEnemy,bestAlly,center);
    const firstAttacker=((bestAlly.id+bestEnemy.id)&1)===0?bestAlly:bestEnemy;
    bestAlly.userData.duelTurnId=firstAttacker.id;bestEnemy.userData.duelTurnId=firstAttacker.id;
    availableAllies.delete(bestAlly);availableEnemies.delete(bestEnemy);
  }
}
function steerTowards(unit,desired,maxSpeed,acceleration,dt){
  const delta=desired.clone().sub(unit.position);delta.y=0;
  const distance=delta.length(), speed=arrivalSpeed(distance,maxSpeed),desiredVelocity=speed>0?delta.multiplyScalar(speed/distance):new THREE.Vector3();
  const velocity=unit.userData.velocity??=new THREE.Vector3(), change=desiredVelocity.sub(velocity), maxChange=acceleration*dt;
  if(change.length()>maxChange)change.setLength(maxChange);
  velocity.add(change);unit.position.addScaledVector(velocity,dt);
  if(velocity.lengthSq()>.03)unit.rotation.y=smoothAngle(unit.rotation.y,Math.atan2(velocity.x,velocity.z),10,dt);
}
function resolveCharacterCollisions(){
  const units=[...followers,...enemyUnits].filter(u=>u.visible&&u.userData.alive!==false);
  for(let pass=0;pass<4;pass++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
    const a=units[i],b=units[j],correction=resolveBoxOverlap(a.position,a.userData.collisionHalf,b.position,b.userData.collisionHalf);if(!correction)continue;
    a.position.x+=correction.ax;a.position.z+=correction.az;
    b.position.x+=correction.bx;b.position.z+=correction.bz;
    if(correction.ax){
      if(a.userData.velocity.x*correction.ax<0)a.userData.velocity.x=0;
      if(b.userData.velocity.x*correction.bx<0)b.userData.velocity.x=0;
    }
    if(correction.az){
      if(a.userData.velocity.z*correction.az<0)a.userData.velocity.z=0;
      if(b.userData.velocity.z*correction.bz<0)b.userData.velocity.z=0;
    }
  }
}
function dealDamage(attacker,victim){
  if(!attacker.userData.alive||!victim.userData.alive||attacker.userData.faction===victim.userData.faction)return false;
  const previousHealth=victim.userData.hp;
  victim.userData.hp-=attacker.userData.attack;
  showActorHealth(victim,previousHealth);
  const knockback=hitKnockback(attacker.position,victim.position,2.25);
  victim.userData.velocity.add(new THREE.Vector3(knockback.x,0,knockback.z));
  burst(victim.position,attacker.userData.faction); if(rand()<.22)synthTone(125+rand()*70,.08,"triangle",.018);
  attacker.userData.attackAnim=1;victim.userData.damageAnim=1;victim.userData.hitPulse=1;
  if(victim.userData.hp<=0){
    victim.userData.alive=false;victim.userData.velocity?.set(0,0,0);
    playSound("death");
    shatterSoldier(victim);
    victim.visible=false;
    if(victim.userData.faction==="player")updateStats();
  }
  return true;
}
function updateDuel(unit,foe,dt){
  const data=unit.userData;
  data.duelPhase??=DUEL_PHASE.APPROACH;data.duelTimer??=0;data.attackSequence??=0;
  const hold=data.faceoffHold??foe.position;
  const distance=unit.position.distanceTo(hold);
  const strikeRange=1.15;
  const strikeDistance=unit.position.distanceTo(foe.position);
  const mutual=foe.userData.lockedTarget===unit;
  if(mutual&&data.duelTurnId==null){
    const firstAttacker=Math.min(unit.id,foe.id);
    data.duelTurnId=firstAttacker;foe.userData.duelTurnId=firstAttacker;
  }
  const mayAttack=!mutual||data.duelTurnId===unit.id;
  const next=mayAttack
    ?advanceDuelState({phase:data.duelPhase,timer:data.duelTimer,distance,strikeDistance,strikeRange,dt})
    :{phase:DUEL_PHASE.APPROACH,timer:0,strike:false};
  data.duelPhase=next.phase;data.duelTimer=next.timer;
  const away=data.faceoffAxis??unit.position.clone().sub(foe.position).setY(0).normalize();
  let desired=hold.clone(),speed=2.15,acceleration=5.4;
  if(next.phase===DUEL_PHASE.APPROACH){
    desired=hold.clone();speed=2.1;acceleration=5.2;
  }else if(next.phase===DUEL_PHASE.LUNGE){
    const lungeStandOff=.72;
    const lungeAxis=unit.position.clone().sub(foe.position).setY(0);
    if(lungeAxis.lengthSq()<.001)lungeAxis.copy(away);else lungeAxis.normalize();
    desired=foe.position.clone().addScaledVector(lungeAxis,lungeStandOff);speed=4.7;acceleration=18;
  }else{
    desired=hold.clone().addScaledVector(away,.32);speed=2.75;acceleration=8.2;
  }
  if(next.strike&&foe.userData.alive){
    unit.userData.attackAnim=1;
    const sequence=data.attackSequence++,landed=duelAttackHits(sequence);
    const distance=unit.position.distanceTo(foe.position);
    const valid=canApplyAttackDamage({attackerAlive:data.alive,victimAlive:foe.userData.alive,opposingFactions:data.faction!==foe.userData.faction,cooldown:0,distance,range:strikeRange});
    const strikeLanded=valid&&landed&&dealDamage(unit,foe);
    if(mutual&&strikeLanded&&foe.userData.alive){
      const turnId=nextDuelTurn({attackerId:unit.id,defenderId:foe.id,strikeLanded:true});
      data.duelTurnId=turnId;foe.userData.duelTurnId=turnId;
      foe.userData.duelPhase=DUEL_PHASE.APPROACH;foe.userData.duelTimer=0;
    }
  }
  const facing=foe.position.clone().sub(unit.position);if(facing.lengthSq()>.001)unit.rotation.y=smoothAngle(unit.rotation.y,Math.atan2(facing.x,facing.z),14,dt);
  return {desired,speed,acceleration};
}
function routeLockedDesired(unit,desired,foe){
  const obstacles=[...followers,...enemyUnits]
    .filter(actor=>actor!==unit&&actor!==foe&&actor.visible&&actor.userData.alive!==false)
    .map(actor=>({x:actor.position.x,z:actor.position.z,radius:Math.max(actor.userData.collisionHalf?.x??.2,actor.userData.collisionHalf?.z??.2)}));
  const detour=chooseLocalDetour({
    start:unit.position,goal:desired,obstacles,clearance:.48,lookAhead:1.65,preferLeft:(unit.id&1)===0
  });
  return detour?new THREE.Vector3(detour.x,desired.y,detour.z):desired;
}
function activeParticleCount(){let count=0;for(const particle of particles)if(particle.visible)count++;return count}
function burst(pos,faction){
  const color=COLORS[faction]||COLORS.player;
  for(let i=0;i<5;i++){if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;let p=particles.find(x=>!x.visible&&x.userData.kind==="hit");if(!p){p=new THREE.Mesh(new THREE.TetrahedronGeometry(.09),mat(color));p.userData.kind="hit";particles.push(p);battle.add(p)}p.material.color.setHex(color);p.position.copy(pos);p.position.y=.8;p.userData.life=.45;p.userData.maxLife=.45;p.userData.vel=new THREE.Vector3((rand()-.5)*2,1+rand()*1.8,(rand()-.5)*2);p.userData.spin=null;p.visible=true}shake=reducedMotion?0:.07;
}
function shatterSoldier(soldier){
  const count=soldierFragmentCount(rand());
  const palette=soldier.userData.faction==="player"
    ? [COLORS.player,COLORS.playerDark,COLORS.warrior]
    : [COLORS.amber,0xb48c3e,COLORS.warrior];
  for(let i=0;i<count;i++){
    if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;
    const size=.045+rand()*.065,p=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),mat(palette[i%palette.length],.9));
    p.position.copy(soldier.position);p.position.y+=.45+rand()*.5;
    const angle=rand()*Math.PI*2,speed=.55+rand()*1.45;
    const life=3.2+rand();
    p.userData={kind:"shatter",life,maxLife:life,halfSize:size*.5,bounces:0,settled:false,vel:new THREE.Vector3(Math.cos(angle)*speed,1.35+rand()*1.85,Math.sin(angle)*speed),spin:new THREE.Vector3((rand()-.5)*10,(rand()-.5)*10,(rand()-.5)*10)};
    p.castShadow=true;particles.push(p);battle.add(p);
  }
  shake=reducedMotion?0:.09;synthTone(105,.16,"triangle",.025);
}
function updateParticles(dt){
  for(let index=particles.length-1;index>=0;index--){
    const p=particles[index];
    if(!p.visible)continue;
    p.userData.life-=dt;
    if(p.userData.life<=0){
      if(p.userData.kind==="shatter"){
        battle.remove(p);p.geometry.dispose();p.material.dispose();particles.splice(index,1);
      }else p.visible=false;
      continue;
    }
    if(p.userData.kind==="shatter"){
      const state=advanceGroundFragment({
        position:p.position,velocity:p.userData.vel,halfSize:p.userData.halfSize,
        bounces:p.userData.bounces,settled:p.userData.settled,dt,groundY:GROUND_Y
      });
      p.position.set(state.position.x,state.position.y,state.position.z);
      p.userData.vel.set(state.velocity.x,state.velocity.y,state.velocity.z);
      p.userData.bounces=state.bounces;p.userData.settled=state.settled;
      if(state.settled){p.rotation.x=0;p.rotation.z=0}
      if(!state.settled&&p.userData.spin){p.rotation.x+=p.userData.spin.x*dt;p.rotation.y+=p.userData.spin.y*dt;p.rotation.z+=p.userData.spin.z*dt}
      p.scale.setScalar(p.userData.life<.45?p.userData.life/.45:1);
      continue;
    }
    p.position.addScaledVector(p.userData.vel,dt);p.userData.vel.y-=4*dt;
    if(p.userData.spin){p.rotation.x+=p.userData.spin.x*dt;p.rotation.y+=p.userData.spin.y*dt;p.rotation.z+=p.userData.spin.z*dt}
    p.scale.setScalar(Math.min(1,p.userData.life/(p.userData.maxLife||.45)));
  }
}

function resetPlayerArmyAfterDefeat(center=STARTING_POSITION){
  companyCount=1;
  for(const anchor of companyAnchors.values())removeHordeRings(anchor);
  companyAnchors.clear();
  const plan=defeatRosterPlan(followers.length,STARTING_SOLDIERS);
  const retained=followers.slice(0,plan.keep),removed=followers.slice(plan.keep);
  removed.forEach(unit=>battle.remove(unit));
  followers=retained;
  for(let i=0;i<plan.spawn;i++){
    const unit=makeUnit();
    battle.add(unit);followers.push(unit);
  }
  const forward=new THREE.Vector3(0,0,-1);
  followers.forEach((unit,index)=>{
    setCharacterVisual(unit,"playerServant",()=>{const body=roundedBox(.42,1.22,.38,mats.warrior,.1);body.position.y=.03;return body});
    unit.userData.faction="player";unit.userData.companyId=0;
    unit.userData.hp=soldierSettings.chHealth;unit.userData.maxHp=soldierSettings.chHealth;unit.userData.attack=soldierSettings.chDamage;
    unit.userData.alive=true;unit.userData.roamTarget=null;
    unit.userData.velocity.set(0,0,0);
    resetDuel(unit);restoreSoldierPose(unit);prepareDamageVisual(unit);
    if(unit.userData.healthWidget)unit.remove(unit.userData.healthWidget);makeActorHealthWidget(unit,false);
    unit.position.copy(formationSlot(index,STARTING_SOLDIERS,center,forward));unit.position.y=GROUND_Y;
    unit.visible=true;
    unit.userData.healthWidget.visible=false;
  });
  ensureCompanyAnchor(0);
  updateStats();
}

function clearEnemyHordes(){
  for(const horde of enemyHordes)removeHordeRings(horde);
  enemyUnits.forEach(unit=>battle.remove(unit));
  enemyHordes=[];enemyUnits=[];
  for(const soldier of followers)resetDuel(soldier);
}
function completeEnemyDefeat(){
  if(!activeEncounter||activeEncounter.victoryResolved)return;
  activeEncounter.victoryResolved=true;activeEncounter.done=true;
  clearEnemyHordes();
  nextWaveTimer=1.2;
  showToast(STR.waveCleared);
}
function resolveBattle(){
  if(!activeEncounter)return;
  const state=encounterResolutionState({
    hasEncounter:true,
    encounterDone:activeEncounter.done,
    playerAlive:followers.some(unit=>unit.userData.alive),
    enemyRosterCount:enemyUnits.length,
    livingEnemyCount:enemyUnits.filter(u=>u.userData.alive).length
  });
  if(state==="victory"){completeEnemyDefeat();return}
  if(state==="paused")return;
  if(state==="respawn"){
    const defeatedEncounter=activeEncounter;
    defeatedEncounter.done=true;clearTacticalSelection();showToast(STR.retreat,2500);
    setTimeout(()=>{
      if(activeEncounter!==defeatedEncounter)return;
      resetPlayerArmyAfterDefeat(playerCenter());
      defeatedEncounter.done=false;
      resolveBattle();
    },1800);
    return;
  }
}
function roamDestination(soldier,center,roamRadius,dt){
  const data=soldier.userData;
  if(soldier.position.distanceToSquared(center)>roamRadius**2)return center.clone();
  if(!data.roamTarget||soldier.position.distanceToSquared(data.roamTarget)<.04){
    data.roamWait=(data.roamWait??0)-dt;
    if(data.roamWait<=0){
      data.roamTarget=pointOnCircle(center,rand()*Math.PI*2,Math.sqrt(rand())*(roamRadius-.3));
      data.roamWait=.35+rand()*.85;
    }
  }
  return (data.roamTarget??soldier.position).clone();
}
function moveSoldier(soldier,allies,destination,speed,dt,roaming=false){
  const foe=soldier.userData.lockedTarget;
  let acceleration=5.2;
  if(foe?.userData.alive){
    const motion=updateDuel(soldier,foe,dt);
    destination=motion.desired;speed=motion.speed;acceleration=motion.acceleration;
    if(duelPathNeedsRelock(soldier,destination,dt)){
      releaseStaleDuel(soldier);
      destination=soldier.position.clone();
    }else destination=routeLockedDesired(soldier,destination,foe);
  }
  const spacing=soldierSpacingProfile(!!foe,allies.length);
  const separation=separationVector(soldier.position,allies.filter(other=>other!==soldier),spacing.distance);
  destination.x+=separation.x*spacing.strength;destination.z+=separation.z*spacing.strength;
  const player=soldier.userData.faction==="player";
  const speedMultiplier=roaming
    ? (player?soldierSettings.chRoamSpeed:soldierSettings.enRoamSpeed)
    : (player?soldierSettings.chSeekSpeed:soldierSettings.enSeekSpeed);
  steerTowards(soldier,destination,speed*speedMultiplier,acceleration*speedMultiplier,dt);
  soldier.position.y=GROUND_Y;
}
function updateBattle(dt){
  if(nextWaveTimer>0){nextWaveTimer-=dt;if(nextWaveTimer<=0)spawnWave()}
  updateFloorTiles();
  const companies=ensureCompanyLayout(),attackCenters=new Map(),idleSoldiers=new Map();
  const livingAllies=followers.filter(soldier=>soldier.userData.alive);
  const livingEnemies=enemyUnits.filter(soldier=>soldier.userData.alive);
  const moveIdle=(soldier,allies,center,roamRadius)=>{
    if(soldier.userData.lockedTarget)moveSoldier(soldier,allies,soldier.position.clone(),0,dt);
    else{
      if(soldier.position.distanceToSquared(center)<=roamRadius**2)idleSoldiers.set(soldier,{center,roamRadius});
      moveSoldier(soldier,allies,roamDestination(soldier,center,roamRadius,dt),.85,dt,true);
    }
  };
  for(const company of companies){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    if(!anchor.moving&&company.soldiers.length)attackCenters.set(company.groupIndex,anchor.position);
  }
  if(!activeEncounter.done)assignEngagements(livingAllies,livingEnemies,attackCenters);
  for(const company of companies){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    const soldiers=company.soldiers;
    if(anchor.moving){
      const destinations=soldiers.map((soldier,index)=>formationPoint(anchor,companyFormationOffset(index,soldiers.length,1.42)));
      soldiers.forEach((soldier,index)=>moveSoldier(soldier,livingAllies,destinations[index],2.65,dt));
      if(soldiers.every((soldier,index)=>soldier.position.distanceToSquared(destinations[index])<.04)){
        anchor.position.copy(hordeCenter(soldiers,anchor.position));
        anchor.moving=false;
      }
    }else soldiers.forEach(soldier=>moveIdle(soldier,livingAllies,anchor.position,CH_ROAM_RADIUS));
    updateHordeRings(anchor,anchor.moving?hordeCenter(soldiers,anchor.position):anchor.position,soldiers.length>0);
  }
  for(const horde of enemyHordes){
    const soldiers=horde.soldiers.filter(soldier=>soldier.userData.alive);
    const center=hordeCenter(soldiers,horde.position);
    const detectionCenter=horde.targetCompany==null?horde.position:center;
    let detected=null,distance=EN_DETECTION_RADIUS**2;
    if(!activeEncounter.done)for(const ally of livingAllies){
      const distanceSquared=ally.position.distanceToSquared(detectionCenter);
      if(ally.userData.alive&&distanceSquared<=distance){detected=ally;distance=distanceSquared}
    }
    horde.targetCompany=detected?.userData.companyId??horde.targetCompany;
    const prey=companies[horde.targetCompany]?.soldiers.filter(soldier=>soldier.userData.alive);
    let target=prey?.length?hordeCenter(prey,center):null;
    if(activeEncounter.done||!target||center.distanceToSquared(target)>(EN_DETECTION_RADIUS+EN_ROAM_RADIUS)**2){
      horde.targetCompany=null;target=null;
    }
    for(const soldier of soldiers){
      if(!soldier.userData.alive)continue;
      if(target&&!soldier.userData.lockedTarget){
        soldier.userData.roamTarget=null;
        const destination=target.clone().addScaledVector(soldier.position.clone().sub(center),.55);
        moveSoldier(soldier,livingEnemies,destination,1.8,dt);
      }else moveIdle(soldier,livingEnemies,horde.position,EN_ROAM_RADIUS);
    }
    updateHordeRings(horde,detectionCenter,soldiers.length>0);
  }
  resolveCharacterCollisions();
  for(const [soldier,{center,roamRadius}] of idleSoldiers){
    const point=limitPointToRadius(soldier.position,center,roamRadius);
    soldier.position.x=point.x;soldier.position.z=point.z;
  }
  updateSoldierDamageEffects(dt);updateActorCombatAnimations(dt);updateActorHealthWidgets(dt);
  resolveBattle();updateParticles(dt);updateSelectionVisuals();
}

function buildOverview(){
  overview.clear();hoverable.length=0;
  const water2=new THREE.Mesh(new THREE.CircleGeometry(38,48),mats.water);water2.rotation.x=-Math.PI/2;water2.position.y=-1.2;overview.add(water2);
  campaign.regions.forEach(r=>{
    const revealed=r.revealed, owned=r.owner===FACTION.PLAYER, frontier=revealed&&!owned;
    const m=owned?mats.player:frontier?mats.amber:mat(0x91a6a5);
    const tile=new THREE.Mesh(new THREE.CylinderGeometry(3.25,2.85,1.05,8),m);tile.position.set((r.x-5)*.62,0,(r.z+21)*.45);tile.userData.region=r;tile.castShadow=true;tile.receiveShadow=true;
    overview.add(tile);hoverable.push(tile);
    if(revealed){const b=makeBanner(owned?COLORS.player:(COLORS[r.owner]||COLORS.amber));b.scale.setScalar(.78);b.position.copy(tile.position);b.position.y=.55;overview.add(b)}
    if(!revealed){const mist=new THREE.Mesh(new THREE.SphereGeometry(3.6,12,8),new THREE.MeshBasicMaterial({color:COLORS.water,transparent:true,opacity:.7,depthWrite:false}));mist.scale.y=.35;mist.position.copy(tile.position);mist.position.y=1;overview.add(mist)}
  });
}
function openMap(){clearTacticalSelection();mode="map";battle.visible=false;overview.visible=true;buildOverview();$("map-panel").classList.remove("hidden");synthTone(330,.5,"sine",.025);showToast(STR.revealed,1400)}
function closeMap(){mode="playing";overview.visible=false;battle.visible=true;$("map-panel").classList.add("hidden")}
function ensureCompanyLayout(){
  const companies=Array.from({length:companyCount},(_,groupIndex)=>({groupIndex,soldiers:[]}));
  for(const soldier of followers){
    if(soldier.userData.alive)companies[soldier.userData.companyId].soldiers.push(soldier);
  }
  return companies;
}
function divideCompany(companyId){
  const company=ensureCompanyLayout()[companyId];
  if(!company||!canDivideCompany(company.soldiers.length))return false;
  const newCompanyId=companyCount++;
  for(const soldier of company.soldiers.slice(Math.ceil(company.soldiers.length/2))){
    soldier.userData.companyId=newCompanyId;
  }
  const sourceAnchor=ensureCompanyAnchor(companyId);
  const newAnchor=ensureCompanyAnchor(newCompanyId);
  newAnchor.forward.copy(sourceAnchor.forward);
  if(!sourceAnchor.moving)sourceAnchor.position.copy(companyCenter(companyId));
  showToast(STR.groupDivided,1500);synthTone(520,.2,"triangle",.025);updateDivideControl();updateStats();return true;
}
function updateDivideControl(){
  const button=$("divide-company");if(!button)return;
  const company=selectedCompanyId===null?null:ensureCompanyLayout().find(item=>item.groupIndex===selectedCompanyId);
  button.classList.toggle("hidden",!company||!canDivideCompany(company.soldiers.length));
}
function renderCompanies(){
  const list=$("companies-list");list.replaceChildren();
  for(const company of ensureCompanyLayout().filter(company=>company.soldiers.length)){
    const row=document.createElement("div");row.className="company-row";
    const number=document.createElement("span");number.className="company-number";number.textContent=company.groupIndex+1;
    const copy=document.createElement("div");copy.className="company-copy";
    const title=document.createElement("strong");title.textContent=`${STR.company} ${company.groupIndex+1}`;
    const detail=document.createElement("small");detail.textContent=`${company.soldiers.length} ${STR.soldiers}`;
    copy.append(title,detail);
    row.append(number,copy);
    if(canDivideCompany(company.soldiers.length)){
      const button=document.createElement("button");button.className="split-button";button.textContent=`\u2197 ${STR.divide}`;
      button.onclick=()=>{if(divideCompany(company.groupIndex))renderCompanies()};
      row.append(button);
    }
    list.append(row);
  }
  if(!list.children.length){const empty=document.createElement("p");empty.textContent=STR.noLivingSoldiers;list.append(empty)}
}
function openCompanies(){
  if(mode!=="playing")return;
  clearTacticalSelection();
  mode="companies";renderCompanies();$("companies-panel").classList.remove("hidden");synthTone(250,.18,"sine",.018);
}
function closeCompanies(){if(mode!=="companies")return;mode="playing";$("companies-panel").classList.add("hidden")}
function chooseRegion(region){
  if(hasActiveDuels()){showToast(STR.battleLocked,1200);return}
  if(!region.revealed||region.owner===FACTION.PLAYER)return;
  selectedRegion=region.id;closeMap();settleCompanyAnchors();spawnWave();showToast(STR.objective,1200);
}

function pointerWorld(e){
  if(mode!=="map"&&!tacticalInputEnabled(mode))return;
  const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  if(mode==="map"){const hit=raycaster.intersectObjects(hoverable,false)[0];if(hit)chooseRegion(hit.object.userData.region);return}
  const actorHit=raycaster.intersectObjects([...followers.filter(unit=>unit.userData.alive&&unit.visible)],true)
    .map(hit=>{let object=hit.object;while(object&&object!==battle&&!Number.isInteger(object.userData?.companyId))object=object.parent;return object&&object!==battle?object:null})
    .find(Boolean);
  if(actorHit){
    selectCompany(actorHit.userData.companyId);
    return;
  }
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();if(raycaster.ray.intersectPlane(plane,p)&&selectedCompanyId!==null){
    if(issueCompanyOrder(p)){
      const marker=$("tap-marker");marker.style.left=`${e.clientX}px`;marker.style.top=`${e.clientY}px`;marker.classList.remove("pulse");void marker.offsetWidth;marker.classList.add("pulse");
      $("mobile-command")?.classList.add("dismissed");
    }
  }
}
function hoverTacticalGrid(e){
  if(!tacticalInputEnabled(mode)||selectedCompanyId===null)return;
  const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(plane,p)){
    const cell=snapTacticalCell(p,COMMAND_CELL,COMMAND_GRID_OFFSET);
    if(!commandHoverCell||cell.x!==commandHoverCell.x||cell.z!==commandHoverCell.z){commandHoverCell=cell;refreshCommandGrid()}
  }
}
function editorGroundPoint(event){
  const rect=canvas.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(pointer,camera);
  return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),new THREE.Vector3());
}
canvas.addEventListener("pointerdown",event=>{
  if(mode!=="editor"||event.button!==0)return;
  const point=editorGroundPoint(event);
  if(!point)return;
  editorDrag={pointerId:event.pointerId,point};
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add("editor-dragging");
});
canvas.addEventListener("pointermove",event=>{
  if(mode!=="editor"||!editorDrag||editorDrag.pointerId!==event.pointerId)return;
  const point=editorGroundPoint(event);
  if(!point)return;
  const offset=editorDrag.point.clone().sub(point);
  editorCamera.focus.add(offset);camera.position.add(offset);
  camera.updateMatrixWorld(true);updateFloorTiles();
});
function endEditorDrag(event){
  if(!editorDrag||editorDrag.pointerId!==event.pointerId)return;
  editorDrag=null;canvas.classList.remove("editor-dragging");
  if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener("pointerup",endEditorDrag);
canvas.addEventListener("pointercancel",endEditorDrag);
canvas.addEventListener("wheel",event=>{
  if(mode!=="editor")return;
  event.preventDefault();
  const offset=camera.position.clone().sub(editorCamera.focus);
  const distance=offset.length();
  const nextDistance=THREE.MathUtils.clamp(distance*Math.exp(event.deltaY*.001),10,110);
  camera.position.copy(editorCamera.focus).add(offset.multiplyScalar(nextDistance/distance));
  camera.updateMatrixWorld(true);updateFloorTiles();
},{passive:false});
canvas.addEventListener("pointerdown",pointerWorld);
canvas.addEventListener("pointermove",hoverTacticalGrid);
function togglePause(forcePaused){
  const shouldPause=forcePaused??mode==="playing";
  if(shouldPause&&mode==="playing"){
    clearTacticalSelection();mode="paused";$("pause").textContent=STR.resumeGame;$("pause").setAttribute("aria-label",STR.resumeGame);
    $("pause-state").textContent=STR.paused;$("pause-state").classList.remove("hidden");sounds.music.pause();
  }else if(!shouldPause&&mode==="paused"){
    mode="playing";$("pause").textContent=STR.pause;$("pause").setAttribute("aria-label",STR.pause);$("pause-state").classList.add("hidden");
    if(audioOn)sounds.music.play().catch(()=>{});
  }
}
addEventListener("keydown",e=>{if(e.code==="Space"&&mode!=="editor"){e.preventDefault();mode==="map"?closeMap():mode==="playing"&&openMap()}if(e.code==="Escape"){if(mode==="editor")closeEditor();else if(mode==="paused")togglePause(false);else if(selectedCompanyId!==null)clearTacticalSelection();else if(mode==="map")closeMap();else if(mode==="companies")closeCompanies()}});
$("return").onclick=closeMap;
function refreshEditor(){
  $("editor-show-rings").checked=showRings;
  for(const [name,value] of [["ch-roam",CH_ROAM_RADIUS],["en-roam",EN_ROAM_RADIUS],["attack",CH_ATTACK_RADIUS],["detection",EN_DETECTION_RADIUS],["thickness",ringThickness],["zoom",cameraZoom],["fog",scene.fog.density],["en-roam-speed",soldierSettings.enRoamSpeed],["en-seek-speed",soldierSettings.enSeekSpeed],["en-damage",soldierSettings.enDamage],["en-size",soldierSettings.enSize],["en-health",soldierSettings.enHealth],["ch-health",soldierSettings.chHealth],["ch-roam-speed",soldierSettings.chRoamSpeed],["ch-seek-speed",soldierSettings.chSeekSpeed],["ch-damage",soldierSettings.chDamage],["ch-size",soldierSettings.chSize]]){
    $("editor-"+name).value=value;
    $("editor-"+name+"-value").textContent=value.toFixed(name==="fog"?3:name.includes("damage")?0:name==="thickness"||name==="zoom"||name.includes("speed")||name.includes("size")?2:1);
  }
  for(const soldier of [...followers,...enemyUnits]){
    const player=soldier.userData.faction==="player";
    soldier.userData.attack=player?soldierSettings.chDamage:soldierSettings.enDamage;
    const maximumHealth=player?soldierSettings.chHealth:soldierSettings.enHealth;
    if(soldier.userData.maxHp!==maximumHealth){
      const healthRatio=Math.max(0,soldier.userData.hp)/soldier.userData.maxHp;
      soldier.userData.maxHp=maximumHealth;
      soldier.userData.hp=healthRatio*maximumHealth;
      const bar=soldier.userData.healthWidget?.userData;
      if(bar){bar.current=soldier.userData.hp;bar.lagHealth=soldier.userData.hp}
    }
    const visual=soldier.children.find(child=>child.userData.characterVisual);
    if(visual){
      const size=player?soldierSettings.chSize:soldierSettings.enSize;
      visual.scale.copy(visual.userData.baseScale).multiplyScalar(size);
    }
  }
  const updateRing=(ring,radius)=>{
    ring.scale.setScalar(radius);
    ring.geometry.dispose();
    ring.geometry=new THREE.RingGeometry(Math.max(0,1-ringThickness/radius),1,64);
  };
  for(const anchor of companyAnchors.values()){
    updateRing(anchor.roamRing,CH_ROAM_RADIUS);updateRing(anchor.rangeRing,CH_ATTACK_RADIUS);
    anchor.roamRing.visible=showRings&&anchor.ringsActive!==false;anchor.rangeRing.visible=showRings&&anchor.ringsActive!==false;
  }
  for(const horde of enemyHordes){
    updateRing(horde.roamRing,EN_ROAM_RADIUS);updateRing(horde.rangeRing,EN_DETECTION_RADIUS);
    horde.roamRing.visible=showRings&&horde.ringsActive!==false;horde.rangeRing.visible=showRings&&horde.ringsActive!==false;
  }
}
let editorPreviousMode="playing";
function openEditor(){
  if(mode!=="playing"&&mode!=="paused")return;
  editorPreviousMode=mode;clearTacticalSelection();
  editorCamera={focus:gameplayCameraFocus.clone(),focusAtOpen:gameplayCameraFocus.clone(),position:camera.position.clone(),quaternion:camera.quaternion.clone(),scale:gameplayCameraScale};
  mode="editor";canvas.classList.add("editor-panning");
  $("editor-error").classList.add("hidden");
  $("pause-state").classList.add("hidden");$("editor-panel").classList.remove("hidden");
  $("hud").classList.add("editing");sounds.music.pause();refreshEditor();$("editor-close").focus();
}
function closeEditor(){
  if(mode!=="editor")return;
  applyEditorSettings(savedEditorSettings);refreshEditor();
  if(editorDrag&&canvas.hasPointerCapture(editorDrag.pointerId))canvas.releasePointerCapture(editorDrag.pointerId);
  editorDrag=null;canvas.classList.remove("editor-panning","editor-dragging");
  gameplayCameraFocus.copy(editorCamera.focusAtOpen);
  camera.position.copy(editorCamera.position);camera.quaternion.copy(editorCamera.quaternion);
  gameplayCameraScale=editorCamera.scale;editorCamera=null;
  mode=editorPreviousMode;updateFloorTiles();$("editor-panel").classList.add("hidden");$("hud").classList.remove("editing");
  if(mode==="paused")$("pause-state").classList.remove("hidden");
  else if(audioOn)sounds.music.play().catch(()=>{});
  $("editor-open").focus();
}
$("editor-open").onclick=openEditor;
$("editor-close").onclick=closeEditor;
$("editor-done").onclick=()=>{
  const settings=currentEditorSettings();
  try{
    localStorage.setItem(editorSettingsKey,JSON.stringify(settings));
    savedEditorSettings=settings;
    closeEditor();
  }catch{
    $("editor-error").textContent="Settings could not be saved. Check your browser storage settings.";
    $("editor-error").classList.remove("hidden");
  }
};
$("editor-ch-roam").oninput=event=>{CH_ROAM_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-en-roam").oninput=event=>{EN_ROAM_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-attack").oninput=event=>{CH_ATTACK_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-detection").oninput=event=>{EN_DETECTION_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-thickness").oninput=event=>{ringThickness=Number(event.target.value);refreshEditor()};
$("editor-zoom").oninput=event=>{
  const previousZoom=cameraZoom;
  cameraZoom=Number(event.target.value);
  const offset=camera.position.clone().sub(editorCamera.focus).multiplyScalar(previousZoom/cameraZoom);
  camera.position.copy(editorCamera.focus).add(offset);
  refreshEditor();
};
$("editor-show-rings").onchange=event=>{showRings=event.target.checked;refreshEditor()};
$("editor-fog").oninput=event=>{scene.fog.density=Number(event.target.value);refreshEditor()};
for(const [field,key] of [["en-roam-speed","enRoamSpeed"],["en-seek-speed","enSeekSpeed"],["en-damage","enDamage"],["en-size","enSize"],["en-health","enHealth"],["ch-health","chHealth"],["ch-roam-speed","chRoamSpeed"],["ch-seek-speed","chSeekSpeed"],["ch-damage","chDamage"],["ch-size","chSize"]]){
  $("editor-"+field).oninput=event=>{soldierSettings[key]=Number(event.target.value);refreshEditor()};
}
$("editor-reset").onclick=()=>{applyEditorSettings(defaultEditorSettings);refreshEditor()};
$("companies").onclick=openCompanies;$("companies-close").onclick=closeCompanies;
$("divide-company").onclick=()=>{if(selectedCompanyId!==null&&divideCompany(selectedCompanyId)){rebuildSelectionVisuals();refreshCommandGrid()}};
$("pause").onclick=()=>togglePause();
$("sound").onclick=()=>{audioOn=!audioOn;sounds.music.muted=!audioOn;$("sound").textContent=audioOn?STR.audioOn:STR.audioOff};
$("restart").onclick=()=>{
  try{sessionStorage.setItem("crownwake.restart","1")}catch{}
  location.reload();
};
addEventListener("blur",()=>{if(mode==="playing")togglePause(true)});

function showToast(text,ms=1800){const t=$("toast");t.textContent=text;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),ms)}
function updateStats(){const count=followers.filter(u=>u.userData.alive).length;$("army-count").textContent=count;$("army-button-count").textContent=count;$("territory-count").textContent=`${campaign.conquered.size}/7`}
function win(){mode="end";$("end-title").textContent=STR.victory;$("end-screen").classList.remove("hidden");$("hud").classList.add("hidden")}
function start(){mode="playing";$("title-screen").classList.add("hidden");$("hud").classList.remove("hidden");$("pause").textContent=STR.pause;$("pause").setAttribute("aria-label",STR.pause);$("sound").textContent=audioOn?STR.audioOn:STR.audioOff;$("mobile-command").textContent=STR.tapToMove;updateStats();sounds.music.play().catch(()=>{});showToast(STR.objective)}
$("begin").onclick=start;$("retry").onclick=()=>location.reload();
try{
  if(sessionStorage.getItem("crownwake.restart")==="1"){
    sessionStorage.removeItem("crownwake.restart");start();
  }
}catch{}

function hasActiveDuels(){
  return followers.some(soldier=>soldier.userData.alive&&soldier.userData.lockedTarget?.userData.alive);
}
function activeCombatCameraFrame(){
  if(!activeEncounter||activeEncounter.done||!hasActiveDuels())return null;
  return tacticalCameraFrame(activeCombatantPoints([...followers,...enemyUnits]),{aspect:camera.aspect});
}

function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener("resize",resize);addEventListener("orientationchange",resize);
const dev=new URLSearchParams(location.search).has("dev");if(dev)$("dev").style.display="block";
let frames=0,fps=0,fpsAt=performance.now(),acc=0,last=performance.now();const STEP=1/60;
function loop(now){
  requestAnimationFrame(loop);let frame=Math.min(.05,(now-last)/1000);last=now;acc+=frame;if(mode==="playing")totalTime+=frame;
  const gp0=navigator.getGamepads?.()[0], padDown=!!gp0?.buttons?.[0]?.pressed;
  if(padDown&&!padPrev.has(0)&&mode!=="editor"){mode==="map"?closeMap():mode==="playing"&&openMap()} padDown?padPrev.add(0):padPrev.delete(0);
  while(acc>=STEP){if(mode==="playing")updateBattle(STEP*tacticalCommandScale(selectedCompanyId!==null));acc-=STEP}
  const mapMode=mode==="map",combatFrame=mapMode?null:activeCombatCameraFrame();
  let focus,desired;
  if(mapMode){
    focus=new THREE.Vector3(0,0,-1);desired=new THREE.Vector3(10,31,26);
  }else if(mode==="editor"){
    focus=editorCamera.focus;desired=camera.position.clone();
  }else{
    const focusTarget=combatFrame?new THREE.Vector3(combatFrame.x,0,combatFrame.z):playerCenter();
    const focusEase=1-Math.pow(.006,frame),zoomEase=1-Math.pow(.35,frame);
    gameplayCameraFocus.lerp(focusTarget,focusEase);
    gameplayCameraScale+=((combatFrame?.scale??1)-gameplayCameraScale)*zoomEase;
    focus=gameplayCameraFocus;
    desired=focus.clone().add(new THREE.Vector3(11,18,18).multiplyScalar(gameplayCameraScale/cameraZoom));
  }
  camera.position.lerp(desired,1-Math.pow(.001,frame));const look=focus.clone();look.y=mapMode?0:.4;camera.lookAt(look);
  if(!mapMode){sun.position.set(focus.x-8,18,focus.z+7);sun.target.position.set(focus.x,0,focus.z);sun.target.updateMatrixWorld()}
  if(shake>0){camera.position.x+=(rand()-.5)*shake;camera.position.y+=(rand()-.5)*shake;shake*=.83}
  for(const flag of flags)flag.rotation.y=-.12+Math.sin(totalTime*2+flag.id)*.08;
  renderer.render(scene,camera);
  if(dev&&now-fpsAt>500){fps=Math.round(frames*1000/(now-fpsAt));$("dev").textContent=`${fps} fps · ${renderer.info.render.calls} draws · ${followers.length+enemyUnits.length} units`;frames=0;fpsAt=now}frames++;
}
requestAnimationFrame(loop);
