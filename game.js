import "./editor-icons.js";
import { BOMB_KEY, bombDefaults, bombBounds, triggerBomb } from "./bomb-blueprint.js";
import { chooseObjective, needsHealth, orangeBattle } from "./enemy-objectives.js";
import { TILE_SIZE, ITEM_MARGIN, mapBounds, insideMap, clampToMap, chooseHordeSpawn, bufferedFloorKeys, addVisibleFloor } from "./map-window.js";
import { markRecruit, clearSoldierFeedback, updateSoldierFeedback, markHealed, updateHealingGlow, displayedHealth } from "./soldier-feedback.js";
import { animationDefaults, animationBounds, animateBlueprint } from "./blueprint-animations.js";
import { createPlacementGizmo } from "./placement-gizmo.js";
import { axes, scaleAxes, transformType, transformDefaults, transformBounds, migrateSizes, readAdjustment, applyModelTransform } from "./blueprint-transforms.js";
import { HEALTH_KEY, SQUARE_KEY, TALL_KEY, migrateBoxCounts, spawnCategory, nearestInjured, collectHealth, scheduleSpawns } from "./pickup-blueprints.js";
import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { STR } from "./strings.js";
import { expandedObstacle, findObstaclePath, pointInsideObstacle } from "./navigation.js";
import { chargeImpact } from "./charge.js";
import { BOX_MAX_HEALTH, boxApproach, lootAttackSlots, assignLootSlots, applyBoxDamage, rollLootOutcome, advanceIndicatorPulse, lootSpawnSpacing } from "./loot-interaction.js";
import { DUEL_PHASE, FACTION, actorCollisionProfile, advanceDuelState, advanceGroundFragment, advanceLaggingHealthBar, advancePathFailure, arrivalSpeed, canApplyAttackDamage, canDivideCompany, chooseLocalDetour, combatVisualPose, defeatRosterPlan, duelAttackHits, environmentGrade, floorTileKeys, hitKnockback, limitPointToRadius, makeCampaign, nextDuelTurn, particleBudgetAllows, resolveBoxOverlap, separationVector, smoothAngle, snapTacticalCell, soldierFragmentCount, soldierSpacingProfile, tacticalCellAction, tacticalCellBlocked, tacticalCommandScale, tacticalInputEnabled } from "./sim-runtime-20260724g.js";

const $ = id => document.getElementById(id);
const ENVIRONMENT=environmentGrade();
for (const [id, key] of [["title","title"],["subtitle","subtitle"],["begin","begin"],["pause-status","paused"],["how-to","howTo"],["return","closeMap"],["army-label","army"],["territory-label","territory"],["map-hint","mapHint"],["fortify","lockedFortify"],["retry","retry"],["companies-kicker","yourArmy"],["companies-title","companies"],["companies-hint","companiesHint"],["companies-close","resume"]]) $(id).textContent = STR[key];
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
let cameraZoom = 1, cameraVerticalOffset=0, ringThickness = .04;
function applyCameraOffset(){
  camera.aspect=innerWidth/innerHeight;
  if(cameraVerticalOffset===0)camera.clearViewOffset();
  else camera.setViewOffset(innerWidth,innerHeight,0,cameraVerticalOffset*innerHeight,innerWidth,innerHeight);
  camera.updateProjectionMatrix();
}
let editorCamera=null,editorDrag=null;

scene.add(new THREE.HemisphereLight(0xf3f0e5, 0x566466, ENVIRONMENT.hemisphereIntensity));
const sun = new THREE.DirectionalLight(0xf7f1df, ENVIRONMENT.sunIntensity);
sun.position.set(-8, 18, 7); sun.castShadow = true;
sun.shadow.mapSize.set(512, 512); sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.near=.5;sun.shadow.camera.far=500;sun.shadow.camera.updateProjectionMatrix();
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
const HORDE_COLORS=[0x22262b,0xf07822,0xc34b48,0x8a4aaf,0x95603a,0x4873bc,0x40934c];
let CH_ROAM_RADIUS=2.6,EN_ROAM_RADIUS=2.6,CH_ATTACK_RADIUS=4,EN_DETECTION_RADIUS=12;
const editorSettingsKey="crownwake.editorSettings";
const blueprintTypes=["health","square","tall","bomb"];
const blueprintDefaults={...bombDefaults,healthLocked:false,squareLocked:false,tallLocked:false,...transformDefaults,...animationDefaults,tallHealth:BOX_MAX_HEALTH,squareCount:1,tallCount:1,healAmount:15,healFillDelay:.3,healFillTime:2,pickupRadius:1.5,healthCount:2,healthDelayMin:5,healthDelayMax:10};
const blueprints={...blueprintDefaults};
const defaultEditorSettings={...blueprintDefaults,chRoam:2.6,enRoam:2.6,attack:4,detection:12,thickness:.04,zoom:1,cameraVerticalOffset:0,fog:.013,mapSize:9,hordeCount:10,spawnSeparation:20,enRoamInterval:10,enRoamDistance:20,enRoamDistanceMin:12,enChargeDistance:9,enChargeDelay:2.5,enChargeSpeed:16,enSoldierMin:3,enSoldierMax:5,lootBoxHealth:BOX_MAX_HEALTH,lootBoxDelay:5,lootDelayMin:5,lootDelayMax:6,indicatorLength:42,indicatorThickness:4,indicatorGlow:1,blobLength:78,indicatorExtent:1,indicatorTiming:2,lootIndicatorLength:42,lootIndicatorThickness:4,lootIndicatorGlow:1,lootBlobLength:78,lootIndicatorExtent:1,lootIndicatorTiming:2,lootIndicatorInterval:5,lootPulseMin:5,lootPulseMax:6,enPulseMin:2,enPulseMax:3,lootShowIndicator:true,lootShowIndicatorBlock:true,enRoamSpeed:1,enSeekSpeed:1,enSway:1,enDamage:8,enSize:1,enHealth:25.6,chRoamSpeed:1,chSeekSpeed:.7,chSway:1,chDamage:10,chSize:1,chHealth:32,showRings:true,showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showEvadeRing:true,showNavigation:false,showCollision:false,showIndicator:false,showIndicatorBlock:false};
let mapSize=9,hordeCount=10,spawnSeparation=20,enRoamInterval=10,enRoamDistance=20,enRoamDistanceMin=12,enChargeDistance=9,enChargeDelay=2.5,enChargeSpeed=16,lootBoxHealth=BOX_MAX_HEALTH,lootBoxDelay=5,lootDelayMin=5,lootDelayMax=6;
let lootIndicatorSettings={},pulseRanges={};
let ringVisibility={showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showEvadeRing:true};
let soldierSettings={},showRings=true,showNavigation=false,showCollision=false,showIndicator=false,showIndicatorBlock=false,indicatorLength=42,indicatorThickness=4,indicatorGlow=1,blobLength=78,indicatorExtent=1,indicatorTiming=2;
function applyEditorSettings(settings){
  for(const key of Object.keys(blueprints))blueprints[key]=settings[key];
  CH_ROAM_RADIUS=settings.chRoam;EN_ROAM_RADIUS=settings.enRoam;CH_ATTACK_RADIUS=settings.attack;EN_DETECTION_RADIUS=settings.detection;
  lootBoxHealth=settings.lootBoxHealth;lootBoxDelay=settings.lootBoxDelay;lootDelayMin=settings.lootDelayMin;lootDelayMax=settings.lootDelayMax;
  mapSize=settings.mapSize;hordeCount=settings.hordeCount;spawnSeparation=settings.spawnSeparation;enRoamInterval=settings.enRoamInterval;enRoamDistance=settings.enRoamDistance;enRoamDistanceMin=settings.enRoamDistanceMin;enChargeDistance=settings.enChargeDistance;enChargeDelay=settings.enChargeDelay;enChargeSpeed=settings.enChargeSpeed;
  ringThickness=settings.thickness;cameraZoom=settings.zoom;cameraVerticalOffset=settings.cameraVerticalOffset;applyCameraOffset();scene.fog.density=settings.fog;showRings=settings.showRings;showNavigation=settings.showNavigation;showCollision=settings.showCollision;showIndicator=settings.showIndicator;showIndicatorBlock=settings.showIndicatorBlock;indicatorLength=settings.indicatorLength;indicatorThickness=settings.indicatorThickness;indicatorGlow=settings.indicatorGlow;blobLength=settings.blobLength;indicatorExtent=settings.indicatorExtent;indicatorTiming=settings.indicatorTiming;
  lootIndicatorSettings={lootIndicatorLength:settings.lootIndicatorLength,lootIndicatorThickness:settings.lootIndicatorThickness,lootIndicatorGlow:settings.lootIndicatorGlow,lootBlobLength:settings.lootBlobLength,lootIndicatorExtent:settings.lootIndicatorExtent,lootIndicatorTiming:settings.lootIndicatorTiming,lootIndicatorInterval:settings.lootIndicatorInterval,lootShowIndicator:settings.lootShowIndicator,lootShowIndicatorBlock:settings.lootShowIndicatorBlock};
  pulseRanges={lootPulseMin:settings.lootPulseMin,lootPulseMax:settings.lootPulseMax,enPulseMin:settings.enPulseMin,enPulseMax:settings.enPulseMax};
  ringVisibility={showRoamRing:settings.showRoamRing,showChRoamRing:settings.showChRoamRing,showEnRoamRing:settings.showEnRoamRing,showAttackRing:settings.showAttackRing,showDetectionRing:settings.showDetectionRing,showEvadeRing:settings.showEvadeRing};
  soldierSettings={enRoamSpeed:settings.enRoamSpeed,enSeekSpeed:settings.enSeekSpeed,enSway:settings.enSway,enSoldierMin:settings.enSoldierMin,enSoldierMax:settings.enSoldierMax,enDamage:settings.enDamage,enSize:settings.enSize,enHealth:settings.enHealth,chRoamSpeed:settings.chRoamSpeed,chSeekSpeed:settings.chSeekSpeed,chSway:settings.chSway,chDamage:settings.chDamage,chSize:settings.chSize,chHealth:settings.chHealth};
}
function currentEditorSettings(){
  return {...blueprints,chRoam:CH_ROAM_RADIUS,enRoam:EN_ROAM_RADIUS,attack:CH_ATTACK_RADIUS,detection:EN_DETECTION_RADIUS,thickness:ringThickness,zoom:cameraZoom,cameraVerticalOffset,fog:scene.fog.density,mapSize,hordeCount,spawnSeparation,enRoamInterval,enRoamDistance,enRoamDistanceMin,enChargeDistance,enChargeDelay,enChargeSpeed,lootBoxHealth,lootBoxDelay,lootDelayMin,lootDelayMax,showRings,showNavigation,showCollision,showIndicator,showIndicatorBlock,indicatorLength,indicatorThickness,indicatorGlow,blobLength,indicatorExtent,indicatorTiming,...lootIndicatorSettings,...pulseRanges,...ringVisibility,...soldierSettings};
}
function loadEditorSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(editorSettingsKey));
    const stored=saved&&{...defaultEditorSettings,...saved};
    if(stored){
      if(saved.tallHealth===undefined)stored.tallHealth=stored.lootBoxHealth;
      if(Number.isInteger(stored.healthCount))stored.healthCount=Math.min(10,stored.healthCount);
      // Older bombs used the detection radius for damage too.
      if(saved.bombBlastRadius===undefined)stored.bombBlastRadius=stored.bombRadius;
      migrateSizes(stored,saved);
      migrateBoxCounts(stored,saved);
      if(saved.enRoamDistanceMin===undefined&&Number.isFinite(saved.enRoamDistance))stored.enRoamDistanceMin=Math.max(1,Math.min(saved.enRoamDistance-1,Math.round(saved.enRoamDistance*.6)));
      if(saved.lootDelayMin===undefined&&Number.isFinite(saved.lootBoxDelay)){stored.lootDelayMin=Math.min(59,saved.lootBoxDelay);stored.lootDelayMax=stored.lootDelayMin+1}
      if(saved.lootPulseMin===undefined&&Number.isFinite(saved.lootIndicatorInterval))stored.lootPulseMin=stored.lootPulseMax=saved.lootIndicatorInterval;
      if(saved.showChRoamRing===undefined&&typeof saved.showRoamRing==="boolean")stored.showChRoamRing=saved.showRoamRing;
      if(saved.showEnRoamRing===undefined&&typeof saved.showRoamRing==="boolean")stored.showEnRoamRing=saved.showRoamRing;
      if(saved.showIndicatorBlock===undefined)stored.showIndicatorBlock=stored.showIndicator;
      for(const [loot,enemy] of [["lootIndicatorLength","indicatorLength"],["lootIndicatorThickness","indicatorThickness"],["lootIndicatorGlow","indicatorGlow"],["lootBlobLength","blobLength"],["lootIndicatorExtent","indicatorExtent"],["lootIndicatorTiming","indicatorTiming"]])if(saved[loot]===undefined&&Number.isFinite(saved[enemy]))stored[loot]=saved[enemy];
      if(saved.chRoam===undefined&&Number.isFinite(saved.roam))stored.chRoam=saved.roam;
      if(saved.enRoam===undefined&&Number.isFinite(saved.roam))stored.enRoam=saved.roam;
      if(saved.enRoamSpeed===undefined&&Number.isFinite(saved.enSpeed))stored.enRoamSpeed=saved.enSpeed;
      if(saved.enSeekSpeed===undefined&&Number.isFinite(saved.enSpeed))stored.enSeekSpeed=saved.enSpeed;
      if(saved.chRoamSpeed===undefined&&Number.isFinite(saved.chSpeed))stored.chRoamSpeed=saved.chSpeed;
      if(saved.chSeekSpeed===undefined&&Number.isFinite(saved.chSpeed))stored.chSeekSpeed=Math.max(.25,Math.min(2,saved.chSpeed*.7));
    }
    const bounds={...bombBounds,...transformBounds,...animationBounds,tallHealth:[1,200],squareCount:[0,12],tallCount:[0,12],healAmount:[1,100],healFillDelay:[0,1],healFillTime:[.1,2.5],pickupRadius:[.75,6],healthCount:[0,10],healthDelayMin:[0,59],healthDelayMax:[1,60],chRoam:[1,10.5],enRoam:[1,10.5],attack:[3.6,24],detection:[8.1,20],thickness:[.02,.2],zoom:[.35,1.5],cameraVerticalOffset:[-.3,.3],fog:[0,.05],mapSize:[5,21],hordeCount:[1,12],spawnSeparation:[0,50],enRoamInterval:[1,60],enRoamDistance:[2,50],enRoamDistanceMin:[1,49],enChargeDistance:[1,10],enChargeDelay:[0,10],enChargeSpeed:[4,30],lootBoxHealth:[1,200],lootBoxDelay:[0,60],lootDelayMin:[0,59],lootDelayMax:[1,60],indicatorLength:[10,120],indicatorThickness:[1,12],indicatorGlow:[0,5],blobLength:[1,300],indicatorExtent:[.1,4],indicatorTiming:[.5,6],lootIndicatorLength:[10,120],lootIndicatorThickness:[1,12],lootIndicatorGlow:[0,5],lootBlobLength:[1,300],lootIndicatorExtent:[.1,4],lootIndicatorTiming:[.5,6],lootIndicatorInterval:[1,10],lootPulseMin:[1,10],lootPulseMax:[1,10],enPulseMin:[1,10],enPulseMax:[1,10],enRoamSpeed:[.25,3],enSeekSpeed:[.25,3],enSway:[0,2],enSoldierMin:[1,10],enSoldierMax:[1,10],enDamage:[1,30],enSize:[.5,2],enHealth:[1,100],chRoamSpeed:[.25,3],chSeekSpeed:[.25,3],chSway:[0,2],chDamage:[1,30],chSize:[.5,2],chHealth:[1,100]};
    if(!stored||typeof stored.showRings!=="boolean"||["showRoamRing","showChRoamRing","showEnRoamRing","showAttackRing","showDetectionRing","showEvadeRing"].some(key=>typeof stored[key]!=="boolean")||typeof stored.showNavigation!=="boolean"||typeof stored.showCollision!=="boolean"||typeof stored.showIndicator!=="boolean"||typeof stored.showIndicatorBlock!=="boolean"||typeof stored.lootShowIndicator!=="boolean"||typeof stored.lootShowIndicatorBlock!=="boolean"||!Object.entries(bounds).every(([key,[min,max]])=>typeof stored[key]==="number"&&Number.isFinite(stored[key])&&stored[key]>=min&&stored[key]<=max))return {...defaultEditorSettings};
    if(stored.enRoamDistanceMin>=stored.enRoamDistance)stored.enRoamDistanceMin=stored.enRoamDistance-1;
    if(stored.healthDelayMin>=stored.healthDelayMax)stored.healthDelayMax=stored.healthDelayMin+1;
    if(stored.lootDelayMin>=stored.lootDelayMax){stored.lootDelayMax=Math.min(60,stored.lootDelayMin+1);stored.lootDelayMin=Math.min(stored.lootDelayMin,stored.lootDelayMax-1)}
    for(const type of ["loot","en"]){
      const min=type+"PulseMin",max=type+"PulseMax";
      if(stored[min]>=stored[max]){stored[max]=Math.min(10,stored[min]+1);stored[min]=Math.min(stored[min],stored[max]-1)}
    }
    stored.bombBlastRadius=Math.max(stored.bombRadius,stored.bombBlastRadius);
    const blueprintFlags={};
    for(const type of blueprintTypes){
      const key=type+"Animation";
      blueprintFlags[key]=typeof stored[key]==="boolean"?stored[key]:animationDefaults[key];
      blueprintFlags[type+"Locked"]=stored[type+"Locked"]===true;
    }
    return {...blueprintFlags,...Object.fromEntries(Object.keys(bounds).map(key=>[key,stored[key]])),showRings:stored.showRings,showRoamRing:stored.showRoamRing,showChRoamRing:stored.showChRoamRing,showEnRoamRing:stored.showEnRoamRing,showAttackRing:stored.showAttackRing,showDetectionRing:stored.showDetectionRing,showEvadeRing:stored.showEvadeRing,showNavigation:stored.showNavigation,showCollision:stored.showCollision,showIndicator:stored.showIndicator,showIndicatorBlock:stored.showIndicatorBlock,lootShowIndicator:stored.lootShowIndicator,lootShowIndicatorBlock:stored.lootShowIndicatorBlock};
  }catch{return {...defaultEditorSettings}}
}
let savedEditorSettings=loadEditorSettings();
applyEditorSettings(savedEditorSettings);
const STARTING_POSITION=pointOnCircle(new THREE.Vector3(),Math.random()*Math.PI*2,Math.sqrt(Math.random())*7);
let followers=[],enemyUnits=[],enemyHordes=[];
const particles=[];
const MAX_ACTIVE_PARTICLES=180;
let totalTime = 0, shake = 0, reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches, audioOn = false;
let selectedRegion = 2, chKills = 0, pendingHordes = 0, waveNumber = 0, hordeRetryAt = 0;
let companyCount=1,emptyArmyByChoice=false;
let selectedCompanyId=null,commandHoverCell=null;
const companyAnchors=new Map(),COMMAND_CELL=3.6,COMMAND_GRID_OFFSET=1.8,COMMAND_GRID_RADIUS=6;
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
  if(data.heal)data.heal.fill=null;
  data.current=Math.max(0,unit.userData.hp);data.lagHealth=Math.max(data.lagHealth,previousHealth);
  data.hold=.24;data.visibleTimer=data.alwaysVisible?Infinity:1.6;
  data.main.material.color.setHex(unit.userData.faction==="player"?COLORS.player:unit.userData.hordeColor);
  unit.userData.healthWidget.visible=true;
}
function updateActorHealthWidgets(dt){
  for(const unit of [...followers,...enemyUnits,...placedModels.filter(model=>model.userData.interactable)]){
    const widget=unit.userData.healthWidget,data=widget?.userData;if(!data)continue;
    const healing=data.heal&&updateHealingGlow(unit,totalTime,reducedMotion);
    if(!unit.userData.alive){widget.visible=false;continue}
    data.current=Math.max(0,unit.userData.hp);
    const shown=healing&&!reducedMotion?displayedHealth(data,totalTime):data.current;
    const state=advanceLaggingHealthBar({current:shown,lag:data.lagHealth,hold:data.hold,visibleTimer:data.visibleTimer,dt});
    data.lagHealth=state.lag;data.hold=state.hold;data.visibleTimer=state.visibleTimer;
    widget.visible=data.alwaysVisible||data.current<unit.userData.maxHp||!!healing;
    const max=Math.max(1,unit.userData.maxHp);
    setWidgetFill(data.lag,state.lag/max,data.width,data.height);setWidgetFill(data.main,shown/max,data.width,data.height);
    const visual=unit.children.find(child=>child.userData.characterVisual);
    if(visual){
      const base=visual.userData.basePosition;
      widget.position.set(visual.position.x-(base?.x??0),(data.alwaysVisible?1.52:1.42)+visual.position.y-(base?.y??0),visual.position.z-(base?.z??0));
    }
    widget.quaternion.copy(unit.quaternion).invert().multiply(camera.quaternion);
  }
}


const importedModelUrls=[],importedModels=new Map(),placedModels=[];
let hoveredLoot=null;
let lootModelsReady=false;
const spawnStates=[
  {key:SQUARE_KEY,setting:"squareCount"},
  {key:TALL_KEY,setting:"tallCount"},
  {key:HEALTH_KEY,setting:"healthCount"}
].map(spec=>({...spec,queue:[],busy:false,retryAt:0}));
let obstacleRevision=0;
const NAV_CLEARANCE=.315;
function modelLibraryDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("crownwake.modelLibrary",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("models",{keyPath:"id"});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error("Model library is unavailable."));
  });
}
function showImportedModel(model){
  importedModels.set(model.id,model);
  const item=document.createElement("article");item.className="model-item model-draggable";item.draggable=true;item.title="Drag into the level";
  item.addEventListener("dragstart",event=>{event.dataTransfer.setData("text/plain","imported:"+model.id);event.dataTransfer.effectAllowed="copy"});
  const icon=document.createElement("span");icon.className="model-icon";icon.setAttribute("aria-hidden","true");icon.textContent="◆";
  const info=document.createElement("div"),title=document.createElement("strong"),subtitle=document.createElement("small");
  title.textContent=model.name;subtitle.textContent="Imported model · GLB";info.append(title,subtitle);
  const link=document.createElement("a"),url=URL.createObjectURL(model.file);importedModelUrls.push(url);
  link.href=url;link.download=model.name;link.textContent="Download";item.append(icon,info,link);
  const groups=$("imported-model-groups"),modelName=model.name.replace(/\.glb$/i,"");
  if(/box/i.test(modelName)){$("box-model-list").append(item);return}
  let group=[...groups.children].find(element=>element.dataset.modelName===modelName);
  if(!group){
    group=document.createElement("details");group.className="editor-subgroup";group.name="editor-model-groups";group.dataset.modelName=modelName;
    const summary=document.createElement("summary");summary.textContent=modelName;
    const content=document.createElement("div");content.className="editor-subgroup-content";
    const list=document.createElement("div");list.className="model-list";content.append(list);group.append(summary,content);groups.append(group);
  }
  group.querySelector(".model-list").append(item);
}
async function loadImportedModels(){
  try{
    const db=await modelLibraryDatabase();
    const models=await new Promise((resolve,reject)=>{
      const request=db.transaction("models","readonly").objectStore("models").getAll();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();models.forEach(showImportedModel);
  }catch{$("model-import-status").textContent="The model library could not be opened in this browser."}
  try{await restorePlacedModels()}finally{lootModelsReady=true}
}
const builtinModels=new Map();
const blueprintLists=new Map([[BOMB_KEY,"bomb-model-list"],[HEALTH_KEY,"health-model-list"],[SQUARE_KEY,"square-model-list"],[TALL_KEY,"tall-model-list"]]);
for(const item of document.querySelectorAll("[data-model-key]")){
  const key=item.dataset.modelKey,url=item.querySelector("a[download]").getAttribute("href");
  const isBox=key==="builtin:box"||url.startsWith("./Models/Boxes/");
  builtinModels.set(key,{url,isBox});
  const startDrag=event=>{event.dataTransfer.setData("text/plain",key);event.dataTransfer.effectAllowed="copy"};
  item.addEventListener("dragstart",startDrag);
  const destination=blueprintLists.get(key);
  if(destination){
    const copy=item.cloneNode(true);
    copy.addEventListener("dragstart",startDrag);
    $(destination).append(copy);
  }
}
$("model-import").onclick=()=>$("model-import-file").click();
$("model-import-file").onchange=async event=>{
  const file=event.target.files?.[0];if(!file)return;
  const status=$("model-import-status"),button=$("model-import");button.disabled=true;
  status.textContent="Checking model…";
  try{
    if(!file.name.toLowerCase().endsWith(".glb"))throw new Error("Choose a GLB model.");
    const bytes=await file.arrayBuffer();
    if(bytes.byteLength<12||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw new Error("This file is not a valid GLB model.");
    await gltfLoader.parseAsync(bytes,"");
    const model={id:crypto.randomUUID(),name:file.name,file};
    const db=await modelLibraryDatabase();
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction("models","readwrite");transaction.objectStore("models").add(model);
      transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error);
    });
    db.close();showImportedModel(model);status.textContent="Model added to the library.";
  }catch(error){status.textContent=error.message||"Could not import this model."}
  finally{button.disabled=false;event.target.value=""}
};
addEventListener("beforeunload",()=>importedModelUrls.forEach(url=>URL.revokeObjectURL(url)));
loadImportedModels();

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
function boxHealth(key){
  return key===TALL_KEY?blueprints.tallHealth:lootBoxHealth;
}
function applyBlueprintSettings(model){
  const data=model.userData;
  const changed=applyModelTransform(model,blueprints);
  if(data.bombRing){
    data.bombRing.scale.setScalar(blueprints.bombRadius);
    data.blastRing.scale.setScalar(blueprints.bombBlastRadius);
  }
  if(!data.interactable)return;
  const hp=boxHealth(data.placedModelKey);
  if(changed){
    const size=data.visualSize;
    data.obstacle={halfX:size.x/2,halfZ:size.z/2,height:size.y};
    data.collisionDebug.box.min.set(-size.x/2,0,-size.z/2);data.collisionDebug.box.max.set(size.x/2,size.y,size.z/2);
    data.hoverDebug.box.min.set(-size.x/2-.04,-.04,-size.z/2-.04);data.hoverDebug.box.max.set(size.x/2+.04,size.y+.04,size.z/2+.04);
    data.navigationDebug.geometry.dispose();data.navigationDebug.geometry=new THREE.PlaneGeometry(size.x+NAV_CLEARANCE*2,size.z+NAV_CLEARANCE*2);
    data.healthWidget.position.y=size.y+.2;obstacleRevision++;
  }
  if(data.maxHp!==hp){
    const ratio=data.hp/Math.max(1,data.maxHp);data.maxHp=hp;data.hp=Math.min(data.maxHp,Math.max(0,ratio*data.maxHp));
    const bar=data.healthWidget.userData;bar.current=data.hp;bar.lagHealth=data.hp;data.healthWidget.visible=bar.alwaysVisible||data.hp<data.maxHp;
  }
}
function updateActorCombatAnimations(dt){
  for(const actor of [...followers,...enemyUnits]){
    const visual=actor.children.find(child=>child.userData.characterVisual);
    if(!visual)continue;
    actor.userData.hitPulse=Math.max(0,actor.userData.hitPulse-dt*3.8);
    actor.userData.attackAnim=Math.max(0,(actor.userData.attackAnim??0)-dt*3.8);
    actor.userData.damageAnim=Math.max(0,(actor.userData.damageAnim??0)-dt*3.2);
    const pose=combatVisualPose({attack:actor.userData.attackAnim,damage:actor.userData.damageAnim,reducedMotion});
    const basePosition=visual.userData.basePosition??new THREE.Vector3(),baseScale=visual.userData.baseScale??new THREE.Vector3(1,1,1);
    visual.position.copy(basePosition);visual.position.z+=pose.forward;visual.position.y+=pose.lift;
    const moving=actor.userData.faction==="player"?actor.userData.orderPending&&!actor.userData.lockedTarget:actor.userData.hordeTravel;
    const swayTarget=moving&&!reducedMotion?(actor.userData.faction==="player"?soldierSettings.chSway:soldierSettings.enSway):0;
    actor.userData.travelSway=(actor.userData.travelSway??0)+(swayTarget-(actor.userData.travelSway??0))*(1-Math.exp(-4*dt));
    const phase=totalTime*(1.4+(actor.id%5)*.13)+actor.id*2.17;
    visual.position.x+=(Math.sin(phase)+.35*Math.sin(phase*.57+actor.id))*.375*actor.userData.travelSway;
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

const floorGeometry=new THREE.PlaneGeometry(TILE_SIZE+ENVIRONMENT.tileOverscan,TILE_SIZE+ENVIRONMENT.tileOverscan),floorTiles=new Map(),floorPool=[];
floorGeometry.rotateX(-Math.PI/2);
function updateFloorTiles(){
  const floorCenter=mode==="editor"&&editorCamera?editorCamera.focus:playerCenter();
  const bounds=mapBounds(floorCenter,mapSize);
  const needed=bufferedFloorKeys(bounds);
  addVisibleFloor(needed,camera);
  // The buffer already covers the neighbors of every point inside the window.
  const retainGround=unit=>{
    if(!unit.userData.alive||insideMap(unit.position,bounds))return;
    for(const key of floorTileKeys(unit.position,TILE_SIZE,1))needed.add(key);
  };
  for(const soldier of followers)retainGround(soldier);
  for(const soldier of enemyUnits)retainGround(soldier);
  for(const box of placedModels)if(box.userData.interactable||box.userData.healthPickup)retainGround(box);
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
  return mainBodyCenter(livingCompanyMembers(companyId),STARTING_POSITION.clone());
}
function tacticalSelectionCenter(){
  const members=livingSelectionMembers();
  return members.length?companyCenter(selectedCompanyId):playerCenter();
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
function settleCompanyAnchors(){
  for(const company of ensureCompanyLayout()){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    anchor.position.copy(companyCenter(company.groupIndex));anchor.position.y=GROUND_Y;anchor.moving=false;anchor.lootTarget=null;
    for(const soldier of company.soldiers){soldier.userData.roamTarget=null;soldier.userData.orderPending=false}
  }
}
function tacticalActors(){
  return [...followers,...enemyUnits].map(actor=>({
    id:actor.id,x:actor.position.x,z:actor.position.z,alive:actor.visible&&actor.userData.alive
  }));
}
function isTacticalCellBlocked(cell,actors=tacticalActors(),excludedIds=livingSelectionMembers().map(actor=>actor.id)){
  return tacticalCellBlocked({cell,actors,excludedIds,cellSize:COMMAND_CELL,offset:COMMAND_GRID_OFFSET});
}
function tacticalCellInRange(cell){
  const center=snapTacticalCell(tacticalSelectionCenter(),COMMAND_CELL,COMMAND_GRID_OFFSET);
  return Math.abs(cell.x-center.x)<=COMMAND_CELL*(COMMAND_GRID_RADIUS+.01)&&Math.abs(cell.z-center.z)<=COMMAND_CELL*(COMMAND_GRID_RADIUS+.01);
}
function clearCommandGrid(){
  for(const child of [...commandGrid.children])child.material?.dispose?.();
  commandGrid.clear();
}
function refreshCommandGrid(){
  clearCommandGrid();
  if(selectedCompanyId===null){commandGrid.visible=false;return}
  const center=snapTacticalCell(tacticalSelectionCenter(),COMMAND_CELL,COMMAND_GRID_OFFSET);
  const actors=tacticalActors(),excludedIds=livingSelectionMembers().map(actor=>actor.id);
  for(let x=-COMMAND_GRID_RADIUS;x<=COMMAND_GRID_RADIUS;x++)for(let z=-COMMAND_GRID_RADIUS;z<=COMMAND_GRID_RADIUS;z++){
    const cell={x:center.x+x*COMMAND_CELL,z:center.z+z*COMMAND_CELL};
    const blocked=isTacticalCellBlocked(cell,actors,excludedIds);
    const hovered=commandHoverCell&&Math.abs(commandHoverCell.x-cell.x)<.01&&Math.abs(commandHoverCell.z-cell.z)<.01;
    const color=blocked?0xd45d65:hovered?0x62d493:0xe8eee4;
    const opacity=blocked?.3:hovered?.52:.13;
    const mesh=new THREE.Mesh(commandCellGeometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
    mesh.position.set(cell.x,GROUND_Y+.024,cell.z);mesh.renderOrder=39;mesh.userData={commandCell:cell,blocked};commandGrid.add(mesh);
  }
  commandGrid.visible=true;
}
function clearTacticalSelection(){
  setHoveredLoot(null);
  selectedCompanyId=null;commandHoverCell=null;commandGrid.visible=false;clearCommandGrid();
  updateDivideControl();
}
function selectCompany(companyId){
  selectedCompanyId=companyId;commandHoverCell=null;refreshCommandGrid();updateDivideControl();synthTone(410,.12,"sine",.018);
}
function issueCompanyOrder(point,pickup=false){
  if(selectedCompanyId===null)return false;
  const lootOrder=!!companyAnchors.get(selectedCompanyId)?.lootTarget?.userData.alive;
  const cell=lootOrder||pickup?{x:point.x,z:point.z}:snapTacticalCell(point,COMMAND_CELL,COMMAND_GRID_OFFSET);
  const action=lootOrder||pickup?"move":tacticalCellAction({inRange:tacticalCellInRange(cell),occupied:isTacticalCellBlocked(cell)});
  if(action==="reject"){commandHoverCell=cell;refreshCommandGrid();return true}
  if(action==="cancel"){
    clearTacticalSelection();synthTone(220,.1,"sine",.014);return true;
  }
  const companyId=selectedCompanyId,anchor=ensureCompanyAnchor(companyId);
  anchor.lootTarget=null;
  const startCenter=companyCenter(companyId);
  const collector=pickup?nearestInjured(livingCompanyMembers(companyId),point):null;
  const direction=new THREE.Vector3(cell.x,GROUND_Y,cell.z).sub(startCenter).setY(0);
  if(direction.lengthSq()>.001)anchor.forward.copy(direction.normalize());
  anchor.position.set(cell.x,GROUND_Y,cell.z);anchor.moving=true;
  for(const member of livingCompanyMembers(companyId)){
    const foe=member.userData.lockedTarget;
    if(foe?.userData.lockedTarget===member)resetDuel(foe);
    resetDuel(member);
    member.userData.roamTarget=null;
    const offset=member.position.clone().sub(startCenter).setY(0);
    const maxOffset=Math.max(.3,Math.min(CH_ROAM_RADIUS-.2,1.4));
    if(offset.length()>maxOffset)offset.setLength(maxOffset);
    member.userData.orderOffset=member===collector?offset.set(0,0,0):offset;
    member.userData.orderPending=true;
  }
  clearTacticalSelection();playSound("move");return true;
}

function issueLootOrder(target){
  if(selectedCompanyId===null||!target?.userData.alive)return;
  const anchor=ensureCompanyAnchor(selectedCompanyId);
  anchor.lootTarget=target;anchor.position.copy(target.position);anchor.moving=true;
  for(const soldier of livingCompanyMembers(selectedCompanyId)){
    soldier.userData.roamTarget=null;soldier.userData.orderOffset=null;
    soldier.userData.orderPending=true;soldier.userData.lootAttackCooldown=0;
  }
  clearTacticalSelection();playSound("move");
}
function makeBanner(color) {
  const g=new THREE.Group(), pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.85,6),mat(0xf3ead1));
  pole.position.y=1.2; g.add(pole);
  const shape=new THREE.Shape(); shape.moveTo(0,0); shape.lineTo(.88,.08); shape.lineTo(.68,.34); shape.lineTo(.9,.62); shape.lineTo(0,.55);
  const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat(color)); flag.position.set(.03,1.55,0); flag.rotation.y=-.18; flag.userData.flag=true; flags.push(flag); g.add(flag); return g;
}
function makeUnit(faction="player",hordeColor=COLORS.amber) {
  const g=new THREE.Group(), key=faction==="player"?"playerServant":"enemyServant";
  setCharacterVisual(g,key,()=>{const body=roundedBox(.42,1.22,.38,mats.warrior,.1);body.position.y=.03;return body});
  const player=faction==="player",maxHp=player?soldierSettings.chHealth:soldierSettings.enHealth,attack=player?soldierSettings.chDamage:soldierSettings.enDamage;
  g.userData={faction,hp:maxHp,maxHp,attack,alive:true,companyId:0,collisionHalf:actorCollisionProfile("soldier"),velocity:new THREE.Vector3(),hitPulse:0,attackAnim:0,damageAnim:0};
  if(!player){g.userData.hordeColor=hordeColor;tintCharacter(g,hordeColor)}
  const half=g.userData.collisionHalf;
  const outline=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-half.x,0,-half.z),new THREE.Vector3(half.x,1.22,half.z)),0xffbd4a);
  outline.material.depthTest=false;outline.visible=false;outline.renderOrder=49;outline.raycast=()=>{};g.add(outline);g.userData.collisionDebug=outline;
  prepareDamageVisual(g);makeActorHealthWidget(g,false);return g;
}
resetPlayerArmyAfterDefeat();

function pointOnCircle(center,angle,radius){
  return new THREE.Vector3(center.x+Math.cos(angle)*radius,GROUND_Y,center.z+Math.sin(angle)*radius);
}
function makeHordeAnchor(position,roamRadius,range,color,enemy=false){
  const makeRing=(radius,opacity)=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(Math.max(0,1-ringThickness/radius),1,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;
    ring.scale.setScalar(radius);
    ring.position.set(position.x,GROUND_Y+.025,position.z);
    battle.add(ring);
    return ring;
  };
  const anchor={position,roamRing:makeRing(roamRadius,.38),rangeRing:makeRing(range,.64)};
  if(enemy){anchor.evadeRing=makeRing(range*.75,.72);anchor.evadeRing.material.color.setHex(0xffffff)}
  return anchor;
}
function removeHordeRings(anchor){
  for(const ring of [anchor.roamRing,anchor.rangeRing,anchor.evadeRing].filter(Boolean)){battle.remove(ring);ring.geometry.dispose();ring.material.dispose()}
}
function updateHordeRings(anchor,center,visible=true){
  anchor.ringsActive=visible;
  anchor.roamRing.visible=visible&&showRings&&(anchor.evadeRing?ringVisibility.showEnRoamRing:ringVisibility.showChRoamRing);anchor.rangeRing.visible=visible&&showRings&&(anchor.evadeRing?ringVisibility.showDetectionRing:ringVisibility.showAttackRing);
  anchor.roamRing.position.set(anchor.position.x,GROUND_Y+.025,anchor.position.z);
  anchor.rangeRing.position.set(center.x,GROUND_Y+.025,center.z);
  if(anchor.evadeRing){anchor.evadeRing.visible=visible&&showRings&&ringVisibility.showEvadeRing;anchor.evadeRing.position.set(center.x,GROUND_Y+.027,center.z)}
}
function hordeCenter(soldiers,fallback){
  if(!soldiers.length)return fallback;
  return soldiers.reduce((sum,unit)=>sum.add(unit.position),new THREE.Vector3()).multiplyScalar(1/soldiers.length);
}
// Distant CH released by an EN box join the formation once they reach it.
function mainBodyCenter(alive,fallback){
  const main=alive.filter(unit=>!unit.userData.rejoining);
  return hordeCenter(main.length?main:alive,fallback);
}
function playerCenter(){
  return mainBodyCenter(followers.filter(unit=>unit.userData.alive),ensureCompanyAnchor(0).position);
}

function waveSpawnIsVisible(point){
  camera.updateMatrixWorld(true);
  spawnProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  spawnFrustum.setFromProjectionMatrix(spawnProjection);
  spawnSphere.center.set(point.x,.8,point.z);
  spawnSphere.radius=3.3;
  const visible=spawnFrustum.intersectsSphere(spawnSphere);
  spawnSphere.radius=1.5;
  return visible;
}
function offscreenWaveSpawn(baseAngle,avoid=[]){
  const center=playerCenter(),bounds=mapBounds(center,mapSize,Math.max(ITEM_MARGIN,EN_ROAM_RADIUS));
  const minimumDistance=Math.max(28,EN_DETECTION_RADIUS+CH_ROAM_RADIUS+EN_ROAM_RADIUS+4,CH_ATTACK_RADIUS+CH_ROAM_RADIUS+EN_ROAM_RADIUS+4);
  const minGap=Math.max(spawnSeparation,EN_DETECTION_RADIUS+2*EN_ROAM_RADIUS+4);
  return chooseHordeSpawn({center,bounds,baseAngle,avoid,minimumDistance,minGap,isVisible:waveSpawnIsVisible});
}
function spawnPendingHordes(){
  pendingHordes=Math.max(0,hordeCount-enemyHordes.length);
  if(!pendingHordes||activeEncounter.done||totalTime<hordeRetryAt)return;
  const positions=enemyHordes.map(horde=>hordeCenter(horde.soldiers.filter(soldier=>soldier.userData.alive),horde.position));
  while(pendingHordes>0){
    const spawn=offscreenWaveSpawn(rand()*Math.PI*2,positions);
    if(!spawn){hordeRetryAt=totalTime+.5;break}
    positions.push(spawn);
    const center=new THREE.Vector3(spawn.x,GROUND_Y,spawn.z);
    const faction=++waveNumber%2?FACTION.CORAL:FACTION.AMBER;
    const usedColors=new Set(enemyHordes.map(horde=>horde.color));
    const hordeColor=HORDE_COLORS.find(color=>!usedColors.has(color))??HORDE_COLORS[waveNumber%HORDE_COLORS.length];
    const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,hordeColor,true);horde.color=hordeColor;
    horde.debugId=waveNumber;horde.soldiers=[];horde.roamTimer=enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
    const forward=new THREE.Vector3(0,0,-1);
    const soldierCount=soldierSettings.enSoldierMin+Math.floor(rand()*(soldierSettings.enSoldierMax-soldierSettings.enSoldierMin+1));
    for(let i=0;i<soldierCount;i++){
      const soldier=makeUnit(faction,hordeColor);
      soldier.userData.horde=horde;
      soldier.position.copy(formationSlot(i,soldierCount,center,forward));
      horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
    }
    pendingHordes--;
  }
}
function spawnWave(){
  clearEnemyHordes();
  activeEncounter={regionId:selectedRegion,done:false};
  pendingHordes=hordeCount;hordeRetryAt=0;
  spawnPendingHordes();
}
gameplayCameraFocus.copy(playerCenter());
camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
camera.updateMatrixWorld(true);
spawnWave();updateFloorTiles();

function formationSlot(i,count,leaderPos,forward,spread=0){
  const heading=Math.atan2(forward.x,forward.z), ring=Math.floor(i/8), slot=i%8;
  const ringCount=Math.min(8,count-ring*8), radius=1.65+ring*1.15+spread*.42;
  const angle=heading+slot/ringCount*Math.PI*2+(ring%2)*Math.PI/ringCount;
  return leaderPos.clone().add(new THREE.Vector3(Math.sin(angle)*radius,0,Math.cos(angle)*radius));
}
function resetDuel(unit){
  unit.userData.lockedTarget=null;unit.userData.faceoffAxis=null;unit.userData.faceoffHold=null;
  unit.userData.duelTurnId=null;unit.userData.detour=null;unit.userData.missedLunges=0;
  unit.userData.duelPhase=DUEL_PHASE.APPROACH;unit.userData.duelTimer=0;unit.userData.pathPreviousDistance=Infinity;unit.userData.pathStallTimer=0;unit.userData.pathFailures=0;unit.scale.set(1,1,1);
}
function releaseStaleDuel(unit){
  const foe=unit.userData.lockedTarget;
  resetDuel(unit);
  if(foe?.userData.lockedTarget===unit){
    resetDuel(foe);
    unit.userData.avoidOpponent=foe;unit.userData.avoidUntil=totalTime+1;
    foe.userData.avoidOpponent=unit;foe.userData.avoidUntil=totalTime+1;
  }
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
function engagementPathCost(ally,enemy,actors){
  const start=ally.position,end=enemy.position;
  const dx=end.x-start.x,dz=end.z-start.z,lengthSquared=dx*dx+dz*dz;
  const distance=Math.sqrt(lengthSquared);
  if(distance<.001)return 0;
  let blockers=0;
  for(const actor of actors){
    if(actor===ally||actor===enemy)continue;
    const x=actor.position.x-start.x,z=actor.position.z-start.z;
    const along=(x*dx+z*dz)/lengthSquared;
    if(along<=.05||along>=.95)continue;
    const lateral=Math.hypot(x-along*dx,z-along*dz);
    const width=Math.max(actor.userData.collisionHalf?.x??.2,actor.userData.collisionHalf?.z??.2)+.4;
    if(lateral<width)blockers++;
  }
  return distance+blockers*2.4;
}
function opposingSoldiers(a,b){
  if(a.userData.faction==="player"||b.userData.faction==="player")return a.userData.faction!==b.userData.faction;
  return !!a.userData.horde&&!!b.userData.horde&&a.userData.horde!==b.userData.horde;
}
function assignEngagements(allies,enemies,attackCenters){
  const availableAllies=new Set(allies),availableEnemies=new Set(enemies);
  for(const soldier of [...allies,...enemies]){
    const foe=soldier.userData.lockedTarget;
    if(foe&&(!foe.userData.alive||foe.userData.lockedTarget!==soldier))resetDuel(soldier);
  }
  for(const soldier of allies)if(soldier.userData.lockedTarget)availableAllies.delete(soldier);
  for(const soldier of enemies){
    if(soldier.userData.lockedTarget||soldier.userData.charge)availableEnemies.delete(soldier);
  }
  const actors=[...allies,...enemies];
  while(availableAllies.size&&availableEnemies.size){
    let bestAlly,bestEnemy,bestCost=Infinity;
    for(const ally of availableAllies){
      if(ally.userData.orderPending&&!companyAnchors.get(ally.userData.companyId)?.lootTarget?.userData.alive)continue;
      const center=ally.userData.rejoining?ally.position:attackCenters.get(ally.userData.companyId);
      if(!center)continue;
      for(const enemy of availableEnemies){
        if(!ally.userData.alive||!enemy.userData.alive)continue;
        if(enemy.userData.horde?.evadedCompany===ally.userData.companyId)continue;
        if(enemy.position.distanceToSquared(center)>CH_ATTACK_RADIUS**2)continue;
        if((ally.userData.avoidOpponent===enemy&&totalTime<ally.userData.avoidUntil)||
           (enemy.userData.avoidOpponent===ally&&totalTime<enemy.userData.avoidUntil))continue;
        const cost=engagementPathCost(ally,enemy,actors);
        if(cost<bestCost){bestAlly=ally;bestEnemy=enemy;bestCost=cost}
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
function assignEnemyEngagements(enemies){
  const free=enemies.filter(soldier=>!soldier.userData.lockedTarget&&!soldier.userData.charge);
  const candidates=[];
  for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++){
    const a=free[i],b=free[j],distance=a.position.distanceToSquared(b.position);
    if(opposingSoldiers(a,b)&&(a.userData.horde.targetHorde===b.userData.horde||b.userData.horde.targetHorde===a.userData.horde)&&distance<=CH_ATTACK_RADIUS**2&&!(a.userData.avoidOpponent===b&&totalTime<a.userData.avoidUntil)&&!(b.userData.avoidOpponent===a&&totalTime<b.userData.avoidUntil))candidates.push({a,b,distance});
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  for(const {a,b} of candidates){
    if(a.userData.lockedTarget||b.userData.lockedTarget)continue;
    const center=a.position.clone().lerp(b.position,.5);
    lockDuel(a,b,center);lockDuel(b,a,center);
    const first=((a.id+b.id)&1)===0?a:b;
    a.userData.duelTurnId=first.id;b.userData.duelTurnId=first.id;
  }
}
function turnSoldier(unit,angle,dt){
  const current=unit.rotation.y,smoothed=smoothAngle(current,angle,7,dt);
  const difference=Math.atan2(Math.sin(smoothed-current),Math.cos(smoothed-current));
  unit.rotation.y=current+THREE.MathUtils.clamp(difference,-4*dt,4*dt);
}
function placedObstacleBounds(){
  return placedModels.filter(model=>model.userData.obstacle).map(model=>{
    const o=model.userData.obstacle;return {minX:model.position.x-o.halfX,maxX:model.position.x+o.halfX,minZ:model.position.z-o.halfZ,maxZ:model.position.z+o.halfZ};
  });
}
function routeAroundPlacedModels(unit,goal){
  const boxes=placedObstacleBounds();if(!boxes.length){unit.userData.obstacleRoute=null;return goal}
  let cache=unit.userData.obstacleRoute;
  const changed=!cache||cache.revision!==obstacleRevision||totalTime>=cache.until||Math.hypot(goal.x-cache.goal.x,goal.z-cache.goal.z)>.8;
  if(changed){
    const clearance=Math.max(unit.userData.collisionHalf.x,unit.userData.collisionHalf.z)+.1;
    cache={revision:obstacleRevision,until:totalTime+.5,goal:{x:goal.x,z:goal.z},path:findObstaclePath(unit.position,goal,boxes,clearance)};
    unit.userData.obstacleRoute=cache;
  }
  while(cache.path.length>1&&Math.hypot(unit.position.x-cache.path[0].x,unit.position.z-cache.path[0].z)<.16)cache.path.shift();
  const next=cache.path[0];return next?new THREE.Vector3(next.x,goal.y,next.z):unit.position.clone();
}
function steerTowards(unit,desired,maxSpeed,acceleration,dt){
  const delta=desired.clone().sub(unit.position);delta.y=0;
  const distance=delta.length(), speed=arrivalSpeed(distance,maxSpeed),desiredVelocity=speed>0?delta.multiplyScalar(speed/distance):new THREE.Vector3();
  const velocity=unit.userData.velocity??=new THREE.Vector3(), change=desiredVelocity.sub(velocity), maxChange=acceleration*dt;
  if(change.length()>maxChange)change.setLength(maxChange);
  velocity.add(change);unit.position.addScaledVector(velocity,dt);
  if(!unit.userData.lockedTarget?.userData.alive&&velocity.lengthSq()>.03)turnSoldier(unit,Math.atan2(velocity.x,velocity.z),dt);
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
function resolvePlacedModelCollisions(){
  for(const model of placedModels){
    const o=model.userData.obstacle;if(!o)continue;
    for(const unit of [...followers,...enemyUnits]){
      if(!unit.visible||!unit.userData.alive)continue;
      const correction=resolveBoxOverlap(unit.position,unit.userData.collisionHalf,model.position,{x:o.halfX,z:o.halfZ});
      if(!correction)continue;
      const dx=correction.ax*2,dz=correction.az*2;
      unit.position.x+=dx;unit.position.z+=dz;
      if(dx&&unit.userData.velocity.x*dx<0)unit.userData.velocity.x=0;
      if(dz&&unit.userData.velocity.z*dz<0)unit.userData.velocity.z=0;
    }
  }
}
function dealDamage(attacker,victim){
  if(!attacker.userData.alive||!victim.userData.alive||!opposingSoldiers(attacker,victim))return false;
  return damageSoldier(attacker,victim,attacker.userData.attack);
}
function damageSoldier(attacker,victim,amount){
  const previousHealth=victim.userData.hp;
  victim.userData.hp-=amount;
  showActorHealth(victim,previousHealth);
  const knockback=hitKnockback(attacker.position,victim.position,2.25);
  victim.userData.velocity.add(new THREE.Vector3(knockback.x,0,knockback.z));
  burst(victim.position,attacker.userData.faction??"amber"); if(rand()<.22)synthTone(125+rand()*70,.08,"triangle",.018);
  attacker.userData.attackAnim=1;victim.userData.damageAnim=1;victim.userData.hitPulse=1;
  if(victim.userData.hp<=0){
    victim.userData.alive=false;victim.userData.velocity?.set(0,0,0);
    if(victim.userData.charge&&victim.userData.horde){victim.userData.charge=null;victim.userData.horde.chargeCooldown=enChargeDelay}
    playSound("death");
    shatterSoldier(victim);
    victim.visible=false;
    if(attacker.userData.faction==="player")chKills++;
    if(victim.userData.faction==="player"||attacker.userData.faction==="player")updateStats();
  }
  return true;
}
function updateDuel(unit,foe,dt){
  const data=unit.userData;
  data.duelPhase??=DUEL_PHASE.APPROACH;data.duelTimer??=0;data.attackSequence??=0;
  const direction=unit.position.clone().sub(foe.position).setY(0);
  if(direction.lengthSq()<.001)direction.copy(data.faceoffAxis??new THREE.Vector3(1,0,0));else direction.normalize();
  const hold=foe.position.clone().addScaledVector(direction,1.05);
  const distance=unit.position.distanceTo(hold);
  const strikeRange=1.15;
  const strikeDistance=unit.position.distanceTo(foe.position);
  const mutual=foe.userData.lockedTarget===unit;
  if(mutual&&data.duelTurnId==null){
    const firstAttacker=Math.min(unit.id,foe.id);
    data.duelTurnId=firstAttacker;foe.userData.duelTurnId=firstAttacker;
  }
  const mayAttack=!mutual||data.duelTurnId===unit.id;
  const previousPhase=data.duelPhase;
  const next=mayAttack
    ?advanceDuelState({phase:data.duelPhase,timer:data.duelTimer,distance,strikeDistance,strikeRange,dt})
    :{phase:DUEL_PHASE.APPROACH,timer:0,strike:false};
  if(mayAttack&&previousPhase===DUEL_PHASE.LUNGE&&next.phase===DUEL_PHASE.APPROACH&&!next.strike)data.missedLunges=(data.missedLunges??0)+1;
  if(next.strike)data.missedLunges=0;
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
    const valid=canApplyAttackDamage({attackerAlive:data.alive,victimAlive:foe.userData.alive,opposingFactions:opposingSoldiers(unit,foe),cooldown:0,distance,range:strikeRange});
    const strikeLanded=valid&&landed&&dealDamage(unit,foe);
    if(mutual&&strikeLanded&&foe.userData.alive){
      const turnId=nextDuelTurn({attackerId:unit.id,defenderId:foe.id,strikeLanded:true});
      data.duelTurnId=turnId;foe.userData.duelTurnId=turnId;
      foe.userData.duelPhase=DUEL_PHASE.APPROACH;foe.userData.duelTimer=0;
    }
  }
  const facing=foe.position.clone().sub(unit.position);if(facing.lengthSq()>.001)turnSoldier(unit,Math.atan2(facing.x,facing.z),dt);
  return {desired,speed,acceleration,relock:(data.missedLunges??0)>=3};
}
function routeLockedDesired(unit,desired,foe){
  const current=unit.userData.detour;
  if(current&&totalTime<current.until&&unit.position.distanceToSquared(current.point)>.09&&desired.distanceToSquared(current.goal)<2.25){
    return current.point.clone();
  }
  const obstacles=[...followers,...enemyUnits]
    .filter(actor=>actor!==unit&&actor!==foe&&actor.visible&&actor.userData.alive!==false)
    .map(actor=>({x:actor.position.x,z:actor.position.z,radius:Math.max(actor.userData.collisionHalf?.x??.2,actor.userData.collisionHalf?.z??.2)}));
  const detour=chooseLocalDetour({
    start:unit.position,goal:desired,obstacles,clearance:.48,lookAhead:1.65,preferLeft:(unit.id&1)===0
  });
  if(!detour){unit.userData.detour=null;return desired}
  const point=new THREE.Vector3(detour.x,desired.y,detour.z);
  unit.userData.detour={point,goal:desired.clone(),until:totalTime+.4};
  return point.clone();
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
    : [soldier.userData.hordeColor,soldier.userData.hordeColor,0x343333];
  spawnFragments(soldier.position,palette,count);
  shake=reducedMotion?0:.09;synthTone(105,.16,"triangle",.025);
}
function spawnFragments(position,palette,count,scale=1,random=rand){
  for(let i=0;i<count;i++){
    if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;
    const size=(.045+random()*.065)*scale,p=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),mat(palette[i%palette.length],.9));
    p.position.copy(position);p.position.y+=.45+random()*.5;
    const angle=random()*Math.PI*2,speed=(.55+random()*1.45)*scale;
    const life=3.2+random();
    p.userData={kind:"shatter",life,maxLife:life,halfSize:size*.5,bounces:0,settled:false,vel:new THREE.Vector3(Math.cos(angle)*speed,1.35+random()*1.85,Math.sin(angle)*speed),spin:new THREE.Vector3((random()-.5)*10,(random()-.5)*10,(random()-.5)*10)};
    p.castShadow=true;particles.push(p);battle.add(p);
  }
}
function spawnBombEffects(position){
  // Keep cosmetic randomness independent of combat and loot rolls.
  const {bombEffectSize:size,bombSmokeCount,bombSmokeDuration,bombDebrisCount}=blueprints;
  const count=reducedMotion?Math.min(2,bombSmokeCount):bombSmokeCount;
  for(let i=0;i<count&&particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES);i++){
    const angle=i*2.4,speed=(reducedMotion?.12:.4+Math.random()*.9)*size;
    const smoke=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({
      color:0x565356,transparent:true,opacity:.5,depthWrite:false
    }));
    smoke.position.copy(position);smoke.position.y+=.45+(i%5)*.09*size;
    smoke.rotation.set(angle,angle*.7,0);
    smoke.scale.setScalar(.34*size);
    const life=bombSmokeDuration*(.8+Math.random()*.2);
    smoke.userData={kind:"smoke",size,life,maxLife:life,vel:new THREE.Vector3(
      Math.cos(angle)*speed,(reducedMotion?.35:.8+Math.random()*.85)*size,Math.sin(angle)*speed
    ).divideScalar(bombSmokeDuration)};
    particles.push(smoke);battle.add(smoke);
  }
  if(!reducedMotion)spawnFragments(position,[0x19212c,0x486385,0xa5482b],bombDebrisCount,1.65*size,Math.random);
}
function updateParticles(dt){
  for(let index=particles.length-1;index>=0;index--){
    const p=particles[index];
    if(!p.visible)continue;
    p.userData.life-=dt;
    if(p.userData.life<=0){
      if(p.userData.kind==="shatter"||p.userData.kind==="smoke"){
        battle.remove(p);p.geometry.dispose();p.material.dispose();particles.splice(index,1);
      }else p.visible=false;
      continue;
    }
    if(p.userData.kind==="smoke"){
      const remaining=p.userData.life/p.userData.maxLife;
      p.position.addScaledVector(p.userData.vel,dt);
      p.scale.setScalar(p.userData.size*(.34+.62*(1-remaining*remaining)));
      p.material.opacity=.5*remaining*remaining;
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
  companyCount=1;emptyArmyByChoice=false;
  for(const anchor of companyAnchors.values())removeHordeRings(anchor);
  companyAnchors.clear();
  for(const soldier of followers)clearSoldierFeedback(soldier);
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
    unit.userData.faction="player";unit.userData.companyId=0;unit.userData.rejoining=false;
    unit.userData.hp=soldierSettings.chHealth;unit.userData.maxHp=soldierSettings.chHealth;unit.userData.attack=soldierSettings.chDamage;
    unit.userData.alive=true;unit.userData.roamTarget=null;unit.userData.orderPending=false;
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
function resolveBattle(){
  if(!activeEncounter)return;
  for(let index=enemyHordes.length-1;index>=0;index--){
    const horde=enemyHordes[index];
    if(horde.soldiers.some(soldier=>soldier.userData.alive))continue;
    removeHordeRings(horde);
    for(const soldier of horde.soldiers)battle.remove(soldier);
    enemyUnits=enemyUnits.filter(soldier=>!horde.soldiers.includes(soldier));
    enemyHordes.splice(index,1);
    pendingHordes++;
  }
  if(activeEncounter.done||emptyArmyByChoice||followers.some(unit=>unit.userData.alive))return;
  const defeatedEncounter=activeEncounter;
  defeatedEncounter.done=true;clearTacticalSelection();
  setTimeout(()=>{
    if(activeEncounter!==defeatedEncounter)return;
    if(emptyArmyByChoice||followers.some(unit=>unit.userData.alive)){
      defeatedEncounter.done=false;
      return;
    }
    resetPlayerArmyAfterDefeat(playerCenter());
    defeatedEncounter.done=false;
  },1800);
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
    if(motion.relock||duelPathNeedsRelock(soldier,destination,dt)){
      releaseStaleDuel(soldier);
      destination=soldier.position.clone();
    }else destination=routeLockedDesired(soldier,destination,foe);
  }
  const spacing=soldierSpacingProfile(!!foe,allies.length);
  const separation=separationVector(soldier.position,allies.filter(other=>other!==soldier),spacing.distance);
  const travelling=soldier.userData.faction==="player"&&soldier.userData.orderPending&&!foe?.userData.alive;
  if(travelling){
    const smoothed=soldier.userData.travelSeparation??={x:0,z:0};
    const ease=1-Math.exp(-6*dt);
    smoothed.x+=(separation.x-smoothed.x)*ease;smoothed.z+=(separation.z-smoothed.z)*ease;
    destination.x+=smoothed.x*spacing.strength;destination.z+=smoothed.z*spacing.strength;
  }else{
    soldier.userData.travelSeparation=null;
    destination.x+=separation.x*spacing.strength;destination.z+=separation.z*spacing.strength;
  }
  const player=soldier.userData.faction==="player";
  const speedMultiplier=roaming
    ? (player?soldierSettings.chRoamSpeed:soldierSettings.enRoamSpeed)
    : (player?soldierSettings.chSeekSpeed:soldierSettings.enSeekSpeed);
  destination=routeAroundPlacedModels(soldier,destination);
  steerTowards(soldier,destination,speed*speedMultiplier,acceleration*speedMultiplier,dt);
  soldier.position.y=GROUND_Y;
}
function attackLootBox(target,anchor,soldiers,allies,dt){
  const o=target.userData.obstacle;
  const bounds={minX:target.position.x-o.halfX,maxX:target.position.x+o.halfX,minZ:target.position.z-o.halfZ,maxZ:target.position.z+o.halfZ};
  const signature=soldiers.map(s=>s.id).join(",")+":"+[bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ].join(",");
  if(anchor.lootSlotTarget!==target||anchor.lootSlotSignature!==signature){
    const slots=lootAttackSlots(bounds,soldiers.length),assignment=assignLootSlots(soldiers.map(s=>s.position),slots);
    anchor.lootSlotTarget=target;anchor.lootSlotSignature=signature;anchor.lootSlots=new Map(soldiers.map((soldier,i)=>[soldier,slots[assignment[i]]]));
  }
  for(const soldier of soldiers){
    if(!target.userData.alive)break;
    if(soldier.userData.lockedTarget?.userData.alive){moveSoldier(soldier,allies,soldier.position.clone(),0,dt);continue}
    const approach=boxApproach(soldier.position,bounds),slot=anchor.lootSlots.get(soldier);
    const distanceToSlot=Math.hypot(soldier.position.x-slot.x,soldier.position.z-slot.z);
    const approaching=distanceToSlot>.4||approach.distance>.85;
    if(soldier.userData.faction==="player")soldier.userData.orderPending=approaching;
    else soldier.userData.hordeTravel=approaching;
    if(approaching){
      moveSoldier(soldier,allies,new THREE.Vector3(slot.x,GROUND_Y,slot.z),2.65,dt);
      continue;
    }
    moveSoldier(soldier,allies,soldier.position.clone(),0,dt);
    const facing=target.position.clone().sub(soldier.position);if(facing.lengthSq()>.001)turnSoldier(soldier,Math.atan2(facing.x,facing.z),dt);
    soldier.userData.lootAttackCooldown=Math.max(0,(soldier.userData.lootAttackCooldown??0)-dt);
    if(soldier.userData.lootAttackCooldown===0){
      const previous=target.userData.hp;
      target.userData.hp=applyBoxDamage(previous,soldier.userData.attack);
      soldier.userData.attackAnim=1;soldier.userData.lootAttackCooldown=1.2;showActorHealth(target,previous);
      spawnBoxHitDebris(target,soldier);
      target.userData.bounceTime=0;
      if(target.userData.hp<=0)destroyLootBox(target,soldier);else if(!target.userData.automaticLoot)savePlacedModels();
    }
  }
}
function spawnBoxHitDebris(target,attacker){
  const o=target.userData.obstacle,center=target.position;
  const dx=attacker.position.x-center.x,dz=attacker.position.z-center.z;
  const xSide=Math.abs(dx)/o.halfX>=Math.abs(dz)/o.halfZ;
  const normal=new THREE.Vector3(xSide?(dx>=0?1:-1):0,0,xSide?0:(dz>=0?1:-1));
  const hit=new THREE.Vector3(xSide?center.x+normal.x*o.halfX:THREE.MathUtils.clamp(attacker.position.x,center.x-o.halfX,center.x+o.halfX),GROUND_Y+o.height*.55,xSide?THREE.MathUtils.clamp(attacker.position.z,center.z-o.halfZ,center.z+o.halfZ):center.z+normal.z*o.halfZ);
  for(let i=0;i<5;i++){
    if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;
    const size=.06+rand()*.07,p=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),mat(i%2?0xd5a14a:0x9a6328,.9));
    p.position.copy(hit);p.position.y+=(rand()-.5)*.18;
    const life=2.2+rand(),side=(rand()-.5)*1.2;
    p.userData={kind:"shatter",life,maxLife:life,halfSize:size*.5,bounces:0,settled:false,vel:new THREE.Vector3(normal.x*(.6+rand())-normal.z*side,1+rand()*1.3,normal.z*(.6+rand())+normal.x*side),spin:new THREE.Vector3(rand()*8,rand()*8,rand()*8)};
    particles.push(p);battle.add(p);
  }
}
function spawnLootEnemies(position,count,opposingColor){
  if(!count)return;
  const center=position.clone();center.y=GROUND_Y;
  const id=++waveNumber,faction=id%2?FACTION.CORAL:FACTION.AMBER;
  const used=new Set(enemyHordes.map(horde=>horde.color));
  const palette=HORDE_COLORS.filter(color=>color!==opposingColor);
  const color=palette.find(value=>!used.has(value))??palette[id%palette.length];
  const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,color,true);
  horde.color=color;horde.debugId=id;horde.soldiers=[];horde.roamTimer=enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
  addHordeSoldiers(horde,center,count,faction);
}
function addHordeSoldiers(horde,center,count,faction){
  for(let i=0;i<count;i++){
    const soldier=makeUnit(faction,horde.color),angle=i/count*Math.PI*2;
    soldier.userData.horde=horde;
    const offset=new THREE.Vector3(Math.cos(angle)*.6,0,Math.sin(angle)*.6);
    soldier.position.copy(center).add(offset);
    if(horde.roamDestination)soldier.userData.travelOffset=offset;
    horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
  }
}
function spawnLootAllies(position,count,companyId,rejoining=false){
  for(let i=0;i<count;i++){
    const soldier=makeUnit(),angle=i/count*Math.PI*2+rand()*.25;
    soldier.userData.companyId=companyId;
    soldier.userData.rejoining=rejoining;
    soldier.position.copy(position).add(new THREE.Vector3(Math.cos(angle)*.8,0,Math.sin(angle)*.8));
    soldier.position.y=GROUND_Y;followers.push(soldier);battle.add(soldier);markRecruit(soldier,totalTime);
  }
  emptyArmyByChoice=false;updateStats();updateDivideControl();
}
function destroyLootBox(target,opener){
  target.userData.alive=false;setHoveredLoot(null);shatterSoldier(target);playSound("death");
  removePickup(target);
  savePlacedModels();

  if(target.userData.placedModelKey===TALL_KEY){
    createPlacedModel(HEALTH_KEY,target.position).then(drop=>{
      // Bonus drops are independent of the ambient canister population.
      drop.userData.automaticLoot=true;
      drop.userData.fromTallBox=true;
      drop.userData.collectAt=totalTime+.4;
      queueLootIndicator(drop);
    }).catch(error=>console.warn("Could not drop health canister",error));
  }
  const horde=opener.userData.horde;
  const reward=rollLootOutcome(rand(),!!horde);
  if(reward.faction==="horde")addHordeSoldiers(horde,target.position,reward.count,opener.userData.faction);
  else if(reward.faction==="enemy")spawnLootEnemies(target.position,reward.count,horde?.color);
  else if(reward.faction==="player"){
    if(!horde)spawnLootAllies(target.position,reward.count,opener.userData.companyId);
    else{
      // CH released at a distant EN box fight there before returning to the closest company.
      let nearest=null,distance=Infinity;
      for(const ally of followers){
        if(!ally.userData.alive)continue;
        const d=ally.position.distanceToSquared(target.position);
        if(d<distance){distance=d;nearest=ally}
      }
      if(nearest)spawnLootAllies(target.position,reward.count,nearest.userData.companyId,true);
      else spawnLootEnemies(target.position,reward.count,horde.color);
    }
  }
}
function updateBlueprintAnimations(dt){
  for(const model of placedModels)animateBlueprint(model.userData,blueprints,dt);
}
function updateEnemyCharges(dt,allies,enemies){
  const boxes=placedObstacleBounds();
  for(const horde of enemyHordes){
    horde.chargeCooldown=Math.max(0,(horde.chargeCooldown??0)-dt);
    let charger=horde.soldiers.find(unit=>unit.userData.alive&&unit.userData.charge);
    if(!charger&&horde.chargeCooldown===0){
      let target=null,best=enChargeDistance**2;
      for(const unit of horde.soldiers){
        if(!unit.userData.alive||unit.userData.lockedTarget)continue;
        for(const ally of allies){const d=unit.position.distanceToSquared(ally.position);if(ally.userData.alive&&ally.userData.companyId!==horde.evadedCompany&&d>=Math.min(2.5,enChargeDistance*.5)**2&&d<=best){best=d;target=ally;charger=unit}}
      }
      if(charger&&target){
        const data=charger.userData,direction=target.position.clone().sub(charger.position).setY(0).normalize();
        data.charge={phase:"windup",timer:.22,direction,distance:enChargeDistance,travelled:0,elapsed:0,duration:Math.max(.12,enChargeDistance/enChargeSpeed)};
        data.hordeTravel=false;data.velocity.set(0,0,0);
      }
    }
    if(!charger)continue;
    const unit=charger,data=unit.userData,charge=data.charge;
    if(charge.phase==="windup"){
      data.velocity.set(0,0,0);turnSoldier(unit,Math.atan2(charge.direction.x,charge.direction.z),dt);
      if((charge.timer-=dt)<=0){charge.phase="dash";data.attackAnim=1}
    }else if(charge.phase==="dash"){
      charge.elapsed=Math.min(charge.duration,charge.elapsed+dt);
      const t=charge.elapsed/charge.duration,eased=1-Math.pow(1-t,3);
      const distance=Math.max(0,charge.distance*eased-charge.travelled),start=unit.position.clone(),end=start.clone().addScaledVector(charge.direction,distance);
      const impact=chargeImpact(start,end,allies.filter(a=>a.userData.alive).map(actor=>({x:actor.position.x,z:actor.position.z,actor})),boxes,.5);
      unit.position.lerpVectors(start,end,impact.fraction);charge.travelled+=distance*impact.fraction;
      if(impact.actor)dealDamage(unit,impact.actor);
      if(impact.blocked||impact.actor||t>=1){charge.phase="recover";charge.timer=.45;data.velocity.set(0,0,0)}
    }else{
      data.velocity.set(0,0,0);
      if((charge.timer-=dt)<=0){data.charge=null;horde.chargeCooldown=enChargeDelay}
    }
  }
}
function updateBattle(dt){
  updateBlueprintAnimations(dt);
  if(lootModelsReady){
    for(const state of spawnStates)updateItemSpawns(state);
  }
  spawnPendingHordes();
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
    if(!company.soldiers.length)continue;
    const body=company.soldiers.filter(s=>!s.userData.rejoining);
    if(!body.length){
      anchor.position.copy(hordeCenter(company.soldiers,anchor.position));
      for(const s of company.soldiers)s.userData.rejoining=false;
    }
    const focus=anchor.moving?hordeCenter(body,anchor.position):anchor.position;
    for(const s of company.soldiers)if(s.userData.rejoining&&s.position.distanceToSquared(focus)<=CH_ROAM_RADIUS**2)s.userData.rejoining=false;
    attackCenters.set(company.groupIndex,focus);
  }
  const signals=placedModels.filter(m=>m.userData.alive&&(m.userData.healthPickup||m.userData.interactable))
    .map(source=>({source,position:source.position}));
  if(!activeEncounter.done){
    const centers=new Map(),battles=new Set();
    for(const horde of enemyHordes){
      const living=horde.soldiers.filter(s=>s.userData.alive);
      if(!living.length)continue;
      const position=hordeCenter(living,horde.position);
      centers.set(horde,position);
      if(orangeBattle(living)){
        battles.add(horde);
        signals.push({source:horde,position});
      }
    }
    for(const [horde,center] of centers){
      const injured=needsHealth(horde.soldiers);
      let closest=null,best=EN_DETECTION_RADIUS**2;
      for(const [other,position] of centers){
        if(other===horde)continue;
        const d=center.distanceToSquared(position);
        // Pass a battle between other hordes, but defend against close attackers.
        if(injured&&battles.has(other)&&d>CH_ATTACK_RADIUS**2&&
          !other.soldiers.some(s=>s.userData.lockedTarget?.userData.horde===horde))continue;
        if(d<=best){closest=other;best=d}
      }
      horde.targetHorde=closest;
    }
    updateEnemyCharges(dt,livingAllies,livingEnemies);
    assignEngagements(livingAllies,livingEnemies,attackCenters);
    assignEnemyEngagements(livingEnemies);
  }
  for(const company of companies){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    const soldiers=company.soldiers;
    if(anchor.lootTarget?.userData.alive){
      attackLootBox(anchor.lootTarget,anchor,soldiers,livingAllies,dt);
    }else if(anchor.moving){
      for(const soldier of soldiers){
        let destination=anchor.position.clone().add(soldier.userData.orderOffset??new THREE.Vector3());
        if(soldier.userData.orderPending){
          const boxes=placedObstacleBounds(),clearance=Math.max(soldier.userData.collisionHalf.x,soldier.userData.collisionHalf.z)+.1;
          if(boxes.some(box=>pointInsideObstacle(destination,expandedObstacle(box,clearance)))){
            const route=findObstaclePath(soldier.position,destination,boxes,clearance),endpoint=route.at(-1);
            if(endpoint)destination=new THREE.Vector3(endpoint.x,GROUND_Y,endpoint.z);
          }
        }
        if(soldier.userData.orderPending&&soldier.position.distanceToSquared(destination)<=.65**2){
          soldier.userData.orderPending=false;soldier.userData.orderOffset=null;
        }
        if(soldier.userData.orderPending)moveSoldier(soldier,livingAllies,destination,2.65,dt);
        else moveIdle(soldier,livingAllies,anchor.position,CH_ROAM_RADIUS);
      }
      if(soldiers.every(soldier=>!soldier.userData.orderPending))anchor.moving=false;
    }else soldiers.forEach(soldier=>moveIdle(soldier,livingAllies,anchor.position,CH_ROAM_RADIUS));
    updateHordeRings(anchor,anchor.moving?mainBodyCenter(soldiers,anchor.position):anchor.position,soldiers.length>0);
  }
  const roamCenter=playerCenter(),roamBounds=mapBounds(roamCenter,mapSize,EN_ROAM_RADIUS);
  const searchBounds=mapBounds(roamCenter,mapSize);
  const searchSignals=signals.filter(signal=>insideMap(signal.position,searchBounds));
  for(const horde of [...enemyHordes]){
    const soldiers=horde.soldiers.filter(soldier=>soldier.userData.alive);
    if(!soldiers.length)continue;
    const center=hordeCenter(soldiers,horde.position);
    const nearEdge=!insideMap(horde.position,roamBounds);
    horde.debugNearEdge=nearEdge;
    const beginTravel=destination=>{
      horde.roamDestination=destination;horde.roamTimer=0;
      for(const soldier of soldiers){
        const offset=soldier.position.clone().sub(horde.position).setY(0);
        const maxOffset=Math.max(.2,EN_ROAM_RADIUS-.4);
        if(offset.length()>maxOffset)offset.setLength(maxOffset);
        soldier.userData.travelOffset=offset;soldier.userData.roamTarget=null;
      }
    };
    const detectionCenter=horde.targetCompany==null?horde.position:center;
    if(horde.evadedCompany!=null){
      const evaders=companies[horde.evadedCompany]?.soldiers??[];
      if(!evaders.some(ally=>ally.userData.alive&&ally.position.distanceToSquared(detectionCenter)<=EN_DETECTION_RADIUS**2))horde.evadedCompany=null;
    }
    let detected=null,distance=EN_DETECTION_RADIUS**2;
    if(!activeEncounter.done&&horde.targetCompany==null)for(const ally of livingAllies){
      const distanceSquared=ally.position.distanceToSquared(detectionCenter);
      if(ally.userData.alive&&ally.userData.companyId!==horde.evadedCompany&&distanceSquared<=distance){detected=ally;distance=distanceSquared}
    }
    if(detected){horde.targetCompany=detected.userData.companyId;horde.enteredEvadeRing=false}
    let prey=companies[horde.targetCompany]?.soldiers.filter(soldier=>soldier.userData.alive);
    // Chase the local group rather than a midpoint between distant recruits and CH.
    if(prey?.some(s=>s.userData.rejoining)){
      const nearest=prey.reduce((a,b)=>a.position.distanceToSquared(center)<b.position.distanceToSquared(center)?a:b);
      prey=nearest.userData.rejoining
        ?prey.filter(s=>s.position.distanceToSquared(nearest.position)<=EN_DETECTION_RADIUS**2)
        :prey.filter(s=>!s.userData.rejoining);
    }
    let target=prey?.length?hordeCenter(prey,center):null;
    const inside=prey?.some(ally=>ally.position.distanceToSquared(center)<=(EN_DETECTION_RADIUS*.75)**2)??false;
    if(inside)horde.enteredEvadeRing=true;
    if(horde.enteredEvadeRing&&!inside&&prey?.length){
      horde.evadedCompany=horde.targetCompany;horde.targetCompany=null;horde.enteredEvadeRing=false;target=null;prey=null;
      for(const soldier of soldiers){
        const foe=soldier.userData.lockedTarget;
        if(foe?.userData.faction==="player"&&foe.userData.companyId===horde.evadedCompany){if(foe.userData.lockedTarget===soldier)resetDuel(foe);resetDuel(soldier)}
        if(soldier.userData.charge){soldier.userData.charge=null;soldier.userData.velocity.set(0,0,0);horde.chargeCooldown=enChargeDelay}
      }
      horde.position.copy(center);
    }
    if(activeEncounter.done||!target||center.distanceToSquared(target)>(EN_DETECTION_RADIUS+EN_ROAM_RADIUS)**2){
      horde.targetCompany=null;horde.enteredEvadeRing=false;target=null;prey=null;
    }
    if(!target&&horde.targetHorde){
      const rivals=horde.targetHorde.soldiers.filter(s=>s.userData.alive);
      if(rivals.length){target=hordeCenter(rivals,horde.targetHorde.position);}
    }
    const interrupted=!!target||soldiers.some(s=>s.userData.lockedTarget?.userData.alive||s.userData.charge);
    const objective=chooseObjective(horde,searchSignals,EN_DETECTION_RADIUS,interrupted||nearEdge||activeEncounter.done);
    if(horde.objective?.source!==objective?.source){
      horde.lootSlotTarget=null;horde.lootSlots=null;
      for(const soldier of soldiers)soldier.userData.roamTarget=null;
    }
    horde.objective=objective;
    if(objective){
      // Keep the original destination and countdown suspended during the detour.
      clampToMap(horde.position.copy(center),roamBounds);
      if(objective.kind==="loot"){
        attackLootBox(objective.source,horde,soldiers,livingEnemies,dt);
      }else{
        const collector=objective.kind==="health"?nearestInjured(soldiers,objective.position):null;
        for(const soldier of soldiers){
          const goal=objective.position.clone();
          if(soldier!==collector){
            const offset=soldier.position.clone().sub(center).setY(0);
            goal.add(offset.clampLength(0,Math.min(1.5,EN_ROAM_RADIUS)));
          }
          soldier.userData.hordeTravel=true;
          moveSoldier(soldier,livingEnemies,goal,1.8,dt,objective.kind==="investigate");
        }
      }
      updateHordeRings(horde,horde.position);
      continue;
    }
    if(horde.roamDestination){
      // Keep an existing inward journey when CH crosses a tile boundary.
      clampToMap(horde.roamDestination,roamBounds);
    }else if(nearEdge){
      // Aim inside the edge so small changes in the CH center do not keep restarting travel.
      beginTravel(clampToMap(horde.position.clone(),mapBounds(roamCenter,mapSize,EN_ROAM_RADIUS+2)));
    }else if(!interrupted){
      horde.roamTimer-=dt;
      if(horde.roamTimer<=0){
        const angle=rand()*Math.PI*2,distance=enRoamDistanceMin+rand()*(enRoamDistance-enRoamDistanceMin);
        const destination=new THREE.Vector3(horde.position.x+Math.sin(angle)*distance,GROUND_Y,horde.position.z+Math.cos(angle)*distance);
        beginTravel(clampToMap(destination,roamBounds));
      }
    }
    const travelling=!!horde.roamDestination&&!interrupted;
    if(travelling){
      const delta=horde.roamDestination.clone().sub(horde.position),distance=delta.length();
      const speed=1.8*soldierSettings.enRoamSpeed;
      if(distance<=speed*dt)horde.position.copy(horde.roamDestination);
      else horde.position.addScaledVector(delta,speed*dt/distance);
      if(horde.position.distanceToSquared(horde.roamDestination)<.0001&&soldiers.every(s=>s.position.distanceToSquared(horde.position)<=(EN_ROAM_RADIUS+.2)**2)){
        horde.roamDestination=null;horde.roamTimer=enRoamInterval;
        for(const soldier of soldiers){soldier.userData.travelOffset=null;soldier.userData.roamTarget=null}
      }
    }
    const opponents=target?(prey?.length?prey:(horde.targetHorde?.soldiers.filter(s=>s.userData.alive)??[])):[];
    for(const soldier of soldiers){
      if(!soldier.userData.alive)continue;
      const data=soldier.userData;
      if(data.charge)continue;
      data.movingAttackCooldown=Math.max(0,(data.movingAttackCooldown??0)-dt);
      soldier.userData.hordeTravel=!!(travelling&&horde.roamDestination&&!target&&!soldier.userData.lockedTarget);
      if(target&&!soldier.userData.lockedTarget){
        soldier.userData.roamTarget=null;
        const availableOpponent=opponents.some(ally=>!ally.userData.lockedTarget?.userData.alive);
        let destination=target.clone().addScaledVector(soldier.position.clone().sub(center),.55);
        if(!availableOpponent){
          const away=soldier.position.clone().sub(target).setY(0);
          if(away.lengthSq()<.001)away.set(soldier.id%2?1:-1,0,0);
          away.normalize();
          const waitRadius=Math.max(2.1,Math.sqrt(opponents.length)*.95);
          destination=target.clone().addScaledVector(away,waitRadius);
        }
        moveSoldier(soldier,livingEnemies,destination,1.8,dt);
      }else if(soldier.userData.hordeTravel){
        const offset=soldier.userData.travelOffset??new THREE.Vector3();
        moveSoldier(soldier,livingEnemies,horde.roamDestination.clone().add(offset),1.8,dt,true);
      }else moveIdle(soldier,livingEnemies,horde.position,EN_ROAM_RADIUS);

      if(!soldier.userData.lockedTarget&&soldier.userData.movingAttackCooldown===0){
        let victim=null,nearest=1.15**2;
        for(const ally of livingAllies){
          if(!ally.userData.alive||!ally.userData.orderPending||ally.userData.companyId===horde.evadedCompany)continue;
          const distance=soldier.position.distanceToSquared(ally.position);
          if(distance<=nearest){victim=ally;nearest=distance}
        }
        if(victim&&dealDamage(soldier,victim))soldier.userData.movingAttackCooldown=1.2;
      }
    }
    updateHordeRings(horde,detectionCenter,soldiers.length>0);
  }
  resolveCharacterCollisions();
  for(const [soldier,{center,roamRadius}] of idleSoldiers){
    const point=limitPointToRadius(soldier.position,center,roamRadius);
    soldier.position.x=point.x;soldier.position.z=point.z;
  }
  resolvePlacedModelCollisions();
  updateBombs(livingAllies,livingEnemies);
  updateHealthPickups(livingAllies,livingEnemies);
  updateActorCombatAnimations(dt);updateActorHealthWidgets(dt);
  for(const actor of enemyUnits)updateSoldierFeedback(actor,false,totalTime);
  resolveBattle();updateParticles(dt);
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
function openMap(){clearTacticalSelection();mode="map";battle.visible=false;overview.visible=true;buildOverview();$("map-panel").classList.remove("hidden");synthTone(330,.5,"sine",.025);}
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
  synthTone(520,.2,"triangle",.025);updateDivideControl();updateStats();return true;
}
function updateDivideControl(){
  const button=$("divide-company");if(!button)return;
  const company=selectedCompanyId===null?null:ensureCompanyLayout().find(item=>item.groupIndex===selectedCompanyId);
  button.classList.toggle("hidden",!company||!canDivideCompany(company.soldiers.length));
}
function setCompanySoldierCount(companyId,count){
  const company=ensureCompanyLayout()[companyId];
  if(!company)return;
  const anchor=ensureCompanyAnchor(companyId);
  const existing=company.soldiers;
  if(count<existing.length){
    const removed=existing.slice(count);
    for(const soldier of removed){
      const opponent=soldier.userData.lockedTarget;
      if(opponent?.userData.lockedTarget===soldier)resetDuel(opponent);
      clearSoldierFeedback(soldier);resetDuel(soldier);battle.remove(soldier);
    }
    const removedSet=new Set(removed);
    followers=followers.filter(soldier=>!removedSet.has(soldier));
  }else{
    for(let index=existing.length;index<count;index++){
      const soldier=makeUnit();
      soldier.userData.companyId=companyId;
      soldier.position.copy(pointOnCircle(anchor.position,index/count*Math.PI*2,Math.min(1.65,CH_ROAM_RADIUS*.65)));
      battle.add(soldier);followers.push(soldier);
    }
  }
  emptyArmyByChoice=!followers.some(soldier=>soldier.userData.alive);
  updateStats();
}
function renderCompanies(){
  const list=$("companies-list");list.replaceChildren();
  for(const company of ensureCompanyLayout()){
    const row=document.createElement("div");row.className="company-row";
    const number=document.createElement("span");number.className="company-number";number.textContent=company.groupIndex+1;
    const copy=document.createElement("div");copy.className="company-copy";
    const title=document.createElement("strong");title.textContent=`${STR.company} ${company.groupIndex+1}`;
    const detail=document.createElement("small");detail.textContent=`${company.soldiers.length} ${STR.soldiers}`;
    copy.append(title,detail);
    row.append(number,copy);
    const sliderRow=document.createElement("div");sliderRow.className="company-slider";
    const label=document.createElement("label");label.textContent="Soldiers";
    const slider=document.createElement("input");slider.type="range";slider.min="0";slider.max=String(Math.max(10,company.soldiers.length));slider.step="1";slider.value=String(company.soldiers.length);
    slider.id=`company-count-${company.groupIndex}`;label.htmlFor=slider.id;
    slider.setAttribute("aria-label",`Company ${company.groupIndex+1} soldier count`);
    const value=document.createElement("output");value.htmlFor=slider.id;value.textContent=slider.value;
    slider.oninput=()=>{
      const count=Number(slider.value);
      setCompanySoldierCount(company.groupIndex,count);
      value.textContent=slider.value;detail.textContent=`${count} ${STR.soldiers}`;
      const split=row.querySelector(".split-button");
      if(split)split.hidden=!canDivideCompany(count);
    };
    sliderRow.append(label,value,slider);row.append(sliderRow);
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
  if(hasActiveDuels())return;
  if(!region.revealed||region.owner===FACTION.PLAYER)return;
  selectedRegion=region.id;closeMap();settleCompanyAnchors();spawnWave();
}

function setHoveredLoot(target){
  if(hoveredLoot===target)return;
  if(hoveredLoot?.userData.hoverDebug)hoveredLoot.userData.hoverDebug.visible=false;
  hoveredLoot=target;
  if(hoveredLoot?.userData.hoverDebug)hoveredLoot.userData.hoverDebug.visible=true;
  canvas.style.cursor=target?"pointer":"";
}
function pickInteractiveLoot(){
  const hit=raycaster.intersectObjects(placedModels.filter(model=>(model.userData.interactable||model.userData.healthPickup)&&model.userData.alive),true)[0];
  if(!hit)return null;
  let model=hit.object;while(model.parent&&model.parent!==battle)model=model.parent;
  return (model.userData.interactable||model.userData.healthPickup)&&model.userData.alive?model:null;
}
function pickCompanyArea(point,rect,pointerType){
  let nearest=null,best=Infinity,destination=null,destinationDistance=Infinity;
  const tapRadius=pointerType==="touch"?24:14;
  const projected=new THREE.Vector3();
  let nearSoldier=null,closestTap=tapRadius**2;
  for(const {groupIndex,soldiers} of ensureCompanyLayout()){
    if(!soldiers.length)continue;
    const anchor=ensureCompanyAnchor(groupIndex);
    const center=anchor.moving?mainBodyCenter(soldiers,anchor.position):anchor.position;
    const distance=Math.hypot(point.x-center.x,point.z-center.z);
    if(distance<=CH_ROAM_RADIUS&&distance<best){nearest=groupIndex;best=distance}
    if(!anchor.moving)continue;
    // Keep the destination ring selectable, behind the actual troops.
    const toGoal=Math.hypot(point.x-anchor.position.x,point.z-anchor.position.z);
    if(toGoal<=CH_ROAM_RADIUS&&toGoal<destinationDistance){destination=groupIndex;destinationDistance=toGoal}
    for(const soldier of soldiers){
      if(!soldier.visible)continue;
      const visual=soldier.children.find(child=>child.userData.characterVisual);
      (visual??soldier).getWorldPosition(projected);
      projected.y+=.6*soldierSettings.chSize;
      projected.project(camera);
      if(projected.z< -1||projected.z>1)continue;
      const dx=(projected.x-pointer.x)*rect.width/2,dy=(projected.y-pointer.y)*rect.height/2;
      const tap=dx*dx+dy*dy;
      if(tap<closestTap){nearSoldier=groupIndex;closestTap=tap}
    }
  }
  return nearSoldier??nearest??destination;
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
  const loot=pickInteractiveLoot();
  if(selectedCompanyId!==null&&loot?.userData.healthPickup){issueCompanyOrder(loot.position,true);return}
  if(loot){
    if(selectedCompanyId!==null){issueLootOrder(loot);return}
    const company=ensureCompanyLayout().find(group=>group.soldiers.length&&companyAnchors.get(group.groupIndex)?.lootTarget===loot);
    if(company){selectCompany(company.groupIndex);return}
  }
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();
  if(!raycaster.ray.intersectPlane(plane,p))return;
  if(selectedCompanyId===null){
    const companyId=pickCompanyArea(p,rect,e.pointerType);
    if(companyId!==null)selectCompany(companyId);
    return;
  }
  {
    if(issueCompanyOrder(p)){
      const marker=$("tap-marker");marker.style.left=`${e.clientX}px`;marker.style.top=`${e.clientY}px`;marker.classList.remove("pulse");void marker.offsetWidth;marker.classList.add("pulse");
    }
  }
}
function hoverTacticalGrid(e){
  if(!tacticalInputEnabled(mode)||selectedCompanyId===null)return;
  const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  const target=pickInteractiveLoot();setHoveredLoot(target);
  if(target){if(commandHoverCell){commandHoverCell=null;refreshCommandGrid()}return}
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(plane,p)){
    const cell=snapTacticalCell(p,COMMAND_CELL,COMMAND_GRID_OFFSET);
    if(!commandHoverCell||cell.x!==commandHoverCell.x||cell.z!==commandHoverCell.z){commandHoverCell=cell;refreshCommandGrid()}
  }
}
function releaseLootOrders(target){
  for(const company of ensureCompanyLayout()){
    const anchor=companyAnchors.get(company.groupIndex);if(!anchor||anchor.lootTarget!==target)continue;
    anchor.lootSlotTarget=null;anchor.lootSlots=null;anchor.lootTarget=null;anchor.moving=false;anchor.position.copy(mainBodyCenter(company.soldiers,anchor.position));
    for(const soldier of company.soldiers){soldier.userData.orderPending=false;soldier.userData.roamTarget=null}
  }
}
function removePickup(model){
  if(model.userData.interactable)releaseLootOrders(model);
  for(const horde of enemyHordes)if(horde.objective?.source===model){
    horde.objective=null;horde.lootSlots=null;horde.lootSlotTarget=null;
  }
  if(selectedPlacement===model)selectPlacement(null);
  model.userData.alive=false;
  if(hoveredLoot===model)setHoveredLoot(null);
  battle.remove(model);
  const index=placedModels.indexOf(model);
  if(index>=0)placedModels.splice(index,1);
  if(model.userData.obstacle)obstacleRevision++;
  // Each placed GLB is loaded independently.
  model.traverse(child=>{
    if(child.geometry!==soldierBarGeometry)child.geometry?.dispose();
    const materials=Array.isArray(child.material)?child.material:[child.material];
    for(const material of materials)material?.dispose();
  });
}
function updateBombs(allies,enemies){
  let soldiers,changed=false;
  for(let i=placedModels.length-1;i>=0;i--){
    const bomb=placedModels[i];
    if(bomb.userData.placedModelKey!==BOMB_KEY)continue;
    soldiers??=allies.concat(enemies);
    if(!triggerBomb(bomb,soldiers,blueprints,damageSoldier))continue;
    burst(bomb.position,"amber");
    spawnBombEffects(bomb.position);
    synthTone(65,.24,"triangle",.06);
    removePickup(bomb);
    changed=true;
  }
  if(changed)savePlacedModels();
}
function updateHealthPickups(allies,enemies){
  let candidates,save=false;
  for(let i=placedModels.length-1;i>=0;i--){
    const model=placedModels[i];
    if(!model.userData.healthPickup||totalTime<(model.userData.collectAt??0))continue;
    candidates??=allies.concat(enemies);
    const recipient=collectHealth(model,candidates,blueprints,(soldier,previousHp)=>markHealed(soldier,totalTime,previousHp,blueprints));
    if(!recipient)continue;
    if(!model.userData.automaticLoot)save=true;
    removePickup(model);
  }
  if(save)savePlacedModels();
}
function hasSpawnClearance(point,health,spacing,ignore){
  return !placedModels.some(model=>{
    if(model===ignore)return false;
    const sameKind=health?model.userData.healthPickup:model.userData.interactable;
    return model.position.distanceToSquared(point)<(sameKind?spacing:8)**2;
  });
}
function findItemSpawnPoint(health,spacing){
  const center=playerCenter(),{minX,maxX,minZ,maxZ}=mapBounds(center,mapSize,ITEM_MARGIN);
  const actors=[...followers,...enemyUnits];
  for(let i=0;i<240;i++){
    const point=new THREE.Vector3(minX+rand()*(maxX-minX),GROUND_Y,minZ+rand()*(maxZ-minZ));
    if(point.distanceToSquared(center)<25**2||waveSpawnIsVisible(point))continue;
    if(!hasSpawnClearance(point,health,spacing))continue;
    if(actors.some(unit=>unit.userData.alive&&unit.position.distanceToSquared(point)<(health?Math.max(4,blueprints.pickupRadius+1):4)**2))continue;
    return point;
  }
  return null;
}
function updateItemSpawns(state){
  if(state.busy)return;
  const {key,setting}=state,health=key===HEALTH_KEY,count=blueprints[setting];
  let existing=0;
  for(const model of placedModels)if(spawnCategory(model.userData)===key)existing++;
  if(existing>count){
    // Keep hand-placed items and avoid despawning visible boxes or active targets.
    for(let i=placedModels.length-1;i>=0&&existing>count;i--){
      const model=placedModels[i],data=model.userData;
      if(!data.automaticLoot||spawnCategory(data)!==key)continue;
      if(enemyHordes.some(horde=>horde.objective?.source===model))continue;
      if(!health&&(waveSpawnIsVisible(model.position)||[...companyAnchors.values()].some(anchor=>anchor.lootTarget===model)))continue;
      removePickup(model);existing--;
    }
  }
  const min=health?blueprints.healthDelayMin:lootDelayMin,max=health?blueprints.healthDelayMax:lootDelayMax;
  if(!scheduleSpawns(state,Math.max(0,count-existing),totalTime,min,max,rand)||totalTime<state.retryAt)return;
  const spacing=lootSpawnSpacing(mapSize*TILE_SIZE,health?count:blueprints.squareCount+blueprints.tallCount);
  const point=findItemSpawnPoint(health,spacing);
  if(!point){state.retryAt=totalTime+1;return}
  state.busy=true;
  createPlacedModel(key,point).then(model=>{
    // The camera or another pickup may have moved during loading.
    const center=playerCenter();
    if(!insideMap(point,mapBounds(center,mapSize,ITEM_MARGIN))||waveSpawnIsVisible(point)||point.distanceToSquared(center)<25**2||
       !hasSpawnClearance(point,health,spacing,model)){
      removePickup(model);state.retryAt=totalTime+1;return;
    }
    state.queue.shift();
    model.userData.automaticLoot=true;
    queueLootIndicator(model);
  }).catch(error=>{console.warn("Could not spawn",key,error);state.retryAt=totalTime+5})
    .finally(()=>{state.busy=false});
}
async function createPlacedModel(modelKey,point){
  let result;
  const builtin=builtinModels.get(modelKey);
  if(builtin)result=await gltfLoader.loadAsync(builtin.url);
  else if(modelKey.startsWith("imported:")){
    const model=importedModels.get(modelKey.slice(9));
    if(!model)throw new Error("The imported model is no longer in the library.");
    result=await gltfLoader.parseAsync(await model.file.arrayBuffer(),"");
  }else throw new Error("Model not found.");
  const content=result.scene,group=new THREE.Group();
  content.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(content),center=bounds.getCenter(new THREE.Vector3());
  if(bounds.isEmpty())throw new Error("This model has no visible geometry.");
  content.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
  content.traverse(child=>{if(child.isMesh){child.castShadow=true;child.receiveShadow=true}});
  const visual=new THREE.Group(),bounceGroup=new THREE.Group();
  visual.add(content);bounceGroup.add(visual);group.add(bounceGroup);
  group.position.set(point.x,GROUND_Y,point.z);
  Object.assign(group.userData,{placedModelKey:modelKey,visual,bounceGroup,visualSize:bounds.getSize(new THREE.Vector3())});
  if(modelKey===BOMB_KEY){
    const ring=new THREE.Mesh(new THREE.RingGeometry(.986,1,64),new THREE.MeshBasicMaterial({
      color:0xff643a,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false
    }));
    ring.rotation.x=-Math.PI/2;ring.position.y=.04;ring.raycast=()=>{};
    ring.visible=false;
    const blast=ring.clone();
    blast.geometry=ring.geometry.clone();blast.material=ring.material.clone();
    blast.material.color.setHex(0xffba49);blast.raycast=()=>{};
    group.add(ring,blast);
    Object.assign(group.userData,{bombRing:ring,blastRing:blast,alive:true});
    applyBlueprintSettings(group);
  }
  if(modelKey===HEALTH_KEY){
    group.userData.healthPickup=true;
    group.userData.alive=true;
    applyBlueprintSettings(group);
  }
  const isBox=builtin?.isBox||(modelKey.startsWith("imported:")&&/box/i.test(importedModels.get(modelKey.slice(9))?.name??""));
  if(isBox){
    const size=bounds.getSize(new THREE.Vector3());
    group.userData.obstacle={halfX:size.x/2,halfZ:size.z/2,height:size.y};
    group.userData.interactable=true;group.userData.alive=true;group.userData.faction="loot";group.userData.hordeColor=0xd5a14a;group.userData.hp=group.userData.maxHp=boxHealth(modelKey);
    makeActorHealthWidget(group,false);group.userData.healthWidget.position.y=size.y+.2;
    if(modelKey===TALL_KEY){
      group.userData.healthWidget.userData.alwaysVisible=true;
      showActorHealth(group,group.userData.hp);
    }
    const hover=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-size.x/2-.04,-.04,-size.z/2-.04),new THREE.Vector3(size.x/2+.04,size.y+.04,size.z/2+.04)),0xfff0a3);
    hover.material.depthTest=false;hover.renderOrder=50;hover.visible=false;hover.raycast=()=>{};group.add(hover);group.userData.hoverDebug=hover;
    const collision=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-size.x/2,0,-size.z/2),new THREE.Vector3(size.x/2,size.y,size.z/2)),0xffbd4a);
    collision.material.depthTest=false;collision.renderOrder=49;collision.visible=false;collision.raycast=()=>{};group.add(collision);group.userData.collisionDebug=collision;
    const navigation=new THREE.Mesh(new THREE.PlaneGeometry(size.x+NAV_CLEARANCE*2,size.z+NAV_CLEARANCE*2),new THREE.MeshBasicMaterial({color:0xee5e66,transparent:true,opacity:.42,depthTest:false,side:THREE.DoubleSide}));
    navigation.rotation.x=-Math.PI/2;navigation.position.y=.04;navigation.renderOrder=48;navigation.visible=false;navigation.raycast=()=>{};group.add(navigation);group.userData.navigationDebug=navigation;
    applyBlueprintSettings(group);
  }
  battle.add(group);placedModels.push(group);return group;
}
function savePlacedModels(){
  try{localStorage.setItem("crownwake.placedModels",JSON.stringify(placedModels.filter(model=>!model.userData.automaticLoot).map(model=>({key:model.userData.placedModelKey,adjustment:model.userData.adjustment,x:model.position.x,z:model.position.z,hp:model.userData.interactable?model.userData.hp:undefined,maxHp:model.userData.interactable?model.userData.maxHp:undefined}))))}
  catch{$("model-import-status").textContent="The model was placed, but its position could not be saved."}
}
async function restorePlacedModels(){
  let records;try{records=JSON.parse(localStorage.getItem("crownwake.placedModels")||"[]")}catch{return}
  if(!Array.isArray(records))return;
  for(const record of records){
    if(typeof record?.key!=="string"||!Number.isFinite(record.x)||!Number.isFinite(record.z))continue;
    if(Number.isFinite(record.hp)&&record.hp<=0)continue;
    try{
      const model=await createPlacedModel(record.key,record);
      if(record.adjustment){model.userData.adjustment=readAdjustment(record.adjustment);applyBlueprintSettings(model)}
      if(mode!=="title"&&(model.userData.interactable||model.userData.healthPickup))queueLootIndicator(model);
      if(model.userData.interactable&&Number.isFinite(record.hp)){
        const previousMax=Number.isFinite(record.maxHp)&&record.maxHp>0?record.maxHp:BOX_MAX_HEALTH;
        model.userData.hp=Math.min(model.userData.maxHp,record.hp/previousMax*model.userData.maxHp);
        const widget=model.userData.healthWidget;widget.userData.current=model.userData.hp;widget.userData.lagHealth=model.userData.hp;widget.visible=widget.userData.alwaysVisible||model.userData.hp<model.userData.maxHp;
      }
    }catch(error){console.warn("Could not restore placed model",error)}
  }
}
canvas.addEventListener("dragover",event=>{if(mode==="editor"){event.preventDefault();event.dataTransfer.dropEffect="copy"}});
canvas.addEventListener("drop",async event=>{
  if(mode!=="editor")return;
  event.preventDefault();const key=event.dataTransfer.getData("text/plain"),point=editorGroundPoint(event);
  if(!point||!(builtinModels.has(key)||key.startsWith("imported:")))return;
  try{const model=await createPlacedModel(key,point);if(model.userData.interactable||model.userData.healthPickup)queueLootIndicator(model);savePlacedModels()}
  catch(error){$("model-import-status").textContent=error.message||"Could not place this model."}
});
const removePlacement=$("remove-placement");
const gizmo=createPlacementGizmo($("placement-gizmo"),canvas,camera,applyBlueprintSettings,savePlacedModels,scaleLocked);
let selectedPlacement=null,importScaleLocked=false;
function scaleLocked(model){
  const type=transformType(model.userData);
  return type?blueprints[type+"Locked"]:importScaleLocked;
}
function syncScaleLocks(){
  for(const type of blueprintTypes){
    $("editor-"+type+"-lock").setAttribute("aria-pressed",String(blueprints[type+"Locked"]));
  }
  if(selectedPlacement)$("placement-lock").setAttribute("aria-pressed",String(scaleLocked(selectedPlacement)));
}
function toggleScaleLock(type){
  if(gizmo.dragging)return;
  if(type)blueprints[type+"Locked"]=!blueprints[type+"Locked"];
  else importScaleLocked=!importScaleLocked;
  syncScaleLocks();
}
for(const type of blueprintTypes){
  $("editor-"+type+"-lock").onclick=()=>toggleScaleLock(type);
}
$("placement-lock").onclick=()=>{
  if(selectedPlacement)toggleScaleLock(transformType(selectedPlacement.userData));
};
$("editor-panel").addEventListener("dragstart",()=>selectPlacement(null));
function passedDragThreshold(event){
  const {startX,startY}=editorDrag;
  return Math.hypot(event.clientX-startX,event.clientY-startY)>=(event.pointerType==="touch"?8:5);
}
function selectPlacement(model){
  selectedPlacement=model?.userData.automaticLoot?null:model;
  if(selectedPlacement){
    // Edit the saved pose, independent of playback.
    const pivot=selectedPlacement.userData.bounceGroup;
    pivot.rotation.y=0;pivot.scale.y=1;pivot.position.y=0;selectedPlacement.userData.bobPhase=0;
  }
  syncScaleLocks();
  gizmo.select(selectedPlacement);
}
removePlacement.onclick=()=>{
  if(mode!=="editor"||!selectedPlacement||editorDrag||gizmo.dragging)return;
  removePickup(selectedPlacement);
  savePlacedModels();
  updateFloorTiles();
};
function editorGroundPoint(event){
  const rect=canvas.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(pointer,camera);
  return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),new THREE.Vector3());
}
canvas.addEventListener("pointerdown",event=>{
  if(mode!=="editor"||event.button!==0||editorDrag||gizmo.begin(event))return;
  const point=editorGroundPoint(event);
  if(!point)return;
  selectPlacement(null);
  const placedHit=raycaster.intersectObjects(placedModels,true)[0];
  if(placedHit){
    let placed=placedHit.object;
    while(placed.parent&&placed.parent!==battle)placed=placed.parent;
    if(placed.userData.placedModelKey){
      editorDrag={pointerId:event.pointerId,point,placed,startX:event.clientX,startY:event.clientY,moved:false};
      canvas.setPointerCapture(event.pointerId);
      return;
    }
  }
  const groups=[...ensureCompanyLayout().map(company=>({anchor:ensureCompanyAnchor(company.groupIndex),soldiers:company.soldiers})),...enemyHordes.map(horde=>({anchor:horde,soldiers:horde.soldiers.filter(s=>s.userData.alive)}))];
  const hit=raycaster.intersectObjects([...followers,...enemyUnits].filter(s=>s.userData.alive&&s.visible),true).map(result=>{
    let object=result.object;
    while(object&&object!==battle&&!groups.some(group=>group.soldiers.includes(object)))object=object.parent;
    return groups.find(group=>group.soldiers.includes(object));
  }).find(Boolean);
  let group=hit??null,best=Infinity;
  if(!group)for(const candidate of groups){
    if(!candidate.soldiers.length)continue;
    const distance=Math.hypot(point.x-candidate.anchor.position.x,point.z-candidate.anchor.position.z);
    const radius=candidate.anchor.soldiers?EN_ROAM_RADIUS:CH_ROAM_RADIUS;
    if(distance<=radius&&distance<best){group=candidate;best=distance}
  }
  if(group){
    for(const soldier of group.soldiers){
      const foe=soldier.userData.lockedTarget;
      if(foe?.userData.lockedTarget===soldier)resetDuel(foe);
      resetDuel(soldier);soldier.userData.roamTarget=null;soldier.userData.orderPending=false;
      soldier.userData.velocity.set(0,0,0);
    }
    group.anchor.objective=null;group.anchor.moving=false;group.anchor.targetCompany=null;group.anchor.targetHorde=null;group.anchor.roamDestination=null;
  }
  editorDrag={pointerId:event.pointerId,point,group};
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add("editor-dragging");
});
canvas.addEventListener("pointermove",event=>{
  if(mode!=="editor")return;
  if(!editorDrag&&gizmo.move(event))return;
  if(!editorDrag||editorDrag.pointerId!==event.pointerId)return;
  const point=editorGroundPoint(event);
  if(!point)return;
  if(editorDrag.placed){
    if(!editorDrag.moved){
      if(!passedDragThreshold(event))return;
      editorDrag.moved=true;
      canvas.classList.add("editor-dragging");
    }
    const offset=point.clone().sub(editorDrag.point);editorDrag.placed.position.add(offset);editorDrag.point.copy(point);
    if(editorDrag.placed.userData.obstacle)obstacleRevision++;
  }else if(editorDrag.group){
    const offset=point.clone().sub(editorDrag.point),{anchor,soldiers}=editorDrag.group;
    anchor.position.add(offset);
    for(const soldier of soldiers)soldier.position.add(offset);
    updateHordeRings(anchor,anchor.position,true);editorDrag.point.copy(point);
  }else{
    const offset=editorDrag.point.clone().sub(point);
    editorCamera.focus.add(offset);camera.position.add(offset);
  }
  camera.updateMatrixWorld(true);updateFloorTiles();
});
function endEditorDrag(event){
  if(gizmo.end(event))return;
  if(!editorDrag||editorDrag.pointerId!==event.pointerId)return;
  if(editorDrag.placed){
    if(editorDrag.moved)savePlacedModels();
    else if(event.type==="pointerup"&&!passedDragThreshold(event))selectPlacement(editorDrag.placed);
  }
  editorDrag=null;canvas.classList.remove("editor-dragging");
  if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener("pointerup",endEditorDrag);
canvas.addEventListener("pointercancel",endEditorDrag);
canvas.addEventListener("wheel",event=>{
  if(mode!=="editor")return;
  event.preventDefault();
  if(gizmo.dragging)return;
  const offset=camera.position.clone().sub(editorCamera.focus);
  const distance=offset.length();
  const nextDistance=THREE.MathUtils.clamp(distance*Math.exp(event.deltaY*.001),10,110);
  camera.position.copy(editorCamera.focus).add(offset.multiplyScalar(nextDistance/distance));
  camera.updateMatrixWorld(true);updateFloorTiles();
},{passive:false});
canvas.addEventListener("pointerdown",pointerWorld);
canvas.addEventListener("pointermove",hoverTacticalGrid);
canvas.addEventListener("pointerleave",()=>setHoveredLoot(null));
function syncPauseStatus(){
  const paused=mode==="paused",label=paused?STR.resumeGame:STR.pause;
  $("pause-status").hidden=!paused;
  $("pause").textContent=label;
  $("pause").setAttribute("aria-label",label);
}
function togglePause(forcePaused){
  const shouldPause=forcePaused??mode==="playing";
  if(shouldPause&&mode==="playing"){
    setHoveredLoot(null);mode="paused";syncPauseStatus();
    sounds.music.pause();
  }else if(!shouldPause&&mode==="paused"){
    mode="playing";syncPauseStatus();
    if(audioOn)sounds.music.play().catch(()=>{});
  }
}
addEventListener("keydown",e=>{if(e.code==="Space"&&mode!=="editor"){e.preventDefault();mode==="map"?closeMap():mode==="playing"&&openMap()}if(e.code==="Escape"){if(gizmo.dragging)gizmo.cancel();else if(mode==="editor")closeEditor();else if(mode==="paused")togglePause(false);else if(selectedCompanyId!==null)clearTacticalSelection();else if(mode==="map")closeMap();else if(mode==="companies")closeCompanies()}});
$("return").onclick=closeMap;
function refreshEditor(){
  syncScaleLocks();
  $("editor-show-rings").checked=showRings;
  for(const [id,key] of [["ch-roam","showChRoamRing"],["en-roam","showEnRoamRing"],["attack","showAttackRing"],["detection","showDetectionRing"],["evade","showEvadeRing"]])$("editor-show-"+id+"-ring").checked=ringVisibility[key];
  $("editor-show-navigation").checked=showNavigation;$("editor-show-collision").checked=showCollision;
  $("editor-show-indicator").checked=showIndicator;
  $("editor-show-indicator-block").checked=showIndicatorBlock;
  $("editor-loot-show-indicator").checked=lootIndicatorSettings.lootShowIndicator;
  $("editor-loot-show-indicator-block").checked=lootIndicatorSettings.lootShowIndicatorBlock;
  for(const [id,key] of [["indicator-length","lootIndicatorLength"],["indicator-thickness","lootIndicatorThickness"],["indicator-glow","lootIndicatorGlow"],["blob-length","lootBlobLength"],["indicator-extent","lootIndicatorExtent"],["indicator-timing","lootIndicatorTiming"]]){
    const value=lootIndicatorSettings[key];$("editor-loot-"+id).value=value;$("editor-loot-"+id+"-value").textContent=value;
  }
  for(const type of ["loot","en"]){
    const min=pulseRanges[type+"PulseMin"],max=pulseRanges[type+"PulseMax"],group=$("editor-"+type+"-pulse-range");
    $("editor-"+type+"-pulse-min").value=min;$("editor-"+type+"-pulse-max").value=max;
    $("editor-"+type+"-pulse-value").textContent=min+"–"+max+" s";
    group.style.setProperty("--from",((min-1)/9*100)+"%");group.style.setProperty("--to",((max-1)/9*100)+"%");
  }
  $("editor-en-roam-distance-min").value=enRoamDistanceMin;$("editor-en-roam-distance-max").value=enRoamDistance;
  $("editor-en-roam-distance-value").textContent=enRoamDistanceMin+"–"+enRoamDistance;
  $("editor-en-roam-distance-range").style.setProperty("--from",((enRoamDistanceMin-1)/49*100)+"%");$("editor-en-roam-distance-range").style.setProperty("--to",((enRoamDistance-1)/49*100)+"%");
  $("editor-camera-offset").value=cameraVerticalOffset;$("editor-camera-offset-value").textContent=Math.round(cameraVerticalOffset*100)+"%";
  $("editor-en-charge-distance").value=enChargeDistance;$("editor-en-charge-distance-value").textContent=enChargeDistance;
  $("editor-en-charge-delay").value=enChargeDelay;$("editor-en-charge-delay-value").textContent=enChargeDelay;
  $("editor-en-charge-speed").value=enChargeSpeed;$("editor-en-charge-speed-value").textContent=enChargeSpeed;
  $("editor-loot-health").value=lootBoxHealth;$("editor-loot-health-value").textContent=lootBoxHealth;
  $("editor-loot-delay-min").value=lootDelayMin;$("editor-loot-delay-max").value=lootDelayMax;
  $("editor-loot-delay-value").textContent=lootDelayMin+"–"+lootDelayMax+" s";
  $("editor-loot-delay-range").style.setProperty("--from",(lootDelayMin/60*100)+"%");$("editor-loot-delay-range").style.setProperty("--to",(lootDelayMax/60*100)+"%");
  for(const type of blueprintTypes){
    const enabled=blueprints[type+"Animation"];
    $("editor-"+type+"-animation").checked=enabled;
    $("editor-"+type+"-animation-fields").disabled=!enabled;
  }
  $("editor-bomb-blast-radius").min=blueprints.bombRadius;
  for(const [id,key,suffix] of blueprintFields){
    $("editor-"+id).value=blueprints[key];
    $("editor-"+id+"-value").textContent=Number(blueprints[key].toFixed(2))+suffix;
  }
  const {healthDelayMin,healthDelayMax}=blueprints;
  $("editor-health-delay-min").value=healthDelayMin;$("editor-health-delay-max").value=healthDelayMax;
  $("editor-health-delay-value").textContent=healthDelayMin+"–"+healthDelayMax+" s";
  $("editor-health-delay-range").style.setProperty("--from",healthDelayMin/60*100+"%");
  $("editor-health-delay-range").style.setProperty("--to",healthDelayMax/60*100+"%");
  for(const model of placedModels)applyBlueprintSettings(model);
  updateBlueprintAnimations(0);
  $("editor-map-size").value=mapSize;$("editor-map-size-value").textContent=mapSize+" × "+mapSize;
  for(const [name,value] of [["horde-count",hordeCount],["spawn-separation",spawnSeparation],["en-roam-interval",enRoamInterval],["ch-roam",CH_ROAM_RADIUS],["en-roam",EN_ROAM_RADIUS],["attack",CH_ATTACK_RADIUS],["detection",EN_DETECTION_RADIUS],["thickness",ringThickness],["zoom",cameraZoom],["fog",scene.fog.density],["indicator-length",indicatorLength],["indicator-thickness",indicatorThickness],["indicator-glow",indicatorGlow],["blob-length",blobLength],["indicator-extent",indicatorExtent],["indicator-timing",indicatorTiming],["en-soldier-min",soldierSettings.enSoldierMin],["en-soldier-max",soldierSettings.enSoldierMax],["en-sway",soldierSettings.enSway],["ch-sway",soldierSettings.chSway],["en-roam-speed",soldierSettings.enRoamSpeed],["en-seek-speed",soldierSettings.enSeekSpeed],["en-damage",soldierSettings.enDamage],["en-size",soldierSettings.enSize],["en-health",soldierSettings.enHealth],["ch-health",soldierSettings.chHealth],["ch-roam-speed",soldierSettings.chRoamSpeed],["ch-seek-speed",soldierSettings.chSeekSpeed],["ch-damage",soldierSettings.chDamage],["ch-size",soldierSettings.chSize]]){
    $("editor-"+name).value=value;
    $("editor-"+name+"-value").textContent=value.toFixed(name==="fog"?3:(name.includes("damage")||name==="horde-count"||name==="en-soldier-min"||name==="en-soldier-max"||name==="spawn-separation"||name==="en-roam-interval"||name==="en-roam-distance"||(name==="indicator-thickness"||name==="indicator-length"||name==="blob-length"))?0:name==="thickness"||name==="zoom"||name==="indicator-glow"||name.includes("speed")||name.includes("sway")||name.includes("size")?2:1);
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
    anchor.roamRing.visible=showRings&&ringVisibility.showChRoamRing&&anchor.ringsActive!==false;anchor.rangeRing.visible=showRings&&ringVisibility.showAttackRing&&anchor.ringsActive!==false;
  }
  for(const horde of enemyHordes){
    updateRing(horde.roamRing,EN_ROAM_RADIUS);updateRing(horde.rangeRing,EN_DETECTION_RADIUS);updateRing(horde.evadeRing,EN_DETECTION_RADIUS*.75);
    horde.evadeRing.visible=showRings&&ringVisibility.showEvadeRing&&horde.ringsActive!==false;
    horde.roamRing.visible=showRings&&ringVisibility.showEnRoamRing&&horde.ringsActive!==false;horde.rangeRing.visible=showRings&&ringVisibility.showDetectionRing&&horde.ringsActive!==false;
  }
}
let editorPreviousMode="playing",editorSimulation=false,debugActive=false;
function openEditor(){
  if(mode!=="playing"&&mode!=="paused")return;
  editorPreviousMode=mode;clearTacticalSelection();
  editorCamera={focus:gameplayCameraFocus.clone(),focusAtOpen:gameplayCameraFocus.clone(),position:camera.position.clone(),quaternion:camera.quaternion.clone()};
  mode="editor";editorSimulation=false;$("editor-simulation").textContent=debugActive?"Exit debug":"Run debug";$("debug-panel").classList.add("hidden");canvas.classList.add("editor-panning");
  $("editor-error").classList.add("hidden");
  $("editor-panel").classList.remove("hidden");
  $("hud").classList.add("editing");sounds.music.pause();refreshEditor();$("editor-close").focus();
}
function closeEditor(keepSettings=false){
  if(mode!=="editor")return;
  selectPlacement(null);
  editorSimulation=false;
  if(keepSettings!==true)applyEditorSettings(savedEditorSettings);refreshEditor();
  if(editorDrag&&canvas.hasPointerCapture(editorDrag.pointerId))canvas.releasePointerCapture(editorDrag.pointerId);
  editorDrag=null;canvas.classList.remove("editor-panning","editor-dragging");
  gameplayCameraFocus.copy(editorCamera.focusAtOpen);
  camera.position.copy(editorCamera.position);camera.quaternion.copy(editorCamera.quaternion);
  editorCamera=null;
  mode=editorPreviousMode;updateStats();syncPauseStatus();updateFloorTiles();$("editor-panel").classList.add("hidden");$("hud").classList.remove("editing");
  if(mode!=="paused"&&audioOn)sounds.music.play().catch(()=>{});
  $("editor-open").focus();
}
$("editor-simulation").onclick=()=>{
  if(debugActive){debugActive=false;$("debug-panel").classList.add("hidden");closeEditor();return}
  debugActive=true;editorPreviousMode="playing";closeEditor(true);updateDebugPanel();
};
$("editor-open").onclick=openEditor;
$("editor-close").onclick=closeEditor;
$("editor-done").onclick=()=>{
  const settings=currentEditorSettings();
  try{
    localStorage.setItem(editorSettingsKey,JSON.stringify(settings));
    savedEditorSettings=settings;
    savePlacedModels();closeEditor();
  }catch{
    $("editor-error").textContent="Settings could not be saved. Check your browser storage settings.";
    $("editor-error").classList.remove("hidden");
  }
};
$("editor-ch-roam").oninput=event=>{CH_ROAM_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-en-roam").oninput=event=>{EN_ROAM_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-attack").oninput=event=>{CH_ATTACK_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-detection").oninput=event=>{EN_DETECTION_RADIUS=Number(event.target.value);refreshEditor()};
$("editor-en-roam-distance-min").oninput=event=>{enRoamDistanceMin=Math.min(Number(event.target.value),enRoamDistance-1);refreshEditor()};
$("editor-en-roam-distance-max").oninput=event=>{enRoamDistance=Math.max(Number(event.target.value),enRoamDistanceMin+1);refreshEditor()};
$("editor-en-charge-distance").oninput=event=>{enChargeDistance=Number(event.target.value);refreshEditor()};
$("editor-en-charge-delay").oninput=event=>{enChargeDelay=Number(event.target.value);refreshEditor()};
$("editor-en-charge-speed").oninput=event=>{enChargeSpeed=Number(event.target.value);refreshEditor()};
for(const type of blueprintTypes){
  $("editor-"+type+"-animation").onchange=event=>{
    blueprints[type+"Animation"]=event.target.checked;
    refreshEditor();
  };
}
const blueprintFields=[
  ["bomb-radius","bombRadius",""],["bomb-blast-radius","bombBlastRadius",""],["bomb-damage","bombDamage"," HP"],
  ["bomb-effect-size","bombEffectSize","×"],["bomb-debris-count","bombDebrisCount",""],
  ["bomb-smoke-count","bombSmokeCount",""],["bomb-smoke-duration","bombSmokeDuration"," s"],
  ["bomb-bob-height","bombBobHeight",""],["bomb-bob-period","bombBobPeriod"," s"],["bomb-spin-speed","bombSpinSpeed","°/s"],
  ["health-bob-height","healthBobHeight",""],["health-bob-period","healthBobPeriod"," s"],
  ["health-spin-speed","healthSpinSpeed","°/s"],["square-bounce-delay","squareBounceDelay"," s"],["tall-bounce-delay","tallBounceDelay"," s"],
  ["tall-health","tallHealth",""],["square-count","squareCount",""],["tall-count","tallCount",""],
  ["heal-fill-delay","healFillDelay"," s"],["heal-fill-time","healFillTime"," s"],
  ["heal-amount","healAmount"," HP"],["pickup-radius","pickupRadius",""],["health-count","healthCount",""]
];
for(const container of document.querySelectorAll(".axis-sliders")){
  const prefix=container.dataset.transform,rotation=prefix.endsWith("Rotation");
  for(const axis of axes){
    const key=prefix+axis,id="editor-"+key,[min,max]=transformBounds[key];
    const row=document.createElement("div");
    row.className="axis-row";
    row.innerHTML='<label class="editor-control" for="'+id+'"><span>'+axis+'</span><output id="'+id+'-value"></output></label>'+
      '<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+(rotation?1:.1)+'" aria-label="'+(rotation?'Rotation offset ':'Size ')+axis+'">';
    container.append(row);
    blueprintFields.push([key,key,rotation?"°":""]);
  }
}
for(const [id,key] of blueprintFields)$("editor-"+id).oninput=event=>{
  const value=Number(event.target.value);
  const size=key.match(/^(health|square|tall|bomb)Size([XYZ])$/);
  if(size&&blueprints[size[1]+"Locked"]){
    const prefix=size[1]+"Size",start=axes.map(axis=>blueprints[prefix+axis]);
    const next=scaleAxes(start,axes.indexOf(size[2]),value,...transformBounds[key],true);
    axes.forEach((axis,i)=>{blueprints[prefix+axis]=next[i]});
  }else blueprints[key]=value;
  if(key==="bombRadius")blueprints.bombBlastRadius=Math.max(value,blueprints.bombBlastRadius);
  refreshEditor();
};
$("editor-health-delay-min").oninput=event=>{blueprints.healthDelayMin=Math.min(Number(event.target.value),blueprints.healthDelayMax-1);refreshEditor()};
$("editor-health-delay-max").oninput=event=>{blueprints.healthDelayMax=Math.max(Number(event.target.value),blueprints.healthDelayMin+1);refreshEditor()};
$("editor-loot-health").oninput=event=>{lootBoxHealth=Number(event.target.value);refreshEditor()};
$("editor-loot-delay-min").oninput=event=>{lootDelayMin=Math.min(Number(event.target.value),lootDelayMax-1);refreshEditor()};
$("editor-loot-delay-max").oninput=event=>{lootDelayMax=Math.max(Number(event.target.value),lootDelayMin+1);refreshEditor()};
$("editor-map-size").oninput=event=>{mapSize=Number(event.target.value);updateFloorTiles();refreshEditor()};
$("editor-thickness").oninput=event=>{ringThickness=Number(event.target.value);refreshEditor()};
$("editor-camera-offset").oninput=event=>{cameraVerticalOffset=Number(event.target.value);applyCameraOffset();refreshEditor()};
$("editor-zoom").oninput=event=>{
  const previousZoom=cameraZoom;
  cameraZoom=Number(event.target.value);
  const offset=camera.position.clone().sub(editorCamera.focus).multiplyScalar(previousZoom/cameraZoom);
  camera.position.copy(editorCamera.focus).add(offset);
  refreshEditor();
};
for(const [id,set] of [["horde-count",v=>hordeCount=v],["spawn-separation",v=>spawnSeparation=v],["en-roam-interval",v=>enRoamInterval=v]])
  $("editor-"+id).oninput=event=>{set(Number(event.target.value));refreshEditor()};
$("editor-en-soldier-min").oninput=event=>{soldierSettings.enSoldierMin=Number(event.target.value);soldierSettings.enSoldierMax=Math.max(soldierSettings.enSoldierMax,soldierSettings.enSoldierMin);refreshEditor()};
$("editor-en-soldier-max").oninput=event=>{soldierSettings.enSoldierMax=Number(event.target.value);soldierSettings.enSoldierMin=Math.min(soldierSettings.enSoldierMin,soldierSettings.enSoldierMax);refreshEditor()};
$("editor-show-navigation").onchange=event=>{showNavigation=event.target.checked;refreshEditor()};
$("editor-show-collision").onchange=event=>{showCollision=event.target.checked;refreshEditor()};
$("editor-show-rings").onchange=event=>{showRings=event.target.checked;refreshEditor()};
for(const [id,key] of [["ch-roam","showChRoamRing"],["en-roam","showEnRoamRing"],["attack","showAttackRing"],["detection","showDetectionRing"],["evade","showEvadeRing"]])$("editor-show-"+id+"-ring").onchange=event=>{ringVisibility[key]=event.target.checked;refreshEditor()};
for(const type of ["loot","en"])for(const endpoint of ["min","max"])$("editor-"+type+"-pulse-"+endpoint).oninput=event=>{
  const minKey=type+"PulseMin",maxKey=type+"PulseMax",value=Number(event.target.value);
  if(endpoint==="min")pulseRanges[minKey]=Math.min(value,pulseRanges[maxKey]-1);
  else pulseRanges[maxKey]=Math.max(value,pulseRanges[minKey]+1);
  refreshEditor();
};
$("editor-loot-show-indicator").onchange=event=>{lootIndicatorSettings.lootShowIndicator=event.target.checked;refreshEditor()};
$("editor-loot-show-indicator-block").onchange=event=>{lootIndicatorSettings.lootShowIndicatorBlock=event.target.checked;refreshEditor()};
for(const [id,key] of [["indicator-length","lootIndicatorLength"],["indicator-thickness","lootIndicatorThickness"],["indicator-glow","lootIndicatorGlow"],["blob-length","lootBlobLength"],["indicator-extent","lootIndicatorExtent"],["indicator-timing","lootIndicatorTiming"]])$("editor-loot-"+id).oninput=event=>{lootIndicatorSettings[key]=Number(event.target.value);refreshEditor()};
$("editor-show-indicator").onchange=event=>{showIndicator=event.target.checked;refreshEditor()};
$("editor-show-indicator-block").onchange=event=>{showIndicatorBlock=event.target.checked;refreshEditor()};
$("editor-indicator-glow").oninput=event=>{indicatorGlow=Number(event.target.value);refreshEditor()};
$("editor-blob-length").oninput=event=>{blobLength=Number(event.target.value);refreshEditor()};
$("editor-indicator-extent").oninput=event=>{indicatorExtent=Number(event.target.value);refreshEditor()};
$("editor-indicator-timing").oninput=event=>{indicatorTiming=Number(event.target.value);refreshEditor()};
$("editor-indicator-length").oninput=event=>{indicatorLength=Number(event.target.value);refreshEditor()};
$("editor-indicator-thickness").oninput=event=>{indicatorThickness=Number(event.target.value);refreshEditor()};
$("editor-fog").oninput=event=>{scene.fog.density=Number(event.target.value);refreshEditor()};
for(const [field,key] of [["en-sway","enSway"],["ch-sway","chSway"],["en-roam-speed","enRoamSpeed"],["en-seek-speed","enSeekSpeed"],["en-damage","enDamage"],["en-size","enSize"],["en-health","enHealth"],["ch-health","chHealth"],["ch-roam-speed","chRoamSpeed"],["ch-seek-speed","chSeekSpeed"],["ch-damage","chDamage"],["ch-size","chSize"]]){
  $("editor-"+field).oninput=event=>{soldierSettings[key]=Number(event.target.value);refreshEditor()};
}
$("editor-reset").onclick=()=>{applyEditorSettings(defaultEditorSettings);updateFloorTiles();refreshEditor()};
$("companies").onclick=openCompanies;$("companies-close").onclick=closeCompanies;
$("divide-company").onclick=()=>{if(selectedCompanyId!==null&&divideCompany(selectedCompanyId)){refreshCommandGrid()}};
$("pause").onclick=()=>togglePause();
$("sound").onclick=()=>{audioOn=!audioOn;sounds.music.muted=!audioOn;$("sound").textContent=audioOn?STR.audioOn:STR.audioOff};
$("restart").onclick=()=>{
  try{sessionStorage.setItem("crownwake.restart","1")}catch{}
  location.reload();
};
addEventListener("blur",()=>{if(mode==="playing")togglePause(true)});

function updateStats(){
  let count=0,power=0,health=0;
  for(const {userData:soldier} of followers){
    if(!soldier.alive)continue;
    count++;power+=soldier.attack;health+=soldier.maxHp;
  }
  $("army-count").textContent=count;
  $("army-button-count").textContent=count;
  $("territory-count").textContent=`${campaign.conquered.size}/7`;
  $("ch-kills").textContent=chKills;
  $("ch-power").textContent=power;
  $("ch-max-hp").textContent=Math.round(health*10)/10;
}
function win(){mode="end";$("end-title").textContent=STR.victory;$("end-screen").classList.remove("hidden");$("hud").classList.add("hidden")}
function start(){mode="playing";for(const model of placedModels)if((model.userData.interactable||model.userData.healthPickup)&&model.userData.alive)queueLootIndicator(model);$("title-screen").classList.add("hidden");$("hud").classList.remove("hidden");syncPauseStatus();$("sound").textContent=audioOn?STR.audioOn:STR.audioOff;updateStats();sounds.music.play().catch(()=>{});}
$("begin").onclick=start;$("retry").onclick=()=>location.reload();
const lootIndicators=new Map();
try{
  if(sessionStorage.getItem("crownwake.restart")==="1"){
    sessionStorage.removeItem("crownwake.restart");start();
  }
}catch{}

function hasActiveDuels(){
  return followers.some(soldier=>soldier.userData.alive&&soldier.userData.lockedTarget?.userData.alive);
}


function queueLootIndicator(model){
  if(lootIndicators.has(model)||model.userData.lootIndicatorShown)return;
  model.userData.lootIndicatorShown=true;
  const element=document.createElement("span");element.className="loot-indicator";
  $("loot-indicators").append(element);lootIndicators.set(model,{element,started:null});
}
function updateLootIndicators(){
  const container=$("loot-indicators");
  container.hidden=mode!=="playing"&&mode!=="paused";
  container.classList.toggle("hide-loot-line",!lootIndicatorSettings.lootShowIndicator);
  container.classList.toggle("hide-loot-glow",!lootIndicatorSettings.lootShowIndicatorBlock);
  if(container.hidden)return;
  camera.updateMatrixWorld(true);
  for(const [model,notice] of lootIndicators){
    if(notice.started===null)notice.started=totalTime;
    if(!model.userData.alive){notice.element.remove();lootIndicators.delete(model);continue}
    const opacity=advanceIndicatorPulse(notice,totalTime,lootIndicatorSettings.lootIndicatorTiming,pulseRanges.lootPulseMin,pulseRanges.lootPulseMax,Math.random);
    const element=notice.element;
    element.hidden=opacity<=0||waveSpawnIsVisible(model.position);
    if(element.hidden)continue;
    const distance=model.position.distanceTo(playerCenter());
    const proximity=THREE.MathUtils.clamp((80-distance)/68,0,1);
    const length=5+proximity*(lootIndicatorSettings.lootIndicatorLength-5);
    element.style.setProperty("--loot-length",length+"px");
    element.style.setProperty("--loot-thickness",lootIndicatorSettings.lootIndicatorThickness+"px");
    element.style.setProperty("--loot-glow",lootIndicatorSettings.lootIndicatorGlow);
    element.style.setProperty("--loot-glow-length",lootIndicatorSettings.lootBlobLength+"px");
    element.style.setProperty("--loot-extent",lootIndicatorSettings.lootIndicatorExtent);
    const center=model.position.clone();center.y+=.65;
    const view=center.clone().applyMatrix4(camera.matrixWorldInverse),projected=center.project(camera);
    let x=projected.x*innerWidth/2,y=-projected.y*innerHeight/2;
    if(view.z>0){x=-x;y=-y}
    if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    if(Math.abs(x)+Math.abs(y)<.001)y=1;
    const halfWidth=innerWidth/2,halfHeight=innerHeight/2;
    const scale=Math.min(halfWidth/Math.max(Math.abs(x),.001),halfHeight/Math.max(Math.abs(y),.001));
    const edgeX=x*scale,edgeY=y*scale,vertical=Math.abs(edgeX)>=halfWidth-.5,margin=Math.min(vertical?halfHeight:halfWidth,length/2+2);
    element.classList.toggle("vertical",vertical);
    element.style.left=(vertical?(edgeX<0?0:innerWidth):Math.max(margin,Math.min(innerWidth-margin,halfWidth+edgeX)))+"px";
    element.style.top=(vertical?Math.max(margin,Math.min(innerHeight-margin,halfHeight+edgeY)):(edgeY<0?0:innerHeight))+"px";
    element.dataset.edge=vertical?(edgeX<0?"left":"right"):(edgeY<0?"top":"bottom");
    element.style.opacity=String(opacity);
  }
}
const enemyIndicators=new Map();
function updateEnemyIndicators(){
  const container=$("enemy-indicators");
  container.hidden=(!showIndicator&&!showIndicatorBlock)||(mode!=="playing"&&mode!=="paused"&&mode!=="editor");
  container.classList.toggle("hide-indicator-line",!showIndicator);
  container.classList.toggle("hide-indicator-block",!showIndicatorBlock);
  if(container.hidden)return;
  camera.updateMatrixWorld(true);
  spawnProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  spawnFrustum.setFromProjectionMatrix(spawnProjection);
  const active=new Set();
  for(const horde of enemyHordes){
    const soldiers=horde.soldiers.filter(soldier=>soldier.userData.alive&&soldier.visible);
    if(!soldiers.length)continue;
    active.add(horde);
    let indicator=enemyIndicators.get(horde);
    if(!indicator){
      indicator=document.createElement("span");indicator.className="enemy-indicator";
      container.append(indicator);enemyIndicators.set(horde,indicator);
    }
    indicator.classList.toggle("enemy-fighting",orangeBattle(soldiers));
    const visible=soldiers.some(soldier=>{
      spawnSphere.center.copy(soldier.position);spawnSphere.center.y+=.65;
      return spawnFrustum.intersectsSphere(spawnSphere);
    });
    indicator.hidden=visible;
    if(visible)continue;
    const center=hordeCenter(soldiers,horde.position).clone();
    const distance=center.distanceTo(playerCenter());
    const proximity=THREE.MathUtils.clamp((80-distance)/68,0,1);
    const length=5+proximity*(indicatorLength-5);
    indicator.style.setProperty("--indicator-length",length+"px");
    indicator.style.setProperty("--indicator-thickness",indicatorThickness+"px");
    indicator.style.setProperty("--indicator-glow",indicatorGlow);
    indicator.style.setProperty("--indicator-extent",indicatorExtent);
    indicator.style.setProperty("--blob-length",blobLength+"px");
    indicator.style.setProperty("--indicator-timing",indicatorTiming+"s");
    indicator.style.opacity=String(advanceIndicatorPulse(indicator,totalTime,indicatorTiming,pulseRanges.enPulseMin,pulseRanges.enPulseMax,Math.random));
    center.y+=.65;
    const view=center.clone().applyMatrix4(camera.matrixWorldInverse);
    const projected=center.project(camera);
    let x=projected.x*innerWidth/2,y=-projected.y*innerHeight/2;
    if(view.z>0){x=-x;y=-y}
    if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    if(Math.abs(x)+Math.abs(y)<.001)y=1;
    const halfWidth=innerWidth/2,halfHeight=innerHeight/2;
    const scale=Math.min(halfWidth/Math.max(Math.abs(x),.001),halfHeight/Math.max(Math.abs(y),.001));
    const edgeX=x*scale,edgeY=y*scale;
    const vertical=Math.abs(edgeX)>=halfWidth-.5;
    indicator.classList.toggle("vertical",vertical);
    const horizontalMargin=Math.min(halfWidth,length/2+2),verticalMargin=Math.min(halfHeight,length/2+2);
    indicator.style.left=(vertical?(edgeX<0?0:innerWidth):Math.max(horizontalMargin,Math.min(innerWidth-horizontalMargin,halfWidth+edgeX)))+"px";
    indicator.style.top=(vertical?Math.max(verticalMargin,Math.min(innerHeight-verticalMargin,halfHeight+edgeY)):(edgeY<0?0:innerHeight))+"px";
    indicator.dataset.edge=vertical?(edgeX<0?"left":"right"):(edgeY<0?"top":"bottom");
  }
  for(const [horde,indicator] of enemyIndicators){
    if(!active.has(horde)){indicator.remove();enemyIndicators.delete(horde)}
  }
}
function syncDebugNodes(current,updated){
  const oldNodes=[...current.childNodes],newNodes=[...updated.childNodes];
  for(let i=0;i<newNodes.length;i++){
    const old=oldNodes[i],next=newNodes[i];
    if(!old){current.append(next.cloneNode(true));continue}
    if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(next.cloneNode(true));continue}
    if(old.nodeType===Node.TEXT_NODE){if(old.nodeValue!==next.nodeValue)old.nodeValue=next.nodeValue;continue}
    for(const attr of [...old.attributes])if(!next.hasAttribute(attr.name)&&!(old.tagName==="DETAILS"&&attr.name==="open"))old.removeAttribute(attr.name);
    for(const attr of [...next.attributes])if(!(old.tagName==="DETAILS"&&attr.name==="open")&&old.getAttribute(attr.name)!==attr.value)old.setAttribute(attr.name,attr.value);
    syncDebugNodes(old,next);
  }
  for(let i=newNodes.length;i<oldNodes.length;i++)oldNodes[i].remove();
}
function updateDebugVisuals(){
  const visible=mode==="editor"||debugActive;
  gridGroundMaterial.emissive.setHex(visible&&showNavigation?0x215c3a:0x000000);
  gridGroundMaterial.emissiveIntensity=.3;
  for(const model of placedModels){
    const {bombRing,blastRing}=model.userData;
    if(bombRing){
      bombRing.visible=debugActive&&(mode==="playing"||mode==="paused");
      blastRing.visible=bombRing.visible&&blueprints.bombBlastRadius>blueprints.bombRadius;
    }
    if(model.userData.navigationDebug)model.userData.navigationDebug.visible=visible&&showNavigation;
    if(model.userData.collisionDebug)model.userData.collisionDebug.visible=visible&&showCollision;
  }
  for(const soldier of [...followers,...enemyUnits])if(soldier.userData.collisionDebug)
    soldier.userData.collisionDebug.visible=visible&&showCollision&&soldier.userData.alive&&soldier.visible;
}
function updateDebugPanel(){
  const panel=$("debug-panel");
  const visible=debugActive&&(mode==="playing"||mode==="paused");
  panel.classList.toggle("hidden",!visible);
  if(!visible)return;
  $("debug-fps").textContent=fps+" FPS";
  const openCards=new Set([...$("debug-hordes").querySelectorAll("details[open]")].map(item=>item.dataset.key));
  const objectiveNames={health:"Seeking health",investigate:"Checking signal",loot:"Looting"};
  const soldierRows=(soldiers,key,travelling=false,pursuing=false)=>{
    const rows=soldiers.map((soldier,index)=>{
      const objective=objectiveNames[soldier.userData.horde?.objective?.kind];
      const state=soldier.userData.lockedTarget?.userData.alive?"Fighting":objective?objective:soldier.userData.orderPending?"Moving":pursuing?"Chasing":travelling?"Travelling":"Roaming";
      return '<div class="debug-soldier"><span>Soldier '+(index+1)+'</span><span>'+state+' · '+Math.ceil(soldier.userData.hp)+' HP</span></div>';
    }).join("");
    return '<details class="debug-soldiers" data-key="'+key+'"'+(openCards.has(key)?' open':'')+'><summary>Soldiers ('+soldiers.length+')</summary>'+rows+'</details>';
  };
  const groups=ensureCompanyLayout().map(company=>{
    const soldiers=company.soldiers.filter(s=>s.userData.alive),anchor=ensureCompanyAnchor(company.groupIndex);
    const fighting=soldiers.filter(s=>s.userData.lockedTarget?.userData.alive).length;
    const moving=soldiers.filter(s=>s.userData.orderPending).length;
    const state=fighting?"Fighting EN":moving?"Moving":"Roaming";
    const speed=soldiers.length?soldiers.reduce((sum,s)=>sum+s.userData.velocity.length(),0)/soldiers.length:0;
    return '<article class="debug-card"><div class="debug-card-top"><span class="debug-name"><i style="background:#f7f2e4"></i>CH horde '+(company.groupIndex+1)+'</span><span class="debug-status">'+state+'</span></div><div class="debug-details"><span>'+soldiers.length+' soldiers</span><span>Avg speed '+speed.toFixed(1)+'</span><span>Moving '+moving+'</span><span>Fighting '+fighting+'</span></div>'+soldierRows(soldiers,'ch-'+company.groupIndex,anchor.moving)+'</article>';
  });
  groups.push(...enemyHordes.map(horde=>{
    const soldiers=horde.soldiers.filter(s=>s.userData.alive);
    const chFights=soldiers.filter(s=>s.userData.lockedTarget?.userData.alive&&s.userData.lockedTarget.userData.faction==="player").length;
    const enFights=soldiers.filter(s=>s.userData.lockedTarget?.userData.alive&&s.userData.lockedTarget.userData.faction!=="player").length;
    const state=chFights?"Fighting CH":enFights?"Fighting EN":horde.targetCompany!=null?"Chasing CH":horde.targetHorde?"Chasing EN":horde.debugNearEdge?"Returning from edge":objectiveNames[horde.objective?.kind]??(horde.roamDestination?"Travelling":"Roaming");
    const speed=soldiers.length?soldiers.reduce((sum,s)=>sum+s.userData.velocity.length(),0)/soldiers.length:0;
    const outside=soldiers.filter(s=>s.position.distanceToSquared(horde.position)>EN_ROAM_RADIUS**2).length;
    const remaining=horde.roamDestination?horde.position.distanceTo(horde.roamDestination).toFixed(1)+" units":"—";
    const color=(horde.color??COLORS.amber).toString(16).padStart(6,"0");
    return '<article class="debug-card"><div class="debug-card-top"><span class="debug-name"><i style="background:#'+color+'"></i>EN horde '+horde.debugId+'</span><span class="debug-status">'+state+'</span></div><div class="debug-details"><span>'+soldiers.length+' soldiers</span><span>Avg speed '+speed.toFixed(1)+'</span><span>Destination '+remaining+'</span><span>'+ (horde.roamDestination?'Timer starts on arrival':'New target in '+Math.max(0,horde.roamTimer).toFixed(1)+'s') +'</span><span>Outside roam ring '+outside+'</span><span>Fighting '+(chFights+enFights)+'</span></div>'+soldierRows(soldiers,'en-'+horde.debugId,!!horde.roamDestination,horde.targetCompany!=null||!!horde.targetHorde)+'</article>';
  }));
  const template=document.createElement("template");
  template.innerHTML=groups.length?groups.join(""):'<p class="debug-intro">No active hordes.</p>';
  syncDebugNodes($("debug-hordes"),template.content);
}
const shadowViewMatrix=new THREE.Matrix4(),shadowViewFrustum=new THREE.Frustum(),shadowBoundsPoint=new THREE.Vector3(),shadowActorSphere=new THREE.Sphere(new THREE.Vector3(),2);
let shadowHalfWidth=30,shadowHalfHeight=30,shadowLastExpansion=0;
function fitVisibleSoldierShadows(){
  camera.updateMatrixWorld(true);sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
  shadowViewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  shadowViewFrustum.setFromProjectionMatrix(shadowViewMatrix);
  sun.shadow.updateMatrices(sun);
  const shadowCamera=sun.shadow.camera;
  let halfWidth=30,halfHeight=30;
  for(const soldier of [...followers,...enemyUnits]){
    if(!soldier.visible||!soldier.userData.alive)continue;
    shadowActorSphere.center.copy(soldier.position);shadowActorSphere.center.y+=.65;
    if(!shadowViewFrustum.intersectsSphere(shadowActorSphere))continue;
    shadowBoundsPoint.copy(shadowActorSphere.center).applyMatrix4(shadowCamera.matrixWorldInverse);
    halfWidth=Math.max(halfWidth,Math.abs(shadowBoundsPoint.x)+4);
    halfHeight=Math.max(halfHeight,Math.abs(shadowBoundsPoint.y)+4);
  }
  const requiredWidth=Math.ceil((halfWidth+5)/10)*10,requiredHeight=Math.ceil((halfHeight+5)/10)*10;
  const now=performance.now();
  if(requiredWidth>shadowHalfWidth||requiredHeight>shadowHalfHeight){
    shadowHalfWidth=Math.max(shadowHalfWidth,requiredWidth);shadowHalfHeight=Math.max(shadowHalfHeight,requiredHeight);shadowLastExpansion=now;
  }else if(now-shadowLastExpansion>5000){
    shadowHalfWidth=requiredWidth;shadowHalfHeight=requiredHeight;shadowLastExpansion=now;
  }
  const texelX=2*shadowHalfWidth/sun.shadow.mapSize.x,texelY=2*shadowHalfHeight/sun.shadow.mapSize.y;
  shadowBoundsPoint.set(0,0,0).applyMatrix4(shadowCamera.matrixWorldInverse);
  const centerX=shadowBoundsPoint.x-Math.round(shadowBoundsPoint.x/texelX)*texelX;
  const centerY=shadowBoundsPoint.y-Math.round(shadowBoundsPoint.y/texelY)*texelY;
  shadowCamera.left=centerX-shadowHalfWidth;shadowCamera.right=centerX+shadowHalfWidth;
  shadowCamera.bottom=centerY-shadowHalfHeight;shadowCamera.top=centerY+shadowHalfHeight;
  shadowCamera.updateProjectionMatrix();
}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);applyCameraOffset();if(mode!=="map")updateFloorTiles()}
addEventListener("resize",resize);addEventListener("orientationchange",resize);
const dev=new URLSearchParams(location.search).has("dev");if(dev)$("dev").style.display="block";
let frames=0,fps=0,fpsAt=performance.now(),acc=0,last=performance.now();const STEP=1/60;
function loop(now){
  requestAnimationFrame(loop);let frame=Math.min(.05,(now-last)/1000);last=now;acc+=frame;if(mode==="playing"||(mode==="editor"&&editorSimulation&&!editorDrag))totalTime+=frame;
  const gp0=navigator.getGamepads?.()[0], padDown=!!gp0?.buttons?.[0]?.pressed;
  if(padDown&&!padPrev.has(0)&&mode!=="editor"){mode==="map"?closeMap():mode==="playing"&&openMap()} padDown?padPrev.add(0):padPrev.delete(0);
  while(acc>=STEP){if(mode==="playing"||(mode==="editor"&&editorSimulation&&!editorDrag))updateBattle(STEP*tacticalCommandScale(selectedCompanyId!==null));acc-=STEP}
  const mapMode=mode==="map";
  let focus,desired;
  if(mapMode){
    focus=new THREE.Vector3(0,0,-1);desired=new THREE.Vector3(10,31,26);
  }else if(mode==="editor"){
    focus=editorCamera.focus;desired=camera.position.clone();
  }else if(mode==="paused"){
    focus=gameplayCameraFocus;desired=camera.position.clone();
  }else{
    const focusEase=1-Math.pow(.006,frame);
    gameplayCameraFocus.lerp(playerCenter(),focusEase);
    focus=gameplayCameraFocus;
    desired=focus.clone().add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  }
  camera.position.lerp(desired,1-Math.pow(.001,frame));const look=focus.clone();look.y=mapMode?0:.4;camera.lookAt(look);
  if(!mapMode){sun.position.set(focus.x-64,144,focus.z+56);sun.target.position.set(focus.x,0,focus.z);fitVisibleSoldierShadows()}
  if(shake>0&&mode!=="paused"){camera.position.x+=(rand()-.5)*shake;camera.position.y+=(rand()-.5)*shake;shake*=.83}
  if(mode==="playing"||mode==="editor")updateFloorTiles();
  for(const flag of flags)flag.rotation.y=-.12+Math.sin(totalTime*2+flag.id)*.08;
  for(const actor of followers){
    const selected=selectedCompanyId!==null&&actor.userData.companyId===selectedCompanyId;
    updateSoldierFeedback(actor,selected,totalTime,camera,innerHeight,soldierSettings.chSize);
  }
  if(selectedPlacement)gizmo.update();
  updateEnemyIndicators();updateLootIndicators();updateDebugVisuals();
  renderer.render(scene,camera);
  if(now-fpsAt>500){fps=Math.round(frames*1000/(now-fpsAt));if(dev)$("dev").textContent=`${fps} fps · ${renderer.info.render.calls} draws · ${followers.length+enemyUnits.length} units`;updateDebugPanel();frames=0;fpsAt=now}frames++;
}
requestAnimationFrame(loop);
