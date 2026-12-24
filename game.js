import {initHordeMenu,updateMenuCoins} from "./horde-menu.js?v=66f6c9fc831c";
import {heroes,heroKey,heroValues,attributes,heroBounds,heroDefaults,progress,earnCoins} from "./horde-roster.js?v=8c6aa88db922";
import {mountStage} from "./horde-stage.js?v=aa343efdc2dc";
import {createPerformanceTracker} from "./performance-tracker.js?v=2f808073a6dd";
import "./editor-layout.js?v=690a36d9c6d2";
import {createLungeTrails,speedBoostActive} from "./lunge-trail.js?v=8c5a6eab960f";
import {chooseCompanyForAttack,shouldSupportBattle} from "./ch-cooperation.js?v=617e9240ae61";
import {renderCamera,usesFullGameFrame,resetFrameScroll} from "./battlefield-view.js?v=f60f3c77126c";
import {battlefieldTouches, framing} from "./battlefield-input.js?v=e34d2fa4a7f2";
import {readLocalLevel,validScene,defaultLevel,validateLevel,wireLevelFiles} from "./level-json.js?v=7fcc31999003";
import "./editor-icons.js?v=714191ee28b2";
import { BOMB_KEY, bombDefaults, bombBounds, triggerBomb, bombShakeOffset } from "./bomb-blueprint.js?v=a7a7daaaa06f";
import { COIN_DROP_LIMIT, coinDefaults, coinBounds, rollCoinDropCount, coinDropValues, coinScatterScale } from "./coin-blueprint.js?v=b0bf43dcd8ca";
import { chooseObjective, chooseRecoveryObjective, needsHealth, orangeBattle, selectPickupPriority, shouldFleeHorde } from "./enemy-objectives.js?v=7b33056115fa";
import { TILE_SIZE, ITEM_MARGIN, mapBounds, insideMap, clampToMap, chooseHordeSpawn, chooseItemSpawn, bufferedFloorKeys, addVisibleFloor } from "./map-window.js?v=afee91e12e4c";
import { bodyEffectPulse, prepareBodyGradient, markRecruit, clearSoldierFeedback, updateSoldierFeedback, markHealed, updateHealingGlow, displayedHealth } from "./soldier-feedback.js?v=070f7903e7c0";
import { animationDefaults, animationBounds, animateBlueprint } from "./blueprint-animations.js?v=d037cbac8c04";
import { createPlacementGizmo } from "./placement-gizmo.js?v=2011b3e97631";
import { axes, scaleAxes, transformType, transformDefaults, transformBounds, migrateSizes, readAdjustment, applyModelTransform } from "./blueprint-transforms.js?v=72783841cbf2";
import { HEALTH_KEY, SHIELD_KEY, INVINCIBLE_KEY, ENERGY_KEY, SQUARE_KEY, TALL_KEY, CRATE_KEY, COIN_KEY, migrateBoxCounts, spawnCategory, nearestInjured, collectHealth, collectShield, absorbShieldDamage, scheduleSpawns, pickupEffectOwner, isInvincible, applySpeedPickup } from "./pickup-blueprints.js?v=f405a2a2e313";
import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js?v=relative1";
import { STR } from "./strings.js?v=d28e1faa22be";
import { expandedObstacle, findObstaclePath, pointInsideObstacle } from "./navigation.js?v=07f07eec3ee2";
import { chargeImpact } from "./charge.js?v=a6ba87a4e04d";
import { BOX_MAX_HEALTH, isAssignedLootAttacker, clearLootAssignment, boxApproach, advanceLootSlam, lootAttackSlots, assignLootSlots, applyBoxDamage, rollLootOutcome, advanceIndicatorPulse, lootSpawnSpacing } from "./loot-interaction.js?v=d4632ff82932";
import { DUEL_PHASE, FACTION, actorCollisionProfile, advanceDuelState, advanceGroundFragment, advanceLaggingHealthBar, advancePathFailure, arrivalSpeed, canApplyAttackDamage, canDivideCompany, chooseLocalDetour, combatVisualPose, defeatRosterPlan, duelAttackHits, environmentGrade, floorTileKeys, hitKnockback, limitPointToRadius, makeCampaign, nextDuelTurn, particleBudgetAllows, resolveBoxOverlap, separationVector, smoothAngle, snapTacticalCell, soldierFragmentCount, soldierSpacingProfile, tacticalCellAction, tacticalCellBlocked, tacticalCommandScale, tacticalInputEnabled } from "./sim-runtime-20260724g.js?v=464e77181478";

const $ = id => document.getElementById(id);
const ENVIRONMENT=environmentGrade();
for (const [id, key] of [["pause-status","paused"],["return","closeMap"],["army-label","army"],["territory-label","territory"],["map-hint","mapHint"],["fortify","lockedFortify"],["retry","retry"],["companies-kicker","yourArmy"],["companies-title","companies"],["companies-hint","companiesHint"],["companies-close","resume"]]) $(id).textContent = STR[key];

$("divide-company").textContent=`\u2197 ${STR.divide}`;$("divide-company").setAttribute("aria-label",STR.divide);


const canvas = $("game");
// Some mobile GPUs decline multisampled buffers under memory pressure.
const context=canvas.getContext("webgl2",{antialias:true,alpha:false,stencil:true,powerPreference:"high-performance"})
  ||canvas.getContext("webgl2",{antialias:false,alpha:false,stencil:true});
if(!context)throw new Error("WebGL 2 unavailable");
const renderer = new THREE.WebGLRenderer({canvas,context,stencil:true,alpha:false,antialias:context.getContextAttributes()?.antialias});
// The layout belongs to the HUD. The canvas can paint past its edges.
const viewport=document.body;
const extraCamera=new THREE.PerspectiveCamera();
let viewWidth=viewport.clientWidth,viewHeight=viewport.clientHeight;
let surfaceWidth=canvas.clientWidth,leftExtension=-canvas.offsetLeft;
const touchDisplay=matchMedia("(pointer:coarse)");
function battlePixelRatio(width,height){
  // Bound GPU fill cost on high-density touchscreens. Keep CSS coordinates
  // unchanged for taps, indicators, the editor and two-finger zoom.
  if(!touchDisplay.matches)return Math.min(devicePixelRatio,1.5);
  return Math.min(devicePixelRatio,1.25,Math.max(1,Math.sqrt(960000/(width*height))));
}
renderer.setDrawingBufferSize(surfaceWidth,viewHeight,battlePixelRatio(surfaceWidth,viewHeight));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = ENVIRONMENT.exposure;

const scene = new THREE.Scene();
scene.background = new THREE.Color(ENVIRONMENT.background);
scene.fog = new THREE.FogExp2(ENVIRONMENT.background, 0.013);
const camera = new THREE.PerspectiveCamera(37, viewWidth / viewHeight, 0.1, 160);
camera.position.set(12, 18, 18);
const gameplayCameraFocus = new THREE.Vector3();
let cameraZoom = 1, cameraVerticalOffset=0, ringThickness = .04, hordeHudSize=1, hordeHudOffset=0, showEnemyHordeHud=true;
// User magnification is transient. Keep the level's authored camera distance.
let playMagnification=1;
let bombShakeStarted=null;
function applyCameraOffset(x=0,y=0){
  camera.aspect=viewWidth/viewHeight;
  camera.zoom=mode==="map"?1:framing(viewWidth,viewHeight)*playMagnification;
  if(cameraVerticalOffset===0&&x===0&&y===0)camera.clearViewOffset();
  else camera.setViewOffset(viewWidth,viewHeight,x,cameraVerticalOffset*viewHeight+y,viewWidth,viewHeight);
  camera.updateProjectionMatrix();
}
let editorCamera=null,editorDrag=null;

const skyLight=new THREE.HemisphereLight(0xf3f0e5, 0x566466, ENVIRONMENT.hemisphereIntensity);scene.add(skyLight);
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
const lungeTrails=createLungeTrails(battle);
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
const spawnProjection=new THREE.Matrix4(),spawnFrustum=new THREE.Frustum(),spawnSphere=new THREE.Sphere(new THREE.Vector3(),1.5);
const hoverable = [];
const flags = [];
let rngState = 0xC0FFEE;
function rand() { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; }
let campaign = makeCampaign(), mode = "title", activeEncounter = null;
const HORDE_COLORS=[0x22262b,0xf07822,0xc34b48,0x8a4aaf,0x95603a,0x4873bc,0x40934c];
let CH_ROAM_RADIUS=2.6,EN_ROAM_RADIUS=2.6,CH_ATTACK_RADIUS=4,EN_DETECTION_RADIUS=12;
const editorSettingsKey="crownwake.editorSettings";
const blueprintTypes=["health","square","tall","bomb","coin","energy"];
const playerPickupEffects={energyUntil:0};
let coinsCollected=0;

const rotationLockDefaults=Object.fromEntries(["health","square","tall","bomb","coin","energy"].map(type=>[type+"RotationLocked",false]));
const bodyEffectDefaults=Object.fromEntries(["chClick","chDamage","chHealth","chDrink","chInvincible","enDamage","enHealth","enDrink","enInvincible","squareClick","tallClick","originalClick","crateClick"].flatMap(name=>[[name+"BodyIntensity",1],[name+"BodyGlow",1],[name+"BodyDuration",name.endsWith("Health")?3:name.endsWith("Drink")?10:name.endsWith("Invincible")?20:name.endsWith("Damage")?.3:1],[name+"BodyColor",name.endsWith("Drink")?0x4ca9ff:(name.endsWith("Damage")||name.endsWith("Invincible"))?0xff5533:name.endsWith("Health")?0x76e6a2:0xf8fff3]]));
const enColourDefaults=Object.fromEntries(Array.from({length:8},(_,i)=>HORDE_COLORS[i%HORDE_COLORS.length]).flatMap((color,i)=>[["enHorde"+(i+1)+"Color",color],["enHorde"+(i+1)+"SecondaryColor",color]]));
const chExtraColourDefaults=Object.fromEntries(Array.from({length:5},(_,i)=>i+4).flatMap(i=>[["chHorde"+i+"Color",0xffffff],["chHorde"+i+"SecondaryColor",0xffffff]]));
const trailDefaults={},trailBounds={};
const trailSwitches=["Enabled","Lunge","Boost"];
const trailRanges={Length:[140,60,800," ms"],Opacity:[16,1,120,"%"],Fade:[1.6,.5,4,"×"]};
for(const side of ["ch","en"]){
  for(const field of trailSwitches)trailDefaults[side+"Trail"+field]=true;
  for(const [field,[value,min,max]] of Object.entries(trailRanges)){
    trailDefaults[side+"Trail"+field]=value;
    trailBounds[side+"Trail"+field]=[min,max];
  }
}
function trailOptions(side){
  const key=side+"Trail";
  return {enabled:blueprints[key+"Enabled"],lunge:blueprints[key+"Lunge"],boost:blueprints[key+"Boost"],
    lifetime:blueprints[key+"Length"]/1000,opacity:blueprints[key+"Opacity"]/100,fade:blueprints[key+"Fade"]};
}
const floorDefaults={floorColor:ENVIRONMENT.groundColor,gridColor:ENVIRONMENT.gridColor};
const blueprintDefaults={...heroDefaults,...floorDefaults,...trailDefaults,...chExtraColourDefaults,...enColourDefaults,chPermanentOutline:false,enPermanentOutline:false,chHorde1SecondaryColor:0xffffff,chHorde2SecondaryColor:0xffffff,chHorde3SecondaryColor:0xffffff,chHorde1Color:0xffffff,chHorde2Color:0xffffff,chHorde3Color:0xffffff,chBodyGradient:0,enBodyGradient:0,squareBodyGradient:0,tallBodyGradient:0,originalBodyGradient:0,crateBodyGradient:0,...bodyEffectDefaults,...rotationLockDefaults,...bombDefaults,...coinDefaults,energyLocked:false,energyBoost:1.5,energyDuration:10,energyRadius:1.5,energyCount:0,energyDelayMin:5,energyDelayMax:10,healthLocked:false,squareLocked:false,tallLocked:false,coinLocked:false,...transformDefaults,...animationDefaults,lootChargeSpeed:7,coinSizeX:1,coinSizeY:1,coinSizeZ:1,tallHealth:BOX_MAX_HEALTH,squareCount:1,tallCount:1,crateCount:0,shieldAmount:15,shieldCount:0,invincibleDuration:20,invincibleSpeed:1.5,invincibleCount:0,invincibleRadius:1.5,invincibleLiquidColor:0xff3030,invincibleLiquidGlow:1,healthAuraIntensity:.3,healthAuraSize:1,shieldAuraIntensity:.3,shieldAuraSize:1,invincibleAuraIntensity:.3,invincibleAuraSize:1,healthLiquidGlow:1,shieldLiquidGlow:1,healthLiquidColor:16777215,shieldLiquidColor:16777215,chHealthColor:0x35c9c2,enHealthColor:0xe53935,enHealthColorVersion:1,chShieldColor:0x9b7bff,enShieldColor:0x9b7bff,healAmount:15,healFillDelay:.3,healFillTime:4.5,healthDelayColor:0xffe0aa,chHealthBarSize:1,enHealthBarSize:1,chHealthBarOffset:0,enHealthBarOffset:0,squareHealthBarSize:1,tallHealthBarSize:1,pickupRadius:1.5,healthCount:2,healthDelayMin:5,healthDelayMax:10};
const blueprints={...blueprintDefaults};
const bodyGradientUniforms=Object.fromEntries(["ch","en","square","tall","original","crate"].map(side=>[side,{value:0}]));
const defaultEditorSettings={...blueprintDefaults,chRoam:2.6,enRoam:2.6,attack:4,detection:12,thickness:.04,zoom:1,cameraVerticalOffset:0,hordeHudSize:1,hordeHudOffset:0,showEnemyHordeHud:true,fog:.013,mapSize:9,hordeCount:10,spawnSeparation:20,enRoamInterval:10,enRoamDistance:20,enRoamDistanceMin:12,enChargeDistance:9,enChargeDelay:2.5,enChargeSpeed:16,chChargeDistance:9,chChargeDelay:2.5,chChargeSpeed:16,enSoldierMin:2,enSoldierMax:4,lootBoxHealth:BOX_MAX_HEALTH,lootBoxDelay:5,lootDelayMin:5,lootDelayMax:6,enemyAlertSize:18,enemyAlertWidth:18,enemyAlertHeight:18,enemyAlertText:13,enemyAlertLocked:false,showEnemyAlert:true,indicatorLength:42,indicatorThickness:4,indicatorGlow:1,blobLength:78,indicatorExtent:1,indicatorTiming:2,lootAlertSize:18,lootAlertWidth:18,lootAlertHeight:18,lootAlertText:13,lootAlertLocked:false,lootAlertShow:true,lootIndicatorLength:42,lootIndicatorThickness:4,lootIndicatorGlow:1,lootBlobLength:78,lootIndicatorExtent:1,lootIndicatorTiming:2,lootIndicatorInterval:5,lootPulseMin:5,lootPulseMax:6,enPulseMin:2,enPulseMax:3,lootShowIndicator:true,lootShowIndicatorBlock:true,enRoamSpeed:1,enSeekSpeed:1,enSway:1,enDamage:8,enSize:1,enHealth:25.6,chRoamSpeed:1,chSeekSpeed:.7,chSway:1,chDamage:10,chSize:1,chHealth:32,chSoldierCount:4,showRings:true,showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showEvadeRing:true,showNavigation:false,showCollision:false,showIndicator:false,showIndicatorBlock:false};
let mapSize=9,hordeCount=10,spawnSeparation=20,enRoamInterval=10,enRoamDistance=20,enRoamDistanceMin=12,enChargeDistance=9,enChargeDelay=2.5,enChargeSpeed=16,chChargeDistance=9,chChargeDelay=2.5,chChargeSpeed=16,lootBoxHealth=BOX_MAX_HEALTH,lootBoxDelay=5,lootDelayMin=5,lootDelayMax=6;
let lootIndicatorSettings={},pulseRanges={};
let ringVisibility={showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showEvadeRing:true};
let soldierSettings={},showRings=true,showNavigation=false,showCollision=false,showIndicator=false,showIndicatorBlock=false,enemyAlertSize=18,enemyAlertWidth=18,enemyAlertHeight=18,enemyAlertText=13,enemyAlertLocked=false,showEnemyAlert=true,indicatorLength=42,indicatorThickness=4,indicatorGlow=1,blobLength=78,indicatorExtent=1,indicatorTiming=2;
// Keep original CH controls bound to the equipped hero. Serialize these
// live controls back to their own slot, preserving Vanguard's legacy keys.
let vanguard,activeHeroId;
function bindHero(settings){
  vanguard=heroValues(settings,1);
  activeHeroId=progress.choice;
  const values=heroValues(settings,activeHeroId);
  for(const [key,value] of Object.entries(values))heroTarget(activeHeroId,key)[key]=value;
}
function heroTarget(id,key){
  if(id===activeHeroId)return Object.prototype.hasOwnProperty.call(soldierSettings,key)?soldierSettings:blueprints;
  return id===1?vanguard:blueprints;
}
function heroField(id,key){
  return id===activeHeroId?key:heroKey(id,key);
}
function rosterPatch(){
  if(activeHeroId===1)return {};
  const patch={...vanguard};
  for(const [key] of attributes)patch[heroKey(activeHeroId,key)]=heroTarget(activeHeroId,key)[key];
  return patch;
}
function applyEditorSettings(settings){
  for(const key of Object.keys(blueprints))blueprints[key]=settings[key];
  for(const side of Object.keys(bodyGradientUniforms))bodyGradientUniforms[side].value=blueprints[side+"BodyGradient"]/100;
  CH_ROAM_RADIUS=settings.chRoam;EN_ROAM_RADIUS=settings.enRoam;CH_ATTACK_RADIUS=settings.attack;EN_DETECTION_RADIUS=settings.detection;
  lootBoxHealth=settings.lootBoxHealth;lootBoxDelay=settings.lootBoxDelay;lootDelayMin=settings.lootDelayMin;lootDelayMax=settings.lootDelayMax;
  mapSize=settings.mapSize;hordeCount=settings.hordeCount;spawnSeparation=settings.spawnSeparation;enRoamInterval=settings.enRoamInterval;enRoamDistance=settings.enRoamDistance;enRoamDistanceMin=settings.enRoamDistanceMin;enChargeDistance=settings.enChargeDistance;enChargeDelay=settings.enChargeDelay;enChargeSpeed=settings.enChargeSpeed;chChargeDistance=settings.chChargeDistance;chChargeDelay=settings.chChargeDelay;chChargeSpeed=settings.chChargeSpeed;
  ringThickness=settings.thickness;cameraZoom=settings.zoom;cameraVerticalOffset=settings.cameraVerticalOffset;hordeHudSize=settings.hordeHudSize;hordeHudOffset=settings.hordeHudOffset;showEnemyHordeHud=settings.showEnemyHordeHud;applyCameraOffset();scene.fog.density=settings.fog;showRings=settings.showRings;showNavigation=settings.showNavigation;showCollision=settings.showCollision;showIndicator=settings.showIndicator;showIndicatorBlock=settings.showIndicatorBlock;enemyAlertSize=settings.enemyAlertSize;enemyAlertWidth=settings.enemyAlertWidth;enemyAlertHeight=settings.enemyAlertHeight;enemyAlertText=settings.enemyAlertText;enemyAlertLocked=settings.enemyAlertLocked;showEnemyAlert=settings.showEnemyAlert;indicatorLength=settings.indicatorLength;indicatorThickness=settings.indicatorThickness;indicatorGlow=settings.indicatorGlow;blobLength=settings.blobLength;indicatorExtent=settings.indicatorExtent;indicatorTiming=settings.indicatorTiming;
  lootIndicatorSettings={lootAlertSize:settings.lootAlertSize,lootAlertWidth:settings.lootAlertWidth,lootAlertHeight:settings.lootAlertHeight,lootAlertText:settings.lootAlertText,lootAlertLocked:settings.lootAlertLocked,lootAlertShow:settings.lootAlertShow,lootIndicatorLength:settings.lootIndicatorLength,lootIndicatorThickness:settings.lootIndicatorThickness,lootIndicatorGlow:settings.lootIndicatorGlow,lootBlobLength:settings.lootBlobLength,lootIndicatorExtent:settings.lootIndicatorExtent,lootIndicatorTiming:settings.lootIndicatorTiming,lootIndicatorInterval:settings.lootIndicatorInterval,lootShowIndicator:settings.lootShowIndicator,lootShowIndicatorBlock:settings.lootShowIndicatorBlock};
  pulseRanges={lootPulseMin:settings.lootPulseMin,lootPulseMax:settings.lootPulseMax,enPulseMin:settings.enPulseMin,enPulseMax:settings.enPulseMax};
  ringVisibility={showRoamRing:settings.showRoamRing,showChRoamRing:settings.showChRoamRing,showEnRoamRing:settings.showEnRoamRing,showAttackRing:settings.showAttackRing,showDetectionRing:settings.showDetectionRing,showEvadeRing:settings.showEvadeRing};
  soldierSettings={enRoamSpeed:settings.enRoamSpeed,enSeekSpeed:settings.enSeekSpeed,enSway:settings.enSway,enSoldierMin:settings.enSoldierMin,enSoldierMax:settings.enSoldierMax,enDamage:settings.enDamage,enSize:settings.enSize,enHealth:settings.enHealth,chRoamSpeed:settings.chRoamSpeed,chSeekSpeed:settings.chSeekSpeed,chSway:settings.chSway,chDamage:settings.chDamage,chSize:settings.chSize,chHealth:settings.chHealth,chSoldierCount:settings.chSoldierCount};
  bindHero(settings);
}
function currentEditorSettings(){
  return {...blueprints,chRoam:CH_ROAM_RADIUS,enRoam:EN_ROAM_RADIUS,attack:CH_ATTACK_RADIUS,detection:EN_DETECTION_RADIUS,thickness:ringThickness,zoom:cameraZoom,cameraVerticalOffset,hordeHudSize,hordeHudOffset,showEnemyHordeHud,fog:scene.fog.density,mapSize,hordeCount,spawnSeparation,enRoamInterval,enRoamDistance,enRoamDistanceMin,enChargeDistance,enChargeDelay,enChargeSpeed,chChargeDistance,chChargeDelay,chChargeSpeed,lootBoxHealth,lootBoxDelay,lootDelayMin,lootDelayMax,showRings,showNavigation,showCollision,showIndicator,showIndicatorBlock,enemyAlertSize,enemyAlertWidth,enemyAlertHeight,enemyAlertText,enemyAlertLocked,showEnemyAlert,indicatorLength,indicatorThickness,indicatorGlow,blobLength,indicatorExtent,indicatorTiming,...lootIndicatorSettings,...pulseRanges,...ringVisibility,...soldierSettings,...rosterPatch()};
}
function loadEditorSettings(saved){
  try{
    const stored=saved&&{...defaultEditorSettings,...saved};
    if(stored){
      if(saved.enHealthColorVersion!==1){stored.enHealthColor=0xe53935;stored.enHealthColorVersion=1}
      for(let i=1;i<=3;i++)if(saved["chHorde"+i+"SecondaryColor"]===undefined)stored["chHorde"+i+"SecondaryColor"]=stored["chHorde"+i+"Color"];
      if(saved.enemyAlertWidth===undefined&&Number.isFinite(saved.enemyAlertSize)){stored.enemyAlertWidth=saved.enemyAlertSize;stored.enemyAlertHeight=saved.enemyAlertSize;stored.enemyAlertText=Math.max(6,Math.round(saved.enemyAlertSize*.72))}
      if(saved.lootAlertWidth===undefined&&Number.isFinite(saved.lootAlertSize)){stored.lootAlertWidth=saved.lootAlertSize;stored.lootAlertHeight=saved.lootAlertSize;stored.lootAlertText=Math.max(6,Math.round(saved.lootAlertSize*.72))}
      if(saved.tallHealth===undefined)stored.tallHealth=stored.lootBoxHealth;
      if(Number.isInteger(stored.healthCount))stored.healthCount=Math.min(10,stored.healthCount);
      // Older bombs used the detection radius for damage too.
      if(saved.bombBlastRadius===undefined)stored.bombBlastRadius=stored.bombRadius;
      if(Number.isFinite(saved.healFillTime)&&saved.healFillTime<4)stored.healFillTime=4.5;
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
    const bounds={...heroBounds,floorColor:[0,0xffffff],gridColor:[0,0xffffff],...trailBounds,...Object.fromEntries([...Object.keys(chExtraColourDefaults),...Object.keys(enColourDefaults)].map(key=>[key,[0,0xffffff]])),chHorde1SecondaryColor:[0,16777215],chHorde2SecondaryColor:[0,16777215],chHorde3SecondaryColor:[0,16777215],chHorde1Color:[0,16777215],chHorde2Color:[0,16777215],chHorde3Color:[0,16777215],chBodyGradient:[0,100],enBodyGradient:[0,100],squareBodyGradient:[0,100],tallBodyGradient:[0,100],originalBodyGradient:[0,100],crateBodyGradient:[0,100],...Object.fromEntries(Object.keys(bodyEffectDefaults).map(key=>[key,key.endsWith("Color")?[0,0xffffff]:key.endsWith("Duration")?[.1,30]:[0,3]])),lootChargeSpeed:[4,30],energyBoost:[1,3],energyDuration:[1,180],energyRadius:[.25,6],energyCount:[0,10],energyDelayMin:[0,59],energyDelayMax:[1,60],lootAlertWidth:[6,96],lootAlertHeight:[6,96],lootAlertText:[6,69],lootAlertSize:[10,48],enemyAlertWidth:[6,96],enemyAlertHeight:[6,96],enemyAlertText:[6,69],enemyAlertSize:[10,48],hordeHudSize:[.7,2],hordeHudOffset:[-100,100],...bombBounds,...coinBounds,...transformBounds,...animationBounds,tallHealth:[1,200],squareCount:[0,12],tallCount:[0,12],crateCount:[0,12],shieldAmount:[1,100],shieldCount:[0,10],invincibleDuration:[1,60],invincibleSpeed:[1,3],invincibleCount:[0,10],invincibleRadius:[.25,6],invincibleLiquidColor:[0,16777215],invincibleLiquidGlow:[0,5],healthAuraIntensity:[0,2],healthAuraSize:[.5,3],shieldAuraIntensity:[0,2],shieldAuraSize:[.5,3],invincibleAuraIntensity:[0,2],invincibleAuraSize:[.5,3],healthLiquidGlow:[0,5],shieldLiquidGlow:[0,5],healthLiquidColor:[0,16777215],shieldLiquidColor:[0,16777215],chHealthColor:[0,16777215],enHealthColor:[0,16777215],enHealthColorVersion:[1,1],chShieldColor:[0,16777215],enShieldColor:[0,16777215],healAmount:[1,100],healFillDelay:[0,1],healFillTime:[.1,6],healthDelayColor:[0,16777215],chHealthBarSize:[.5,4],enHealthBarSize:[.5,4],chHealthBarOffset:[-.5,2],enHealthBarOffset:[-.5,2],squareHealthBarSize:[.5,4],tallHealthBarSize:[.5,4],pickupRadius:[.75,6],healthCount:[0,10],healthDelayMin:[0,59],healthDelayMax:[1,60],chRoam:[1,10.5],enRoam:[1,10.5],attack:[3.6,24],detection:[8.1,20],thickness:[.02,.2],zoom:[.35,1.5],cameraVerticalOffset:[-.3,.3],fog:[0,.05],mapSize:[5,21],hordeCount:[1,12],spawnSeparation:[0,50],enRoamInterval:[1,60],enRoamDistance:[2,50],enRoamDistanceMin:[1,49],enChargeDistance:[1,10],enChargeDelay:[0,10],enChargeSpeed:[4,30],chChargeDistance:[1,10],chChargeDelay:[0,10],chChargeSpeed:[4,30],lootBoxHealth:[1,200],lootBoxDelay:[0,60],lootDelayMin:[0,59],lootDelayMax:[1,60],indicatorLength:[10,120],indicatorThickness:[1,12],indicatorGlow:[0,5],blobLength:[1,300],indicatorExtent:[.1,4],indicatorTiming:[.5,6],lootIndicatorLength:[10,120],lootIndicatorThickness:[1,12],lootIndicatorGlow:[0,5],lootBlobLength:[1,300],lootIndicatorExtent:[.1,4],lootIndicatorTiming:[.5,6],lootIndicatorInterval:[1,10],lootPulseMin:[1,10],lootPulseMax:[1,10],enPulseMin:[1,10],enPulseMax:[1,10],enRoamSpeed:[.25,3],enSeekSpeed:[.25,3],enSway:[0,2],...coinBounds,enSoldierMin:[0,20],enSoldierMax:[0,20],enDamage:[1,30],enSize:[.5,2],enHealth:[1,100],chRoamSpeed:[.25,3],chSeekSpeed:[.25,3],chSway:[0,2],chDamage:[1,30],chSize:[.5,2],chHealth:[1,100],chSoldierCount:[1,40]};
    if(!stored||typeof stored.showRings!=="boolean"||["showRoamRing","showChRoamRing","showEnRoamRing","showAttackRing","showDetectionRing","showEvadeRing"].some(key=>typeof stored[key]!=="boolean")||typeof stored.showNavigation!=="boolean"||typeof stored.showCollision!=="boolean"||typeof stored.showIndicator!=="boolean"||typeof stored.showIndicatorBlock!=="boolean"||typeof stored.lootShowIndicator!=="boolean"||typeof stored.lootShowIndicatorBlock!=="boolean"||!Object.entries(bounds).every(([key,[min,max]])=>typeof stored[key]==="number"&&Number.isFinite(stored[key])&&stored[key]>=min&&stored[key]<=max))return null;
    if(stored.enRoamDistanceMin>=stored.enRoamDistance)stored.enRoamDistanceMin=stored.enRoamDistance-1;
    for(const type of ["health","bomb","energy"]){
      const min=type+"DelayMin",max=type+"DelayMax";
      if(stored[min]>=stored[max])stored[max]=stored[min]+1;
    }
    if(stored.lootDelayMin>=stored.lootDelayMax){stored.lootDelayMax=Math.min(60,stored.lootDelayMin+1);stored.lootDelayMin=Math.min(stored.lootDelayMin,stored.lootDelayMax-1)}
    for(const type of ["loot","en"]){
      const min=type+"PulseMin",max=type+"PulseMax";
      if(stored[min]>=stored[max]){stored[max]=Math.min(10,stored[min]+1);stored[min]=Math.min(stored[min],stored[max]-1)}
    }
    if(!Number.isInteger(stored.roundSeconds)||heroes.some(h=>!Number.isInteger(stored[heroKey(h.id,"chSoldierCount")])))return null;
    stored.bombBlastRadius=Math.max(stored.bombRadius,stored.bombBlastRadius);
    const blueprintFlags={chPermanentOutline:stored.chPermanentOutline===true,enPermanentOutline:stored.enPermanentOutline===true,...Object.fromEntries(Object.keys(rotationLockDefaults).map(key=>[key,stored[key]===true])),energyFloatOnly:stored.energyFloatOnly===true,bombFloatOnly:stored.bombFloatOnly===true,energyLocked:stored.energyLocked===true,lootAlertLocked:stored.lootAlertLocked===true,lootAlertShow:stored.lootAlertShow!==false,enemyAlertLocked:stored.enemyAlertLocked===true,showEnemyAlert:stored.showEnemyAlert!==false,showEnemyHordeHud:stored.showEnemyHordeHud!==false,coinShowRanges:stored.coinShowRanges===true,healthFloatOnly:stored.healthFloatOnly===true,bombDebugRings:typeof stored.bombDebugRings==="boolean"?stored.bombDebugRings:bombDefaults.bombDebugRings};
    for(const side of ["ch","en"])for(const field of trailSwitches){
      const key=side+"Trail"+field;
      blueprintFlags[key]=stored[key]!==false;
    }
    for(const type of blueprintTypes){
      const key=type+"Animation";
      blueprintFlags[key]=typeof stored[key]==="boolean"?stored[key]:animationDefaults[key];
      blueprintFlags[type+"Locked"]=stored[type+"Locked"]===true;
    }
    return {...blueprintFlags,...Object.fromEntries(Object.keys(bounds).map(key=>[key,stored[key]])),showRings:stored.showRings,showRoamRing:stored.showRoamRing,showChRoamRing:stored.showChRoamRing,showEnRoamRing:stored.showEnRoamRing,showAttackRing:stored.showAttackRing,showDetectionRing:stored.showDetectionRing,showEvadeRing:stored.showEvadeRing,showNavigation:stored.showNavigation,showCollision:stored.showCollision,showIndicator:stored.showIndicator,showIndicatorBlock:stored.showIndicatorBlock,lootShowIndicator:stored.lootShowIndicator,lootShowIndicatorBlock:stored.lootShowIndicatorBlock};
  }catch{return null}
}
const levelKeys=new Set([...document.querySelectorAll("[data-model-key]")].map(el=>el.dataset.modelKey));
const checkLevel=data=>{
  const settings={...heroDefaults,...floorDefaults,lootChargeSpeed:7,enHealthColorVersion:0,...trailDefaults,...chExtraColourDefaults,...enColourDefaults,chPermanentOutline:false,enPermanentOutline:false,chHorde1Color:0xffffff,chHorde2Color:0xffffff,chHorde3Color:0xffffff,...data.settings};
  for(let i=1;i<=3;i++)if(settings["chHorde"+i+"SecondaryColor"]===undefined)settings["chHorde"+i+"SecondaryColor"]=settings["chHorde"+i+"Color"];
  return validateLevel({...data,settings},levelKeys,loadEditorSettings);
};
// Level and soldier files have built-in fallbacks. Don't hold the menu
// indefinitely when a mobile connection stalls during a response.
async function startupAsset(load){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),6000);
  try{return await load(controller.signal)}
  finally{clearTimeout(timer)}
}
let localLevel={},bundledLevel=null,levelScene=null;
try{localLevel=readLocalLevel(localStorage)}catch{console.warn("Browser storage unavailable")}
if(localLevel.scene){
  try{
    const scene=JSON.parse(localLevel.scene);
    if(validScene(scene))levelScene=scene;
  }catch{console.warn("Ignoring unreadable saved scene")}
}
if(!localLevel.settings||!localLevel.models||!levelScene){
  try{bundledLevel=await startupAsset(signal=>defaultLevel(checkLevel,signal))}
  catch(error){console.warn("Could not open level",error)}
  levelScene??=bundledLevel?.scene;
}
let savedEditorSettings;
try{savedEditorSettings??=loadEditorSettings(JSON.parse(localLevel.settings||"null"))}catch{}
savedEditorSettings??=bundledLevel?.settings??{...defaultEditorSettings};
if(levelScene){skyLight.intensity=levelScene.sky;sun.intensity=levelScene.sun}
applyEditorSettings(savedEditorSettings);
initHordeMenu(savedEditorSettings,startMultiplayer);
const STARTING_POSITION=levelScene?new THREE.Vector3(levelScene.player.x,GROUND_Y,levelScene.player.z):pointOnCircle(new THREE.Vector3(),Math.random()*Math.PI*2,Math.sqrt(Math.random())*7);
let followers=[],enemyUnits=[],enemyHordes=[];
const particles=[];
const MAX_ACTIVE_PARTICLES=180;
let totalTime = 0, shake = 0, reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches, audioOn = false;
let selectedRegion = 2, chKills = 0, pendingHordes = 0, waveNumber = 0, hordeRetryAt = 0;
let companyCount=1,emptyArmyByChoice=false;
let selectedCompanyId=null,commandHoverCell=null,lastCommandCompanyId=0;
const companyAnchors=new Map(),COMMAND_CELL=3.6,COMMAND_GRID_OFFSET=1.8,COMMAND_GRID_RADIUS=6;
const padPrev = new Set();
const sounds = {
  music: Object.assign(new Audio(), { preload:"none",src:"./assets/battle_music.m4a",loop:true,volume:.16,muted:true }),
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
function paintGrid(canvas){
  const size=canvas.width;
  const ctx=canvas.getContext("2d"),step=size/ENVIRONMENT.gridCells;
  ctx.fillStyle=`#${blueprints.floorColor.toString(16).padStart(6,"0")}`;ctx.fillRect(0,0,size,size);
  ctx.strokeStyle=`#${blueprints.gridColor.toString(16).padStart(6,"0")}`;ctx.lineWidth=2;
  for(let i=0;i<ENVIRONMENT.gridCells;i++){
    const p=Math.round(i*step)+.5;
    ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,size);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(size,p);ctx.stroke();
  }
  canvas.dataset.palette=blueprints.floorColor+":"+blueprints.gridColor;
}
function makeGridGroundMaterial(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=1024;
  paintGrid(canvas);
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
function setWidgetFill(mesh,ratio,width,height,start=0){
  const end=THREE.MathUtils.clamp(ratio,0,1),from=THREE.MathUtils.clamp(start,0,end),length=end-from;
  mesh.scale.set(width*length,height,1);mesh.position.x=width*(from+length*.5-.5);
}
const shieldFlashWhite=new THREE.Color(0xffffff);
const soldierBarGeometry=new THREE.PlaneGeometry(1,1);
function makeActorHealthWidget(unit,commander=false){
  const group=new THREE.Group();
  const layer=(color,width,height,z,order)=>{
    const mesh=new THREE.Mesh(soldierBarGeometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.93,depthTest:false,depthWrite:false}));
    mesh.scale.set(width,height,1);mesh.position.z=z;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh);return mesh;
  };
  const width=commander?.88:.59,height=commander?.06:.055;
  const containerWidth=commander?1:.68,containerHeight=commander?.12:.105;
  const container=layer(0x253033,containerWidth,containerHeight,0,33);
  const lag=layer(0xffe0aa,width,height,.01,34),main=layer(unit.userData.faction==="enemy"?blueprints.enHealthColor:0x35c9c2,width,height,.02,35);
  const shieldContainer=layer(0x253033,containerWidth,containerHeight,0,33),shieldMain=layer(0x9b7bff,width,height,.02,35);
  group.position.y=commander?1.52:1.42;group.visible=commander;unit.add(group);
  group.userData={current:unit.userData.hp,lagHealth:unit.userData.hp,hold:0,visibleTimer:0,container,baseContainerWidth:containerWidth,baseContainerHeight:containerHeight,main,lag,width,height,baseWidth:width,baseHeight:height,shieldContainer,shieldMain,alwaysVisible:commander};
  unit.userData.healthWidget=group;
}
function showActorHealth(unit,previousHealth){
  const data=unit.userData.healthWidget?.userData;if(!data)return;
  if(data.heal)data.heal.fill=null;
  data.current=Math.max(0,unit.userData.hp);data.lagHealth=Math.max(data.lagHealth,previousHealth);
  data.hold=unit.userData.interactable?.12:.24;data.visibleTimer=data.alwaysVisible?Infinity:1.6;
  if(unit.userData.faction==="player"||unit.userData.horde)data.main.material.color.setHex(blueprints[unit.userData.faction==="player"?"chHealthColor":"enHealthColor"]);
  if(data.heal)data.heal.base.copy(data.main.material.color);
  unit.userData.healthWidget.visible=true;
}
function updateActorHealthWidgets(dt){
  for(const unit of [...followers,...enemyUnits,...placedModels.filter(model=>model.userData.interactable)]){
    const widget=unit.userData.healthWidget,data=widget?.userData;if(!data)continue;
    const healing=data.heal&&updateHealingGlow(unit,totalTime,reducedMotion);
    if(!unit.userData.alive){widget.visible=false;continue}
    data.current=Math.max(0,unit.userData.hp);
    const shown=healing&&!reducedMotion?displayedHealth(data,totalTime):data.current;
    const rate=unit.userData.interactable?Math.max(45,unit.userData.maxHp*3):45;
    const state=advanceLaggingHealthBar({current:shown,lag:data.lagHealth,hold:data.hold,visibleTimer:data.visibleTimer,dt,rate});
    data.lagHealth=state.lag;data.hold=state.hold;data.visibleTimer=state.visibleTimer;
    const shield=Math.max(0,unit.userData.shield??0);
    widget.visible=data.alwaysVisible||data.current<unit.userData.maxHp||!!healing||shield>0;
    const max=Math.max(1,unit.userData.maxHp);
    const sizeKey=unit.userData.healthBarSizeKey;
    const multiplier=sizeKey?(blueprints[sizeKey]??1):1;
    data.width=data.baseWidth*multiplier;data.height=data.baseHeight*multiplier;
    data.container.scale.set(data.baseContainerWidth*multiplier,data.baseContainerHeight*multiplier,1);
    data.lag.material.color.setHex(blueprints.healthDelayColor);
    const healFill=healing?data.heal?.fill:null;
    if(healFill&&data.current===healFill.target)setWidgetFill(data.lag,data.current/max,data.width,data.height,shown/max);
    else setWidgetFill(data.lag,state.lag/max,data.width,data.height);
    setWidgetFill(data.main,shown/max,data.width,data.height);
    data.shieldContainer.visible=data.shieldMain.visible=shield>0;
    data.shieldContainer.scale.set(data.baseContainerWidth*multiplier,data.baseContainerHeight*multiplier,1);
    data.shieldContainer.position.y=data.shieldMain.position.y=-data.baseContainerHeight*multiplier;
    setWidgetFill(data.shieldMain,shield/max,data.width,data.height);
    if(unit.userData.faction==="player"||unit.userData.horde){if(!healing)data.main.material.color.setHex(blueprints[unit.userData.faction==="player"?"chHealthColor":"enHealthColor"]);data.shieldMain.material.color.setHex(blueprints[unit.userData.faction==="player"?"chShieldColor":"enShieldColor"]);
      if(shield>0&&!reducedMotion)data.shieldMain.material.color.lerp(shieldFlashWhite,bodyEffectPulse(totalTime,unit.userData.shieldPickupAt,3)*.35)}
    const visual=unit.children.find(child=>child.userData.characterVisual);
    if(visual){
      const base=visual.userData.basePosition;
      widget.position.set(visual.position.x-(base?.x??0),(data.alwaysVisible?1.52:1.42)+visual.position.y-(base?.y??0)+(blueprints[unit.userData.faction==="player"?"chHealthBarOffset":"enHealthBarOffset"]??0),visual.position.z-(base?.z??0));
    }
    widget.quaternion.copy(unit.quaternion).invert().multiply(camera.quaternion);
  }
}


const importedModelUrls=[],importedModels=new Map(),placedModels=[];
let hoveredLoot=null,hoveredEnemy=null;
let lootModelsReady=false,missingPlacements=0;
const spawnStates=[
  {key:SQUARE_KEY,setting:"squareCount"},
  {key:TALL_KEY,setting:"tallCount"},
  {key:CRATE_KEY,setting:"crateCount"},
  {key:HEALTH_KEY,setting:"healthCount",delay:"health"},
  {key:SHIELD_KEY,setting:"shieldCount",delay:"health"},
  {key:INVINCIBLE_KEY,setting:"invincibleCount",delay:"health"},
  {key:ENERGY_KEY,setting:"energyCount",delay:"energy"},
  {key:BOMB_KEY,setting:"bombCount",delay:"bomb"}
].map(spec=>({...spec,queue:[],busy:false,retryAt:0}));
let obstacleRevision=0;
const NAV_CLEARANCE=.05;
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
const blueprintLists=new Map([[BOMB_KEY,"bomb-model-list"],[HEALTH_KEY,"health-model-list"],[SHIELD_KEY,"shield-model-list"],[INVINCIBLE_KEY,"invincible-model-list"],[ENERGY_KEY,"energy-model-list"],[SQUARE_KEY,"square-model-list"],[TALL_KEY,"tall-model-list"],[CRATE_KEY,"crate-model-list"],[COIN_KEY,"coin-model-list"]]);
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
const levelReady=loadImportedModels();

const MODEL_SPECS = {
  playerServant: ["./Models/CH_Servant.glb", 1.22],
  enemyServant: ["./Models/Enemy_Servant.glb", 1.22]
};
const modelTemplates = {};
const gltfLoader = new GLTFLoader();
function loadCharacterModel([url, targetHeight]) {
  return startupAsset(async signal=>{
    const response=await fetch(url,{signal});
    if(!response.ok)throw new Error("Could not load "+url);
    return gltfLoader.parseAsync(await response.arrayBuffer(),new URL(".",new URL(url,document.baseURI)).href);
  }).then(({ scene: model }) => {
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
  catch(error){
    console.warn("Model fallback active for "+key,error);
    const body=new THREE.Mesh(new THREE.BoxGeometry(.42,1.22,.38),mats.warrior);
    body.position.y=.61;
    body.castShadow=true;
    modelTemplates[key]=new THREE.Group().add(body);
  }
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
  prepareBodyGradient(visual,bodyGradientUniforms[character.userData.faction==="player"?"ch":"en"]);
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
function syncBombDebugRings(data){
  const thickness=blueprints.bombRingThickness;
  for(const [ring,radius] of [[data.bombRing,blueprints.bombRadius],[data.blastRing,blueprints.bombBlastRadius],[data.detectionPulse,blueprints.bombRadius]]){
    const key=radius+":"+thickness;
    if(ring.userData.geometryKey!==key){
      ring.geometry.dispose();ring.geometry=new THREE.RingGeometry(Math.max(0,radius-thickness)/radius,1,96);ring.userData.geometryKey=key;
    }
    ring.scale.setScalar(radius);
  }
}
function applyBlueprintSettings(model){
  const data=model.userData;
  const changed=applyModelTransform(model,blueprints);
  if(data.bombRing)syncBombDebugRings(data);
  if(!data.interactable)return;
  const hp=boxHealth(data.placedModelKey);
  if(changed){
    const size=data.visualSize;
    data.obstacle={halfX:size.x/2,halfZ:size.z/2,height:size.y};
    data.collisionDebug.box.min.set(-size.x/2,0,-size.z/2);data.collisionDebug.box.max.set(size.x/2,size.y,size.z/2);
    data.navigationDebug.geometry.dispose();data.navigationDebug.geometry=new THREE.PlaneGeometry(size.x+NAV_CLEARANCE*2,size.z+NAV_CLEARANCE*2);
    data.healthWidget.position.y=size.y+.2;obstacleRevision++;
  }
  if(data.maxHp!==hp){
    const ratio=data.hp/Math.max(1,data.maxHp);data.maxHp=hp;data.hp=Math.min(data.maxHp,Math.max(0,ratio*data.maxHp));
    const bar=data.healthWidget.userData;bar.current=data.hp;bar.lagHealth=data.hp;data.healthWidget.visible=bar.alwaysVisible||data.hp<data.maxHp;
  }
}
const lootStrikeVisualBounds=new THREE.Box3(),lootStrikeTargetBounds=new THREE.Box3();
for(const side of ["ch","en"])$("editor-"+side+"-permanent-outline").addEventListener("change",event=>{
  blueprints[side+"PermanentOutline"]=event.target.checked;
});
const trailControls=[];
for(const side of ["ch","en"])for(const field of [...trailSwitches,...Object.keys(trailRanges)]){
  const key=side+"Trail"+field,id="editor-"+side+"-trail-"+field.toLowerCase();
  const input=$(id),range=trailRanges[field];
  function sync(){
    if(range){
      input.value=blueprints[key];
      $(id+"-value").textContent=blueprints[key]+range[3];
    }else input.checked=blueprints[key];
  }
  input.addEventListener(range?"input":"change",()=>{
    blueprints[key]=range?Number(input.value):input.checked;
    sync();
  });
  trailControls.push(sync);
}
let editorEffectPreview=null,editorEffectPreviewStarted=0,editorPreviewClock=0;
function refreshEffectPreview(now){
  let next=null;
  if(mode==="editor"){
    for(const section of document.querySelectorAll("[data-body-effect]")){
      let visible=true;
      for(let parent=section;parent;parent=parent.parentElement){
        if(parent.tagName==="DETAILS"&&!parent.open){visible=false;break}
      }
      if(visible){next=section.dataset.bodyEffect;break}
    }
  }
  if(next!==editorEffectPreview){editorEffectPreview=next;editorEffectPreviewStarted=now}
  editorPreviewClock=now;
}
function previewEffectStrength(prefix){
  const duration=Math.max(.1,blueprints[prefix+"BodyDuration"]??1);
  const elapsed=Math.max(0,editorPreviewClock-editorEffectPreviewStarted)%(duration+.4);
  return bodyEffectPulse(elapsed,0,duration);
}
function bodyEffectsFor(actor){
  const player=actor.userData.faction==="player",prefix=player?"ch":"en";
  const setting=name=>({color:blueprints[prefix+name+"BodyColor"],intensity:blueprints[prefix+name+"BodyIntensity"],glow:blueprints[prefix+name+"BodyGlow"],duration:blueprints[prefix+name+"BodyDuration"]});
  const owner=pickupEffectOwner(actor,playerPickupEffects);
  const previewKind=editorEffectPreview?.startsWith(prefix)?editorEffectPreview.slice(prefix.length):null;
  const preview=previewKind?{config:setting(previewKind),amount:.35*previewEffectStrength(editorEffectPreview)}:null;
  return {permanentOutline:blueprints[prefix+"PermanentOutline"]===true,click:player?setting("Click"):undefined,damage:setting("Damage"),health:setting("Health"),drink:setting("Drink"),drinkAt:owner?.energyPickupAt,preview,drinkActive:totalTime<(owner?.energyUntil??0),invincible:setting("Invincible"),invincibleActive:totalTime<(owner?.invincibleUntil??0)};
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
    const moving=(actor.userData.velocity?.lengthSq()??0)>.025;
    const player=actor.userData.faction==="player";
    const swayTarget=moving&&!reducedMotion?(player?soldierSettings.chSway:soldierSettings.enSway):0;
    actor.userData.travelSway=(actor.userData.travelSway??0)+(swayTarget-(actor.userData.travelSway??0))*(1-Math.exp(-4*dt));
    const phase=totalTime*(1.4+(actor.id%5)*.13)+actor.id*2.17;
    visual.position.x+=(Math.sin(phase)+.35*Math.sin(phase*.57+actor.id))*.375*actor.userData.travelSway;
    const size=actor.userData.faction==="player"?soldierSettings.chSize:soldierSettings.enSize;
    visual.scale.set(baseScale.x*pose.scaleX*size,baseScale.y*pose.scaleY*size,baseScale.z*pose.scaleZ*size);
    const target=actor.userData.lootStrikeTarget;
    if(target&&actor.userData.attackAnim>0&&target.userData.alive&&target.userData.obstacle){
      const obstacle=target.userData.obstacle;
      lootStrikeTargetBounds.min.set(target.position.x-obstacle.halfX,GROUND_Y,target.position.z-obstacle.halfZ);
      lootStrikeTargetBounds.max.set(target.position.x+obstacle.halfX,GROUND_Y+obstacle.height,target.position.z+obstacle.halfZ);
      const animatedPosition=visual.position.clone();
      visual.updateWorldMatrix(true,true);
      if(lootStrikeVisualBounds.setFromObject(visual).intersectsBox(lootStrikeTargetBounds)){
        let low=0,high=1;
        visual.position.copy(basePosition);visual.updateWorldMatrix(true,true);
        if(!lootStrikeVisualBounds.setFromObject(visual).intersectsBox(lootStrikeTargetBounds)){
          for(let i=0;i<7;i++){
            const mid=(low+high)/2;
            visual.position.lerpVectors(basePosition,animatedPosition,mid);visual.updateWorldMatrix(true,true);
            if(lootStrikeVisualBounds.setFromObject(visual).intersectsBox(lootStrikeTargetBounds))high=mid;else low=mid;
          }
          visual.position.lerpVectors(basePosition,animatedPosition,low);
        }
      }
    }else if(target)actor.userData.lootStrikeTarget=null;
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
  for(const model of placedModels)if(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.energyPickup||model.userData.placedModelKey===BOMB_KEY)retainGround(model);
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
const destinationMarkers=new Map(),floorCellSize=TILE_SIZE/ENVIRONMENT.gridCells;
const destinationGeometry=new THREE.PlaneGeometry(floorCellSize-.04,floorCellSize-.04);
destinationGeometry.rotateX(-Math.PI/2);
function clearDestinationMarker(id){
  const marker=destinationMarkers.get(id);
  if(marker){battle.remove(marker);marker.material.dispose();destinationMarkers.delete(id)}
}
function showDestinationMarker(id,point){
  clearDestinationMarker(id);
  const material=new THREE.MeshBasicMaterial({color:0x66f2bc,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide});
  const marker=new THREE.Mesh(destinationGeometry,material);
  marker.position.set((Math.floor(point.x/floorCellSize)+.5)*floorCellSize,.035,(Math.floor(point.z/floorCellSize)+.5)*floorCellSize);
  marker.renderOrder=40;marker.raycast=()=>{};marker.userData.destination=point.clone();
  destinationMarkers.set(id,marker);battle.add(marker);
}
function updateDestinationMarkers(){
  for(const [id,marker] of destinationMarkers){
    const members=livingCompanyMembers(id);
    if(!members.length||companyCenter(id).distanceToSquared(marker.userData.destination)<=floorCellSize*floorCellSize){clearDestinationMarker(id);continue}
    marker.material.opacity=.25+.42*(.5+.5*Math.sin(totalTime*6));
  }
}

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
    anchor.forward=new THREE.Vector3(0,0,-1);anchor.moving=false;anchor.commandTargetHorde=null;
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
  clearCommandGrid();commandGrid.visible=false;return;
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
  selectedCompanyId=companyId;lastCommandCompanyId=companyId;commandHoverCell=null;refreshCommandGrid();updateDivideControl();synthTone(410,.12,"sine",.018);
}
function issueCompanyOrder(point,pickup=false,direct=false){
  if(selectedCompanyId===null)return false;
  const lootOrder=!!companyAnchors.get(selectedCompanyId)?.lootTarget?.userData.alive;
  const cell=lootOrder||pickup||direct?{x:point.x,z:point.z}:snapTacticalCell(point,COMMAND_CELL,COMMAND_GRID_OFFSET);
  const action=lootOrder||pickup||direct?"move":tacticalCellAction({inRange:tacticalCellInRange(cell),occupied:isTacticalCellBlocked(cell)});
  if(action==="reject"){commandHoverCell=cell;refreshCommandGrid();return true}
  if(action==="cancel"){
    clearTacticalSelection();synthTone(220,.1,"sine",.014);return true;
  }
  const companyId=selectedCompanyId,anchor=ensureCompanyAnchor(companyId);
  const members=livingCompanyMembers(companyId);
  clearLootAssignment(anchor,members);anchor.commandTargetHorde=null;
  const startCenter=companyCenter(companyId);
  if(direct&&!pickup)showDestinationMarker(companyId,new THREE.Vector3(cell.x,GROUND_Y,cell.z));
  else clearDestinationMarker(companyId);
  const collector=pickup?(nearestInjured(members,point)??members.reduce((best,unit)=>!best||unit.position.distanceToSquared(point)<best.position.distanceToSquared(point)?unit:best,null)):null;
  const direction=new THREE.Vector3(cell.x,GROUND_Y,cell.z).sub(startCenter).setY(0);
  if(direction.lengthSq()>.001)anchor.forward.copy(direction.normalize());
  anchor.position.set(cell.x,GROUND_Y,cell.z);anchor.moving=true;
  for(const member of livingCompanyMembers(companyId)){
    const foe=member.userData.lockedTarget;
    if(foe?.userData.lockedTarget===member)resetDuel(foe);
    resetDuel(member);
    if(member.userData.charge){member.userData.charge=null;anchor.chargeCooldown=chChargeDelay}
    member.userData.roamTarget=null;
    if(lootOrder)member.userData.velocity.set(0,0,0);
    const offset=lootOrder?new THREE.Vector3():member.position.clone().sub(startCenter).setY(0);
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
  clearDestinationMarker(selectedCompanyId);
  target.userData.clickEffectAt=totalTime;
  anchor.lootRoamCenter=companyCenter(selectedCompanyId).clone();
  anchor.commandTargetHorde=null;anchor.lootTarget=target;anchor.lootTeamTarget=null;anchor.lootTeam=[];anchor.position.copy(target.position);anchor.moving=true;
  for(const soldier of livingCompanyMembers(selectedCompanyId)){
    soldier.userData.roamTarget=null;soldier.userData.orderOffset=null;
    soldier.userData.orderPending=true;soldier.userData.lootAttackCooldown=0;soldier.userData.lootSlam=null;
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
  g.userData={faction,carriedCoins:0,hp:maxHp,maxHp,attack,alive:true,companyId:0,collisionHalf:actorCollisionProfile("soldier"),velocity:new THREE.Vector3(),hitPulse:0,attackAnim:0,damageAnim:0};
  if(!player){g.userData.hordeColor=hordeColor;tintCharacter(g,hordeColor)}
  const half=g.userData.collisionHalf;
  const outline=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-half.x,0,-half.z),new THREE.Vector3(half.x,1.22,half.z)),0xffbd4a);
  outline.material.depthTest=false;outline.visible=false;outline.renderOrder=49;outline.raycast=()=>{};g.add(outline);g.userData.collisionDebug=outline;
  prepareDamageVisual(g);makeActorHealthWidget(g,false);g.userData.healthBarSizeKey=faction==="player"?"chHealthBarSize":"enHealthBarSize";return g;
}
resetPlayerArmyAfterDefeat();

function pointOnCircle(center,angle,radius){
  return new THREE.Vector3(center.x+Math.cos(angle)*radius,GROUND_Y,center.z+Math.sin(angle)*radius);
}
function makeHordeAnchor(position,roamRadius,range,color,enemy=false){
  const makeRing=(radius,opacity)=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(Math.max(0,1-ringThickness/radius),1,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;
    ring.visible=false;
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
  visible=visible&&mode!=="title";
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
function spawnPendingHordes(initial=[]){
  pendingHordes=Math.max(0,hordeCount-enemyHordes.length);
  if(!pendingHordes||activeEncounter.done||totalTime<hordeRetryAt)return;
  const positions=enemyHordes.map(horde=>hordeCenter(horde.soldiers.filter(soldier=>soldier.userData.alive),horde.position));
  while(pendingHordes>0){
    const spawn=initial.shift()??offscreenWaveSpawn(rand()*Math.PI*2,positions);
    if(!spawn){hordeRetryAt=totalTime+.5;break}
    positions.push(spawn);
    const center=new THREE.Vector3(spawn.x,GROUND_Y,spawn.z);
    const faction=++waveNumber%2?FACTION.CORAL:FACTION.AMBER;
    const usedSlots=new Set(enemyHordes.map(horde=>horde.colourSlot));
    const colourSlot=Array.from({length:8},(_,i)=>i+1).find(i=>!usedSlots.has(i))??((waveNumber-1)%8+1);
    const hordeColor=blueprints["enHorde"+colourSlot+"Color"];
    const soldierCount=soldierSettings.enSoldierMin+Math.floor(rand()*(soldierSettings.enSoldierMax-soldierSettings.enSoldierMin+1));
    if(soldierCount===0){hordeRetryAt=totalTime+1;break}
    const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,hordeColor,true);horde.color=hordeColor;
    horde.colourSlot=colourSlot;horde.debugId=waveNumber;horde.soldiers=[];horde.roamTimer=enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
    const forward=new THREE.Vector3(0,0,-1);
    for(let i=0;i<soldierCount;i++){
      const soldier=makeUnit(faction,hordeColor);
      soldier.userData.horde=horde;
      soldier.position.copy(formationSlot(i,soldierCount,center,forward));
      horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
    }
    pendingHordes--;
  }
}
function spawnWave(initial){
  clearEnemyHordes();
  activeEncounter={regionId:selectedRegion,done:false};
  pendingHordes=hordeCount;hordeRetryAt=0;
  spawnPendingHordes(initial);
}
gameplayCameraFocus.copy(playerCenter());
camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
camera.updateMatrixWorld(true);
spawnWave(levelScene?.enemies.slice());updateFloorTiles();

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
  for(const soldier of allies)if(soldier.userData.lockedTarget||soldier.userData.charge||isAssignedLootAttacker(companyAnchors.get(soldier.userData.companyId),soldier))availableAllies.delete(soldier);
  for(const soldier of enemies){
    if(soldier.userData.lockedTarget||soldier.userData.charge||soldier.userData.pickupPriority||soldier.userData.horde?.fleeing)availableEnemies.delete(soldier);
  }
  const actors=[...allies,...enemies];
  while(availableAllies.size&&availableEnemies.size){
    let bestAlly,bestEnemy,bestCost=Infinity;
    for(const ally of availableAllies){
      const companyAnchor=companyAnchors.get(ally.userData.companyId);
      if(ally.userData.orderPending&&!companyAnchor?.lootTarget?.userData.alive&&!companyAnchor?.commandTargetHorde)continue;
      const center=ally.userData.rejoining?ally.position:attackCenters.get(ally.userData.companyId);
      if(!center)continue;
      for(const enemy of availableEnemies){
        if(!ally.userData.alive||!enemy.userData.alive)continue;
        if(enemy.userData.horde?.evadedCompany===ally.userData.companyId)continue;
        if(ally.position.distanceToSquared(enemy.position)>CH_ATTACK_RADIUS**2)continue;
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
  const free=enemies.filter(soldier=>!soldier.userData.lockedTarget&&!soldier.userData.charge&&!soldier.userData.pickupPriority&&!soldier.userData.horde?.fleeing);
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
  const hit=damageSoldier(attacker,victim,attacker.userData.attack);
  if(hit&&!reducedMotion)shake=victim.userData.alive ? .07 : .09;
  return hit;
}
function damageSoldier(attacker,victim,amount,pushback=2.25){
  if(isInvincible(victim,playerPickupEffects,totalTime))return false;
  const previousHealth=victim.userData.hp;
  const absorbed=absorbShieldDamage(victim.userData.shield,amount);
  victim.userData.shield=absorbed.shield;victim.userData.hp-=absorbed.healthDamage;
  showActorHealth(victim,previousHealth);
  const knockback=hitKnockback(attacker.position,victim.position,pushback);
  victim.userData.velocity.add(new THREE.Vector3(knockback.x,0,knockback.z));
  burst(victim.position,attacker.userData.faction??"amber"); if(rand()<.22)synthTone(125+rand()*70,.08,"triangle",.018);
  attacker.userData.attackAnim=1;victim.userData.damageAnim=1;victim.userData.hitPulse=1;victim.userData.bodyDamageAt=totalTime;
  if(victim.userData.hp<=0){
    victim.userData.alive=false;victim.userData.velocity?.set(0,0,0);
    if(victim.userData.charge){const chargeHorde=victim.userData.horde??companyAnchors.get(victim.userData.companyId);victim.userData.charge=null;if(chargeHorde)chargeHorde.chargeCooldown=victim.userData.faction==="player"?chChargeDelay:enChargeDelay}
    playSound("death");
    shatterSoldier(victim);
    spawnSoldierCoins(victim.position,victim.userData.carriedCoins);
    victim.userData.carriedCoins=0;
    victim.visible=false;
    if(attacker.userData.faction==="player")chKills++;
    if(attacker.userData.horde?.remote)attacker.userData.horde.kills++;
    if(victim.userData.faction==="player"||attacker.userData.faction==="player")updateStats();
  }
  return true;
}
function attackSpeedMultiplier(unit){
  const rate=unit.userData.faction==="player"?blueprints.chAttackRate:(unit.userData.horde?.stats?.chAttackRate??1);
  return rate*(speedBoostActive(pickupEffectOwner(unit,playerPickupEffects),totalTime,blueprints.energyBoost)?blueprints.energyBoost:1);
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
    ?advanceDuelState({phase:data.duelPhase,timer:data.duelTimer,distance,strikeDistance,strikeRange,dt:dt*attackSpeedMultiplier(unit)})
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
    if(mutual&&valid&&landed&&foe.userData.alive){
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
function reserveParticleSpace(requested,allowSmoke=false){
  let needed=Math.max(0,activeParticleCount()+requested-MAX_ACTIVE_PARTICLES);
  if(!needed)return;
  for(const kind of (allowSmoke?["hit","shatter","smoke"]:["hit","shatter"])){
    for(let i=0;i<particles.length&&needed>0;i++){
      const particle=particles[i];
      if(!particle.visible||particle.userData.kind!==kind)continue;
      if(kind==="hit")particle.visible=false;
      else{
        battle.remove(particle);
        if(!particle.isSprite)particle.geometry?.dispose();
        particle.material?.dispose();
        particles.splice(i--,1);
      }
      needed--;
    }
  }
}
function burst(pos,faction){
  const color=COLORS[faction]||COLORS.player;
  for(let i=0;i<5;i++){if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;let p=particles.find(x=>!x.visible&&x.userData.kind==="hit");if(!p){p=new THREE.Mesh(new THREE.TetrahedronGeometry(.09),mat(color));p.userData.kind="hit";particles.push(p);battle.add(p)}p.material.color.setHex(color);p.position.copy(pos);p.position.y=.8;p.userData.life=.45;p.userData.maxLife=.45;p.userData.vel=new THREE.Vector3((rand()-.5)*2,1+rand()*1.8,(rand()-.5)*2);p.userData.spin=null;p.visible=true}
}
function shatterSoldier(soldier){
  const count=soldierFragmentCount(rand());
  reserveParticleSpace(Math.min(4,count));
  const palette=soldier.userData.faction==="player"
    ? [COLORS.player,COLORS.playerDark,COLORS.warrior]
    : [soldier.userData.hordeColor,soldier.userData.hordeColor,0x343333];
  spawnFragments(soldier.position,palette,count);
  synthTone(105,.16,"triangle",.025);
}
function spawnFragments(position,palette,count,scale=1,random=rand,cubeSize=1,scatterRadius=null){
  for(let i=0;i<count;i++){
    if(!particleBudgetAllows(activeParticleCount(),MAX_ACTIVE_PARTICLES))break;
    const size=(.045+random()*.065)*scale*cubeSize,p=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),mat(palette[i%palette.length],.9));
    const launchHeight=Math.max(size*.5,.45+random()*.5),verticalSpeed=1.35+random()*1.85;
    p.position.copy(position);p.position.y+=launchHeight;
    const angle=random()*Math.PI*2;
    let speed=(.55+random()*1.45)*scale;
    if(scatterRadius!==null){
      const distance=scatterRadius*(.5+random()*.5),gravity=8.5;
      const impactSpeed=Math.sqrt(verticalSpeed*verticalSpeed+2*gravity*Math.max(0,launchHeight-size*.5));
      let flightTime=(verticalSpeed+impactSpeed)/gravity,bounceSpeed=impactSpeed,horizontalDamping=1;
      for(let bounce=0;bounce<2&&bounceSpeed>.45;bounce++){
        bounceSpeed*=.32;horizontalDamping*=.7;flightTime+=horizontalDamping*2*bounceSpeed/gravity;
      }
      speed=distance/flightTime;
    }
    const life=3.2+random();
    p.userData={kind:"shatter",life,maxLife:life,halfSize:size*.5,bounces:0,settled:false,vel:new THREE.Vector3(Math.cos(angle)*speed,verticalSpeed,Math.sin(angle)*speed),spin:new THREE.Vector3((random()-.5)*10,(random()-.5)*10,(random()-.5)*10)};
    p.castShadow=true;particles.push(p);battle.add(p);
  }
}
let bombSmokeTexture=null;
function getBombSmokeTexture(){
  if(bombSmokeTexture)return bombSmokeTexture;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=48;
  const ctx=canvas.getContext("2d");
  const puffs=[
    {x:24,y:27,r:14,a:.40},
    {x:15,y:25,r:9,a:.29},
    {x:33,y:25,r:10,a:.32},
    {x:19,y:16,r:8,a:.27},
    {x:29,y:15,r:9,a:.30},
    {x:11,y:19,r:6,a:.17},
    {x:37,y:19,r:6,a:.19}
  ];
  for(const puff of puffs){
    const gradient=ctx.createRadialGradient(puff.x-puff.r*.18,puff.y-puff.r*.2,puff.r*.08,puff.x,puff.y,puff.r);
    gradient.addColorStop(0,`rgba(112,109,105,${puff.a})`);
    gradient.addColorStop(.5,`rgba(91,89,87,${puff.a*.72})`);
    gradient.addColorStop(1,"rgba(67,67,68,0)");
    ctx.fillStyle=gradient;
    ctx.beginPath();ctx.arc(puff.x,puff.y,puff.r,0,Math.PI*2);ctx.fill();
  }
  bombSmokeTexture=new THREE.CanvasTexture(canvas);
  bombSmokeTexture.colorSpace=THREE.SRGBColorSpace;
  bombSmokeTexture.minFilter=THREE.LinearFilter;
  bombSmokeTexture.magFilter=THREE.LinearFilter;
  bombSmokeTexture.generateMipmaps=false;
  return bombSmokeTexture;
}
function spawnBombEffects(position){
  // Keep cosmetic randomness independent of combat and loot rolls.
  const {bombEffectSize:size,bombSmokeCount,bombSmokeDuration,bombDebrisCount}=blueprints;
  const count=reducedMotion?Math.min(2,bombSmokeCount):bombSmokeCount;
  reserveParticleSpace(Math.min(3,count)+(!reducedMotion?Math.min(3,bombDebrisCount):0),true);
  const reservedDebris=reducedMotion?0:Math.min(3,bombDebrisCount);
  for(let i=0;i<count&&activeParticleCount()<MAX_ACTIVE_PARTICLES-reservedDebris;i++){
    const angle=i*2.4,speed=(reducedMotion?.12:.4+Math.random()*.9)*size;
    const smoke=new THREE.Sprite(new THREE.SpriteMaterial({
      map:getBombSmokeTexture(),color:0xffffff,transparent:true,opacity:1,
      depthWrite:false,fog:false,toneMapped:false
    }));
    smoke.scale.setScalar(.68*size);
    smoke.position.copy(position);smoke.position.y+=.45+(i%5)*.09*size;
    smoke.material.rotation=angle;
    const life=bombSmokeDuration*(.8+Math.random()*.2);
    smoke.userData={kind:"smoke",size,life,maxLife:life,vel:new THREE.Vector3(
      Math.cos(angle)*speed,(reducedMotion?.35:.8+Math.random()*.85)*size,Math.sin(angle)*speed
    ).divideScalar(bombSmokeDuration)};
    particles.push(smoke);battle.add(smoke);
  }
  if(!reducedMotion)spawnFragments(position,[0x19212c,0x486385,0xa5482b],bombDebrisCount,1.65,Math.random,blueprints.bombDebrisSize,blueprints.bombBlastRadius);
}
function updateParticles(dt){
  for(let index=particles.length-1;index>=0;index--){
    const p=particles[index];
    if(!p.visible)continue;
    p.userData.life-=dt;
    if(p.userData.life<=0){
      if(p.userData.kind==="shatter"||p.userData.kind==="smoke"){
        battle.remove(p);p.geometry?.dispose();p.material?.dispose();particles.splice(index,1);
      }else p.visible=false;
      continue;
    }
    if(p.userData.kind==="smoke"){
      const remaining=p.userData.life/p.userData.maxLife;
      p.position.addScaledVector(p.userData.vel,dt);
      p.scale.setScalar(p.userData.size*(.68+.62*(1-remaining*remaining)));
      p.material.opacity=remaining*remaining;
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
  playerPickupEffects.energyUntil=0;playerPickupEffects.invincibleUntil=0;
  companyCount=1;emptyArmyByChoice=false;
  for(const anchor of companyAnchors.values())removeHordeRings(anchor);
  for(const id of [...destinationMarkers.keys()])clearDestinationMarker(id);
  companyAnchors.clear();
  for(const soldier of followers)clearSoldierFeedback(soldier);
  const plan=defeatRosterPlan(followers.length,soldierSettings.chSoldierCount);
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
    unit.userData.shield=0;unit.userData.faction="player";unit.userData.companyId=0;unit.userData.rejoining=false;unit.userData.carriedCoins=0;
    unit.userData.hp=soldierSettings.chHealth;unit.userData.maxHp=soldierSettings.chHealth;unit.userData.attack=soldierSettings.chDamage;
    unit.userData.alive=true;unit.userData.roamTarget=null;unit.userData.orderPending=false;
    unit.userData.velocity.set(0,0,0);
    resetDuel(unit);restoreSoldierPose(unit);prepareDamageVisual(unit);
    if(unit.userData.healthWidget)unit.remove(unit.userData.healthWidget);makeActorHealthWidget(unit,false);
    unit.position.copy(formationSlot(index,soldierSettings.chSoldierCount,center,forward));unit.position.y=GROUND_Y;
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
    if(horde.remote){const {coins,kills}=horde;enemyHordes.splice(index,1);spawnPartner();Object.assign(coop.partner,{coins,kills});continue}
    enemyHordes.splice(index,1);
    pendingHordes++;
  }
  if(activeEncounter.done||emptyArmyByChoice||followers.some(unit=>unit.userData.alive))return;
  const defeatedEncounter=activeEncounter;
  defeatedEncounter.done=true;clearTacticalSelection();
  setTimeout(()=>{
    if(mode==="end"||activeEncounter!==defeatedEncounter)return;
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
  if(soldier.userData.charge)return;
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
  const speedMultiplier=(roaming
    ? (player?soldierSettings.chRoamSpeed:soldierSettings.enRoamSpeed)
    : (player?soldierSettings.chSeekSpeed:(soldier.userData.horde?.stats?.chSeekSpeed??soldierSettings.enSeekSpeed)))*Math.max(totalTime<(pickupEffectOwner(soldier,playerPickupEffects)?.energyUntil??0)?blueprints.energyBoost:1,totalTime<(pickupEffectOwner(soldier,playerPickupEffects)?.invincibleUntil??0)?blueprints.invincibleSpeed:1);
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
    if(soldier.userData.lockedTarget?.userData.alive){soldier.userData.lootSlam=null;moveSoldier(soldier,allies,soldier.position.clone(),0,dt);continue}
    if(soldier.userData.lootSlam?.target!==target)soldier.userData.lootSlam=null;
    if(soldier.userData.lootSlam){updateLootSlam(soldier,target,bounds,allies,dt);continue}
    const approach=boxApproach(soldier.position,bounds),slot=anchor.lootSlots.get(soldier);
    const distanceToSlot=Math.hypot(soldier.position.x-slot.x,soldier.position.z-slot.z);
    const approaching=approach.distance>.8;
    if(soldier.userData.faction==="player")soldier.userData.orderPending=approaching;
    else soldier.userData.hordeTravel=approaching;
    if(approaching){
      moveSoldier(soldier,allies,new THREE.Vector3(slot.x,GROUND_Y,slot.z),2.65,dt);
      continue;
    }
    soldier.userData.lootSlam={target,phase:"retreat",seed:soldier.id,cycle:0};
    updateLootSlam(soldier,target,bounds,allies,dt);
  }
}
function updateLootSlam(soldier,target,bounds,allies,dt){
  const data=soldier.userData,state=data.lootSlam;
  if(!state||state.target!==target||!target.userData.alive){data.lootSlam=null;return}
  const closest=boxApproach(soldier.position,bounds,0).point;
  const dx=closest.x-soldier.position.x,dz=closest.z-soldier.position.z;
  if(dx*dx+dz*dz>.000001)turnSoldier(soldier,Math.atan2(dx,dz),dt);
  const otherBoxes=placedModels.filter(model=>model!==target&&model.userData.obstacle).map(model=>{
    const o=model.userData.obstacle;return {minX:model.position.x-o.halfX,maxX:model.position.x+o.halfX,minZ:model.position.z-o.halfZ,maxZ:model.position.z+o.halfZ};
  });
  const step=advanceLootSlam(state,soldier.position,bounds,data.collisionHalf,dt*(data.faction==="player"?blueprints.chAttackRate:1),otherBoxes,blueprints.lootChargeSpeed);
  soldier.position.set(step.x,GROUND_Y,step.z);data.velocity.set(0,0,0);data.orderPending=false;data.hordeTravel=false;
  if(step.hit){
    const previous=target.userData.hp;
    target.userData.hp=applyBoxDamage(previous,data.attack);
    data.attackAnim=1;data.lootStrikeTarget=target;
    showActorHealth(target,previous);spawnBoxHitDebris(target,soldier);target.userData.bounceTime=0;
    if(target.userData.hp<=0){data.lootSlam=null;destroyLootBox(target,soldier)}
    else if(!target.userData.automaticLoot)savePlacedModels();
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
  const usedSlots=new Set(enemyHordes.map(horde=>horde.colourSlot));
  const available=Array.from({length:8},(_,i)=>i+1);
  const colourSlot=available.find(i=>!usedSlots.has(i)&&blueprints["enHorde"+i+"Color"]!==opposingColor)??available.find(i=>!usedSlots.has(i))??available[(id-1)%8];
  const color=blueprints["enHorde"+colourSlot+"Color"];
  const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,color,true);
  horde.color=color;horde.colourSlot=colourSlot;horde.debugId=id;horde.soldiers=[];horde.roamTimer=enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
  addHordeSoldiers(horde,center,count,faction);
}
function addHordeSoldiers(horde,center,count,faction){
  for(let i=0;i<count;i++){
    const soldier=makeUnit(faction,horde.color),angle=i/count*Math.PI*2;
    soldier.userData.horde=horde;
    if(horde.remote)Object.assign(soldier.userData,{hp:horde.stats.chHealth,maxHp:horde.stats.chHealth,attack:horde.stats.chDamage});
    const offset=new THREE.Vector3(Math.cos(angle)*.6,0,Math.sin(angle)*.6);
    soldier.position.copy(center).add(offset);
    if(horde.roamDestination)soldier.userData.travelOffset=offset;
    horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
  }
}
function spawnLootAllies(position,count,companyId,rejoining=false){
  // Friendly recruits join the single player horde and inherit its colour.
  const eligible=ensureCompanyLayout().filter(c=>c.groupIndex===0&&c.soldiers.length);
  if(!eligible.length)return;
  if(!eligible.some(c=>c.groupIndex===companyId)){
    eligible.sort((a,b)=>companyCenter(a.groupIndex).distanceToSquared(position)-companyCenter(b.groupIndex).distanceToSquared(position));
    companyId=eligible[0].groupIndex;
  }
  for(let i=0;i<count;i++){
    const soldier=makeUnit(),angle=i/count*Math.PI*2+rand()*.25;
    soldier.userData.companyId=companyId;
    updateCompanyBodyColor(soldier);
    soldier.userData.rejoining=rejoining;
    soldier.position.copy(position).add(new THREE.Vector3(Math.cos(angle)*.8,0,Math.sin(angle)*.8));
    soldier.position.y=GROUND_Y;followers.push(soldier);battle.add(soldier);markRecruit(soldier,totalTime);
  }
  emptyArmyByChoice=false;updateStats();updateDivideControl();
}
function destroyLootBox(target,opener){
  target.userData.alive=false;setHoveredLoot(null);shatterSoldier(target);playSound("death");
  if(!reducedMotion)shake=.09;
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
  if(reward.pickup){
    const key=reward.pickup==="health"?HEALTH_KEY:reward.pickup==="bomb"?BOMB_KEY:ENERGY_KEY;
    createPlacedModel(key,target.position).then(drop=>{
      drop.userData.automaticLoot=true;
      drop.userData.fromTallBox=true;
      drop.userData.collectAt=totalTime+.4;
      if(key!==BOMB_KEY)queueLootIndicator(drop);
    }).catch(error=>console.warn("Could not create loot reward",error));
  }
  else if(reward.faction==="horde")addHordeSoldiers(horde,target.position,reward.count,opener.userData.faction);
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
const boxEffectColor=new THREE.Color();
function updateBlueprintAnimations(dt){
  for(const model of placedModels){
    animateBlueprint(model.userData,blueprints,dt);
    updateLiquidAura(model);
    const data=model.userData;
    if(!data.clickEffectMaterials)continue;
    const prefix=data.clickEffectPrefix,color=boxEffectColor.setHex(blueprints[prefix+"ClickBodyColor"]);
    const strength=editorEffectPreview===prefix+"Click"?previewEffectStrength(editorEffectPreview):bodyEffectPulse(totalTime,data.clickEffectAt,blueprints[prefix+"ClickBodyDuration"]);
    for(const {material,color:baseColor,emissive,intensity} of data.clickEffectMaterials){
      if(baseColor)material.color.copy(baseColor).lerp(color,Math.min(1,strength*.35*blueprints[prefix+"ClickBodyIntensity"]));
      if(emissive){material.emissive.copy(emissive).lerp(color,Math.min(1,strength*.35*blueprints[prefix+"ClickBodyGlow"]));material.emissiveIntensity=intensity+strength*blueprints[prefix+"ClickBodyGlow"];}
    }
  }
}
function updateEnemyCharges(dt,allies,enemies){
  const boxes=placedObstacleBounds();
  for(const horde of enemyHordes){
    horde.chargeCooldown=Math.max(0,(horde.chargeCooldown??0)-dt);
    let charger=horde.soldiers.find(unit=>unit.userData.alive&&unit.userData.charge);
    if(!charger&&horde.chargeCooldown===0){
      let target=null,best=enChargeDistance**2;
      for(const unit of horde.soldiers){
        if(!unit.userData.alive||unit.userData.lockedTarget||unit.userData.pickupPriority||unit.userData.horde?.fleeing)continue;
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
function updatePlayerCharges(dt,companies,enemies){
  const boxes=placedObstacleBounds();
  for(const company of companies){
    const horde=ensureCompanyAnchor(company.groupIndex);
    if((horde.moving&&!horde.commandTargetHorde)||horde.lootTarget?.userData.alive)continue;
    horde.chargeCooldown=Math.max(0,(horde.chargeCooldown??0)-dt);
    let charger=company.soldiers.find(unit=>unit.userData.alive&&unit.userData.charge);
    if(!charger&&horde.chargeCooldown===0){
      let target=null,best=chChargeDistance**2;
      for(const unit of company.soldiers){
        if(!unit.userData.alive||unit.userData.lockedTarget)continue;
        for(const ally of enemies){const d=unit.position.distanceToSquared(ally.position);if(ally.userData.alive&&d>=Math.min(2.5,chChargeDistance*.5)**2&&d<=best){best=d;target=ally;charger=unit}}
      }
      if(charger&&target){
        const data=charger.userData,direction=target.position.clone().sub(charger.position).setY(0).normalize();
        data.charge={phase:"windup",timer:.22,direction,distance:chChargeDistance,travelled:0,elapsed:0,duration:Math.max(.12,chChargeDistance/chChargeSpeed)};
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
      const impact=chargeImpact(start,end,enemies.filter(a=>a.userData.alive).map(actor=>({x:actor.position.x,z:actor.position.z,actor})),boxes,.5);
      unit.position.lerpVectors(start,end,impact.fraction);charge.travelled+=distance*impact.fraction;
      if(impact.actor)dealDamage(unit,impact.actor);
      if(impact.blocked||impact.actor||t>=1){charge.phase="recover";charge.timer=.45;data.velocity.set(0,0,0)}
    }else{
      data.velocity.set(0,0,0);
      if((charge.timer-=dt)<=0){data.charge=null;horde.chargeCooldown=chChargeDelay}
    }
  }
}
function updateBattle(dt){
  updateBlueprintAnimations(dt);
  if(lootModelsReady){
    recycleDistantItems();
    for(const state of spawnStates)updateItemSpawns(state);
  }
  spawnPendingHordes();
  const companies=ensureCompanyLayout(),attackCenters=new Map(),idleSoldiers=new Map();
  supportActiveBattles(companies);
  const livingAllies=followers.filter(soldier=>soldier.userData.alive);
  const livingEnemies=enemyUnits.filter(soldier=>soldier.userData.alive);
  const moveIdle=(soldier,allies,center,roamRadius)=>{
    if(soldier.userData.charge)return;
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
  // Reserve the loot team before pairing the remaining soldiers for combat.
  for(const company of companies){
    const anchor=ensureCompanyAnchor(company.groupIndex),target=anchor.lootTarget;
    if(!target?.userData.alive)continue;
    if(anchor.lootTeamTarget!==target){anchor.lootTeamTarget=target;anchor.lootTeamSize=3+Math.floor(rand()*2);anchor.lootTeam=[]}
    anchor.lootTeam=anchor.lootTeam.filter(s=>s.userData.alive&&company.soldiers.includes(s)&&!s.userData.lockedTarget?.userData.alive);
    const candidates=company.soldiers.filter(s=>!anchor.lootTeam.includes(s)&&!s.userData.lockedTarget?.userData.alive)
      .sort((a,b)=>a.position.distanceToSquared(target.position)-b.position.distanceToSquared(target.position));
    while(anchor.lootTeam.length<anchor.lootTeamSize&&candidates.length)anchor.lootTeam.push(candidates.shift());
  }
  const signals=placedModels.filter(m=>m.userData.alive&&(m.userData.healthPickup||m.userData.shieldPickup||m.userData.energyPickup||m.userData.invinciblePickup||m.userData.coinPickup||m.userData.interactable))
    .map(source=>({source,position:source.position}));
  for(const horde of enemyHordes){
    const living=horde.soldiers.filter(s=>s.userData.alive);
    if(horde.remote)continue;
    horde.peakSize=Math.max(horde.peakSize??0,living.length);
    const center=living.length?hordeCenter(living,horde.position):horde.position;
    const foes=[...livingAllies,...livingEnemies.filter(s=>s.userData.horde!==horde)].filter(s=>s.position.distanceToSquared(center)<=EN_DETECTION_RADIUS**2);
    const groups=new Map();
    for(const foe of foes){const key=foe.userData.faction==="player"?"player:"+foe.userData.companyId:foe.userData.horde;groups.set(key,(groups.get(key)??0)+1)}
    if(horde.recovering&&!horde.objective?.source?.userData.alive)horde.recovering=false;
    horde.fleeing=shouldFleeHorde(living,horde.peakSize,Math.max(0,...groups.values()))||!!horde.recovering;
    horde.fleeThreat=horde.fleeing?foes.reduce((a,b)=>!a||b.position.distanceToSquared(center)<a.position.distanceToSquared(center)?b:a,null):null;
    if(horde.fleeing)for(const unit of living){
      const foe=unit.userData.lockedTarget;if(foe?.userData.lockedTarget===unit)resetDuel(foe);
      if(foe)resetDuel(unit);unit.userData.charge=null;
    }
    const committed=needsHealth(living)&&horde.objective?.kind==="health"&&horde.objective.source?.userData.alive?horde.objective:null;
    for(const soldier of living){
      const opponents=[...livingAllies,...livingEnemies.filter(other=>other.userData.horde!==horde)];
      soldier.userData.pickupPriority=activeEncounter.done?null:selectPickupPriority(soldier,signals,opponents,EN_DETECTION_RADIUS,committed);
      if(soldier.userData.lockedTarget&&!committed)soldier.userData.pickupPriority=null;
      if(soldier.userData.pickupPriority&&soldier.userData.lockedTarget){
        const foe=soldier.userData.lockedTarget;if(foe?.userData.lockedTarget===soldier)resetDuel(foe);resetDuel(soldier);
      }
      if(soldier.userData.pickupPriority&&soldier.userData.charge){soldier.userData.charge=null;soldier.userData.velocity.set(0,0,0);horde.chargeCooldown=enChargeDelay}
    }
    if(!committed&&needsHealth(living)){
      const health=living.find(s=>s.userData.pickupPriority?.kind==="health")?.userData.pickupPriority;
      if(health)horde.objective=health;
    }
  }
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
    updatePlayerCharges(dt,companies,livingEnemies);
    assignEngagements(livingAllies,livingEnemies,attackCenters);
    assignEnemyEngagements(livingEnemies);
  }
  for(const company of companies){
    const anchor=ensureCompanyAnchor(company.groupIndex);
    const soldiers=company.soldiers;
    if(anchor.commandTargetHorde){
      const targets=anchor.commandTargetHorde.soldiers.filter(soldier=>soldier.userData.alive&&soldier.visible);
      if(targets.length){anchor.position.copy(hordeCenter(targets,anchor.commandTargetHorde.position));anchor.moving=true}
      else{anchor.commandTargetHorde=null;anchor.moving=false;for(const soldier of soldiers){soldier.userData.orderPending=false;soldier.userData.orderOffset=null}}
    }
    if(anchor.lootTarget?.userData.alive){
      const target=anchor.lootTarget;
      if(anchor.lootTeamTarget!==target){
        anchor.lootTeamTarget=target;
        anchor.lootTeamSize=3+Math.floor(rand()*2);
        anchor.lootTeam=[];
      }
      anchor.lootTeam=anchor.lootTeam.filter(soldier=>soldier.userData.alive&&soldiers.includes(soldier));
      const candidates=soldiers.filter(soldier=>!anchor.lootTeam.includes(soldier)&&!soldier.userData.lockedTarget?.userData.alive)
        .sort((a,b)=>a.position.distanceToSquared(target.position)-b.position.distanceToSquared(target.position));
      while(anchor.lootTeam.length<anchor.lootTeamSize&&candidates.length)anchor.lootTeam.push(candidates.shift());
      attackLootBox(target,anchor,anchor.lootTeam,livingAllies,dt);
      for(const soldier of soldiers){
        if(anchor.lootTeam.includes(soldier))continue;
        soldier.userData.orderPending=false;
        moveIdle(soldier,livingAllies,anchor.lootRoamCenter??soldier.position,CH_ROAM_RADIUS);
      }
    }else if(anchor.moving){
      for(const soldier of soldiers){
        let destination=anchor.position.clone().add(soldier.userData.orderOffset??new THREE.Vector3());
        if(soldier.userData.orderPending){
          const boxes=placedObstacleBounds(),clearance=Math.max(soldier.userData.collisionHalf.x,soldier.userData.collisionHalf.z)+.1;
          if(boxes.some(box=>pointInsideObstacle(destination,expandedObstacle(box,clearance)))){
            const route=findObstaclePath(soldier.position,destination,boxes,clearance),endpoint=route[route.length-1];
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
  // Loot attackers remain vulnerable without abandoning their assignment.
  for(const attacker of livingEnemies){
    const data=attacker.userData;data.lootThreatCooldown=Math.max(0,(data.lootThreatCooldown??0)-dt*attackSpeedMultiplier(attacker));
    if(data.lootThreatCooldown||data.lockedTarget||data.charge||data.pickupPriority||data.horde?.fleeing)continue;
    const victim=livingAllies.find(ally=>isAssignedLootAttacker(companyAnchors.get(ally.userData.companyId),ally)&&attacker.position.distanceToSquared(ally.position)<=1.15**2);
    if(victim&&dealDamage(attacker,victim))data.lootThreatCooldown=1.2;
  }
  // A pickup runner can still be struck by a nearby unpaired opponent.
  for(const attacker of [...livingAllies,...livingEnemies]){
    const data=attacker.userData;data.pickupThreatCooldown=Math.max(0,(data.pickupThreatCooldown??0)-dt*attackSpeedMultiplier(attacker));
    if(data.pickupThreatCooldown||data.lockedTarget||data.charge||data.pickupPriority)continue;
    const victim=livingEnemies.find(enemy=>(enemy.userData.pickupPriority||enemy.userData.horde?.fleeing)&&opposingSoldiers(attacker,enemy)&&attacker.position.distanceToSquared(enemy.position)<=1.15**2);
    if(victim&&dealDamage(attacker,victim))data.pickupThreatCooldown=1.2;
  }
  for(const soldier of livingEnemies){
    const objective=soldier.userData.pickupPriority;
    if(soldier.userData.horde?.fleeing)continue;
    if(!objective||!objective.source.userData.alive)continue;
    soldier.userData.hordeTravel=true;
    moveSoldier(soldier,livingEnemies,objective.position.clone(),1.8,dt);
  }
  const roamCenter=playerCenter(),roamBounds=mapBounds(roamCenter,mapSize,EN_ROAM_RADIUS);
  const searchBounds=mapBounds(roamCenter,mapSize);
  const searchSignals=signals.filter(signal=>insideMap(signal.position,searchBounds));
  for(const horde of [...enemyHordes]){
    if(horde.remote){movePartner(horde,livingEnemies,dt,moveIdle);continue}
    if(horde.fleeing||horde.recovering){
      const runners=horde.soldiers.filter(s=>s.userData.alive);
      if(!runners.length){horde.recovering=false;continue}
      const center=hordeCenter(runners,horde.position);
      horde.position.copy(center);
      const previous=horde.objective?.source;
      const objective=chooseRecoveryObjective(horde,searchSignals);
      horde.recovering=!!objective;
      if(previous!==objective?.source){
        horde.lootSlots=null;horde.lootSlotTarget=null;
        for(const soldier of runners)soldier.userData.lootSlam=null;
      }
      horde.objective=objective;
      if(objective){
        for(const soldier of runners){soldier.userData.pickupPriority=null;soldier.userData.hordeTravel=true}
        if(objective.kind==="loot")attackLootBox(objective.source,horde,runners,livingEnemies,dt);
        else{
          const collector=objective.kind==="health"?nearestInjured(runners,objective.position):runners[0];
          for(const soldier of runners){
            const goal=objective.position.clone();
            if(soldier!==collector)goal.add(soldier.position.clone().sub(center).setY(0).clampLength(0,1.5));
            moveSoldier(soldier,livingEnemies,goal,1.8,dt);
          }
        }
        updateHordeRings(horde,center);continue;
      }
    }
    if(horde.fleeing&&horde.fleeThreat){
      const runners=horde.soldiers.filter(s=>s.userData.alive),center=hordeCenter(runners,horde.position);
      const away=center.clone().sub(horde.fleeThreat.position).setY(0);
      if(away.lengthSq()<.001)away.set(1,0,0);away.normalize();
      const destination=clampToMap(center.clone().addScaledVector(away,6),roamBounds);
      for(const soldier of runners)moveSoldier(soldier,livingEnemies,destination.clone().add(soldier.position.clone().sub(center).setY(0).clampLength(0,EN_ROAM_RADIUS)),1.8,dt);
      horde.position.copy(center);updateHordeRings(horde,center);continue;
    }
    const soldiers=horde.soldiers.filter(soldier=>soldier.userData.alive&&!soldier.userData.pickupPriority);
    if(!soldiers.length){
      const runners=horde.soldiers.filter(s=>s.userData.alive);
      if(runners.length){horde.position.copy(hordeCenter(runners,horde.position));updateHordeRings(horde,horde.position)}
      continue;
    }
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
    const committed=horde.objective?.kind==="health"&&horde.objective.source?.userData.alive&&needsHealth(horde.soldiers)&&horde.soldiers.some(s=>s.userData.pickupPriority?.kind==="health");
    const objective=committed?horde.objective:chooseObjective(horde,searchSignals,EN_DETECTION_RADIUS,interrupted||nearEdge||activeEncounter.done);
    if(horde.objective?.source!==objective?.source){
      horde.lootSlotTarget=null;horde.lootSlots=null;
      for(const soldier of soldiers){soldier.userData.roamTarget=null;soldier.userData.lootSlam=null;}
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
      const speed=1.8*soldierSettings.enRoamSpeed*Math.max(totalTime<(horde.energyUntil??0)?blueprints.energyBoost:1,totalTime<(horde.invincibleUntil??0)?blueprints.invincibleSpeed:1);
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
      data.movingAttackCooldown=Math.max(0,(data.movingAttackCooldown??0)-dt*attackSpeedMultiplier(soldier));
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
  updateShieldPickups(livingAllies.concat(livingEnemies));
  updateEnergyPickups(livingAllies.concat(livingEnemies));
  updateInvincibilityPickups(livingAllies.concat(livingEnemies));
  updateCoinPickups(dt);
  updateActorCombatAnimations(dt);updateActorHealthWidgets(dt);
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
function openMap(){clearTacticalSelection();mode="map";applyCameraOffset();battle.visible=false;overview.visible=true;buildOverview();$("map-panel").classList.remove("hidden");synthTone(330,.5,"sine",.025);}
function closeMap(){mode="playing";applyCameraOffset();overview.visible=false;battle.visible=true;$("map-panel").classList.add("hidden")}
function ensureCompanyLayout(){
  const companies=Array.from({length:companyCount},(_,groupIndex)=>({groupIndex,soldiers:[]}));
  for(const soldier of followers){
    if(soldier.userData.alive)companies[soldier.userData.companyId].soldiers.push(soldier);
  }
  return companies;
}
function updateDivideControl(){ const button=$("divide-company");if(button)button.classList.add("hidden"); }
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
    };
    sliderRow.append(label,value,slider);row.append(sliderRow);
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
  if(hoveredLoot!==target){
    hoveredLoot=target;
  }
  canvas.style.cursor=target||hoveredEnemy?"pointer":"";
}
function setHoveredEnemy(target){
  if(hoveredEnemy===target)return;
  if(hoveredEnemy?.userData.hoverTargetOutline)hoveredEnemy.userData.hoverTargetOutline.visible=false;
  hoveredEnemy=target;
  if(!target)return;
  let outline=target.userData.hoverTargetOutline;
  if(!outline){
    const half=target.userData.collisionHalf;
    outline=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-half.x-.06,0,-half.z-.06),new THREE.Vector3(half.x+.06,1.28,half.z+.06)),0x172126);
    outline.material.depthTest=false;outline.renderOrder=51;outline.visible=false;outline.raycast=()=>{};
    target.add(outline);target.userData.hoverTargetOutline=outline;
  }
  outline.visible=true;canvas.style.cursor="pointer";
}
function pickSoldierAtPointer(rect,pointerType){
  const tapRadius=pointerType==="touch"?42:32;
  const projected=new THREE.Vector3();let closest=null,best=tapRadius*tapRadius;
  for(const actor of [...followers,...enemyUnits]){
    if(!actor.userData.alive||!actor.visible)continue;
    const size=actor.userData.faction==="player"?soldierSettings.chSize:soldierSettings.enSize;
    projected.set(actor.position.x,actor.position.y+.62*size,actor.position.z).project(camera);
    if(projected.z< -1||projected.z>1)continue;
    const dx=(projected.x-pointer.x)*rect.width/2,dy=(projected.y-pointer.y)*rect.height/2,distance=dx*dx+dy*dy;
    if(distance<best){closest=actor;best=distance}
  }
  return closest;
}
function pickInteractiveLoot(rect=null,pointerType="mouse",directOnly=false){
  const models=placedModels.filter(model=>(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.energyPickup)&&model.userData.alive);
  const hit=raycaster.intersectObjects(models,true)[0];
  if(hit){
    let model=hit.object;while(model.parent&&model.parent!==battle)model=model.parent;
    if((model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.energyPickup)&&model.userData.alive)return model;
  }
  if(!rect||directOnly)return null;
  const padding=pointerType==="touch"?42:24,pixelX=pointer.x*rect.width/2+rect.width/2,pixelY=-pointer.y*rect.height/2+rect.height/2;
  let closest=null,best=Infinity;const projected=new THREE.Vector3();
  for(const model of models){
    const bounds=new THREE.Box3().setFromObject(model);
    if(bounds.isEmpty()){
      const obstacle=model.userData.obstacle,halfX=obstacle?.halfX??.7,halfZ=obstacle?.halfZ??.7;
      bounds.setFromCenterAndSize(model.position,new THREE.Vector3(halfX*2,obstacle?.height??1.5,halfZ*2));
    }
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      projected.set(x,y,z).project(camera);
      if(projected.z< -1||projected.z>1)continue;
      const screenX=(projected.x+1)*rect.width/2,screenY=(1-projected.y)*rect.height/2;
      minX=Math.min(minX,screenX);maxX=Math.max(maxX,screenX);minY=Math.min(minY,screenY);maxY=Math.max(maxY,screenY);
    }
    if(!Number.isFinite(minX))continue;
    const dx=Math.max(minX-pixelX,0,pixelX-maxX),dy=Math.max(minY-pixelY,0,pixelY-maxY),distance=dx*dx+dy*dy;
    if(dx<=padding&&dy<=padding&&distance<best){closest=model;best=distance}
  }
  return closest;
}
function companyCombatState(company,target){
  const anchor=ensureCompanyAnchor(company.groupIndex);
  return {
    id:company.groupIndex,count:company.soldiers.length,
    engaged:company.soldiers.filter(s=>s.userData.lockedTarget?.userData.alive||s.userData.charge).length,
    hasOrder:!!anchor.commandTargetHorde||anchor.moving,
    hasLootOrder:!!anchor.lootTarget?.userData.alive,
    distance:companyCenter(company.groupIndex).distanceToSquared(target)
  };
}
function assignCompanyToEnemy(companyId,horde){
  const previous=selectedCompanyId;
  selectedCompanyId=companyId;
  issueCompanyAttackOrder(horde);
  if(previous!==null&&previous!==companyId)selectCompany(previous);
}
function commandEnemyHorde(horde,chosen=null){
  const living=horde?.soldiers.filter(s=>s.userData.alive&&s.visible)??[];
  if(!living.length)return;
  const target=hordeCenter(living,horde.position),companies=ensureCompanyLayout().filter(c=>c.soldiers.length);
  const primary=chosen??chooseCompanyForAttack(companies.map(c=>companyCombatState(c,target)));
  if(primary===null)return;
  assignCompanyToEnemy(primary,horde);
  // Unoccupied companies support the ordered attack. Companies already
  // following another order remain available for a later explicit attack.
  for(const company of companies){
    if(company.groupIndex===primary)continue;
    if(shouldSupportBattle(companyCombatState(company,target)))assignCompanyToEnemy(company.groupIndex,horde);
  }
}
function supportActiveBattles(companies){
  const battles=[];
  for(const company of companies)for(const soldier of company.soldiers){
    const foe=soldier.userData.lockedTarget;
    if(foe?.userData.alive&&foe.userData.horde&&!battles.includes(foe.userData.horde))battles.push(foe.userData.horde);
  }
  if(!battles.length)return;
  for(const company of companies){
    const state=companyCombatState(company,companyCenter(company.groupIndex));
    if(!shouldSupportBattle(state))continue;
    const center=companyCenter(company.groupIndex);
    const candidates=battles.filter(h=>h.soldiers.some(s=>s.userData.alive));
    candidates.sort((a,b)=>center.distanceToSquared(hordeCenter(a.soldiers.filter(s=>s.userData.alive),a.position))-center.distanceToSquared(hordeCenter(b.soldiers.filter(s=>s.userData.alive),b.position)));
    if(candidates[0])assignCompanyToEnemy(company.groupIndex,candidates[0]);
  }
}
function issueCompanyAttackOrder(horde){
  if(selectedCompanyId===null||!horde)return false;
  const living=horde.soldiers.filter(soldier=>soldier.userData.alive&&soldier.visible);
  if(!living.length)return false;
  const companyId=selectedCompanyId,target=hordeCenter(living,horde.position);
  if(!issueCompanyOrder(target,false,true))return false;
  clearDestinationMarker(companyId);
  ensureCompanyAnchor(companyId).commandTargetHorde=horde;
  return true;
}
function pickCompanyArea(point,rect,pointerType){
  let nearest=null,best=Infinity,destination=null,destinationDistance=Infinity;
  const projected=new THREE.Vector3();
  const tapRadius=pointerType==="touch"?24:14;
  let nearSoldier=null,closestTap=tapRadius*tapRadius;
  for(const {groupIndex,soldiers} of ensureCompanyLayout()){
    if(!soldiers.length)continue;
    const anchor=ensureCompanyAnchor(groupIndex);
    const center=anchor.moving?mainBodyCenter(soldiers,anchor.position):anchor.position;
    const distance=Math.hypot(point.x-center.x,point.z-center.z);
    if(distance<=CH_ROAM_RADIUS&&distance<best){nearest=groupIndex;best=distance}
    if(!anchor.moving)continue;
    const toGoal=Math.hypot(point.x-anchor.position.x,point.z-anchor.position.z);
    if(toGoal<=CH_ROAM_RADIUS&&toGoal<destinationDistance){destination=groupIndex;destinationDistance=toGoal}
    for(const soldier of soldiers){
      if(!soldier.visible)continue;
      const visual=soldier.children.find(child=>child.userData.characterVisual);
      (visual??soldier).getWorldPosition(projected);
      projected.y+=.6*soldierSettings.chSize;projected.project(camera);
      if(projected.z< -1||projected.z>1)continue;
      const dx=(projected.x-pointer.x)*rect.width/2,dy=(projected.y-pointer.y)*rect.height/2,tap=dx*dx+dy*dy;
      if(tap<closestTap){nearSoldier=groupIndex;closestTap=tap}
    }
  }
  return nearSoldier??nearest??destination;
}
function pointerWorld(e){
  if(mode!=="map"&&!tacticalInputEnabled(mode))return;
  const rect=viewport.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  if(mode==="map"){const hit=raycaster.intersectObjects(hoverable,false)[0];if(hit)chooseRegion(hit.object.userData.region);return}
  const directLoot=pickInteractiveLoot(rect,e.pointerType,true);
  const clickedActor=directLoot?null:pickSoldierAtPointer(rect,e.pointerType);
  if(coop?.guest){
    if(clickedActor?.userData.faction==="player"){selectCompany(0);return}
    clearTacticalSelection();
    const target=directLoot??clickedActor??pickInteractiveLoot(rect,e.pointerType);
    const point=target?.position??editorGroundPoint(e);
    if(point)coop.order=[++coop.sequence,point.x,point.z,target?.userData.netId??0];
    return;
  }
  if(clickedActor?.userData.faction==="player"){selectCompany(clickedActor.userData.companyId);return}
  const nearestCompany=point=>ensureCompanyLayout().filter(group=>group.soldiers.length).reduce((best,group)=>{const distance=companyCenter(group.groupIndex).distanceToSquared(point);return !best||distance<best.distance?{id:group.groupIndex,distance}:best},null)?.id??null;
  if(clickedActor){commandEnemyHorde(clickedActor.userData.horde,selectedCompanyId);return}
  const loot=directLoot??pickInteractiveLoot(rect,e.pointerType);
  if(loot){if(selectedCompanyId===null){const id=nearestCompany(loot.position);if(id===null)return;selectCompany(id)}if(loot.userData.healthPickup||loot.userData.shieldPickup||loot.userData.invinciblePickup||loot.userData.energyPickup)issueCompanyOrder(loot.position,true);else issueLootOrder(loot);return}
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();if(!raycaster.ray.intersectPlane(plane,p))return;
  if(selectedCompanyId!==null){issueCompanyOrder(p,false,true);return}
  for(const company of ensureCompanyLayout()){if(!company.soldiers.length)continue;selectedCompanyId=company.groupIndex;issueCompanyOrder(p,false,true)}
}
function hoverTacticalGrid(e){
  if(!tacticalInputEnabled(mode))return;
  const rect=viewport.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  const target=pickInteractiveLoot(rect,e.pointerType);setHoveredLoot(target);
  const actor=selectedCompanyId===null?null:pickSoldierAtPointer(rect,e.pointerType);
  setHoveredEnemy(actor&&actor.userData.faction!=="player"?actor:null);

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
  // Cached geometry and the drop material live for the session.
  model.traverse(child=>{
    if(child.material===dropTemplate?.children[0].material&&child.isMesh)return;
    if(!sharedGeometry.has(child.geometry)&&!child.isSprite&&child.geometry!==soldierBarGeometry)child.geometry?.dispose();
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
    // One kick per nearby blast, independent of how many soldiers it hits.
    if(!reducedMotion&&blueprints.bombShake>0&&waveSpawnIsVisible(bomb.position))bombShakeStarted=totalTime;
    burst(bomb.position,"amber");
    spawnBombEffects(bomb.position);
    synthTone(65,.24,"triangle",.06);
    if(!bomb.userData.automaticLoot)changed=true;
    removePickup(bomb);
  }
  if(changed)savePlacedModels();
}
function spawnSoldierCoins(position,carried=0){
  const count=rollCoinDropCount(blueprints.coinDropMin,blueprints.coinDropMax,rand);
  const values=coinDropValues(count,blueprints.coinValue,carried);
  const scatter=coinScatterScale(blueprints.coinDropSpacing,values.length);
  for(let i=0;i<values.length;i++){
    const angle=rand()*Math.PI*2,distance=Math.sqrt(rand())*.7*scatter;
    const point=new THREE.Vector3(position.x+Math.cos(angle)*distance,GROUND_Y,position.z+Math.sin(angle)*distance);
    createPlacedModel(COIN_KEY,point,true).then(coin=>{
      coin.userData.automaticLoot=true;coin.userData.coinAge=0;coin.userData.coinValue=values[i];
      const bounceRate=blueprints.coinBounceRate,gravity=12*bounceRate*bounceRate;
      const height=blueprints.coinBounceHeight*(.75+rand()*.5);
      coin.userData.coinFlight={gravity,verticalVelocity:Math.sqrt(2*gravity*height),horizontalVelocity:new THREE.Vector3(Math.cos(angle),0,Math.sin(angle)).multiplyScalar((.7+rand()*1.4)*scatter),bounces:0,elapsed:0};
    }).catch(error=>console.warn("Could not drop coin",error));
  }
}
const coinRangeRings=new Map();
function updateCoinRangeRings(){
  const soldiers=[...followers,...enemyUnits].filter(s=>s.userData.alive&&s.visible);
  const active=new Set(soldiers);
  for(const [soldier,rings] of coinRangeRings){
    if(!active.has(soldier)){for(const ring of rings){battle.remove(ring);ring.geometry.dispose();ring.material.dispose()}coinRangeRings.delete(soldier)}
  }
  for(const soldier of soldiers){
    let rings=coinRangeRings.get(soldier);
    if(!blueprints.coinShowRanges){if(rings)for(const ring of rings)ring.visible=false;continue}
    if(!rings){
      rings=[0xe9bf55,0x67d59a].map(color=>{
        const ring=new THREE.Mesh(new THREE.RingGeometry(.97,1,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
        ring.rotation.x=-Math.PI/2;ring.raycast=()=>{};battle.add(ring);return ring;
      });
      coinRangeRings.set(soldier,rings);
    }
    [blueprints.coinMagnetRange,blueprints.coinPickupRange].forEach((radius,i)=>{
      rings[i].visible=radius>0;
      rings[i].scale.setScalar(radius);
      rings[i].position.set(soldier.position.x,GROUND_Y+.035+i*.005,soldier.position.z);
    });
  }
}

function updateCoinPickups(dt){
  const coins=placedModels.filter(model=>model.userData.coinPickup&&model.userData.alive);
  if(!coins.length)return;
  const collectors=[...followers,...enemyUnits].filter(soldier=>soldier.userData.alive&&soldier.visible);
  const magnetRadius=Math.max(blueprints.coinMagnetRange,blueprints.coinPickupRange);
  let save=false;
  for(const coin of coins){
    const data=coin.userData;data.coinAge=(data.coinAge??0)+dt;
    if(data.coinAge>=blueprints.coinLifetime){if(!data.automaticLoot)save=true;removePickup(coin);continue}
    const flight=data.coinFlight;
    if(flight){
      flight.elapsed+=dt;flight.verticalVelocity-=flight.gravity*dt;
      coin.position.addScaledVector(flight.horizontalVelocity,dt);coin.position.y+=flight.verticalVelocity*dt;
      if(coin.position.y<=GROUND_Y){
        coin.position.y=GROUND_Y;
        if(flight.bounces<blueprints.coinBounceCount&&Math.abs(flight.verticalVelocity)>.42){
          flight.verticalVelocity=Math.abs(flight.verticalVelocity)*.42;flight.horizontalVelocity.multiplyScalar(.68);flight.bounces++;
        }else{data.coinFlight=null;flight.horizontalVelocity.set(0,0,0)}
      }
    }else{
      let target=null,best=Infinity;
      for(const soldier of collectors){
        const distance=(coin.position.x-soldier.position.x)**2+(coin.position.z-soldier.position.z)**2;
        if(distance>=best)continue;
        if(distance<=magnetRadius**2){target=soldier;best=distance}
      }
      if(target){
        const offset=target.position.clone().sub(coin.position).setY(0),distance=offset.length();
        if(distance<=blueprints.coinPickupRange){
          const value=data.coinValue??blueprints.coinValue;
          if(target.userData.horde?.remote)target.userData.horde.coins+=value;
          else target.userData.carriedCoins+=value;
          if(target.userData.faction==="player"&&mode==="playing"){
            coinsCollected+=value;
            earnCoins(value);
            updateMenuCoins();
          }
          if(!data.automaticLoot)save=true;removePickup(coin);updateStats();continue;
        }
        const step=Math.min(distance,blueprints.coinMagnetSpeed*dt);
        if(distance>0)coin.position.addScaledVector(offset,step/distance);
        coin.position.y=GROUND_Y+.08+Math.min(.24,distance*.025);
        continue;
      }
      coin.position.y=GROUND_Y;
    }
  }
  if(save)savePlacedModels();
}
function updateHealthPickups(allies,enemies){
  let candidates,save=false;
  for(let i=placedModels.length-1;i>=0;i--){
    const model=placedModels[i];
    if(!model.userData.healthPickup||totalTime<(model.userData.collectAt??0))continue;
    candidates??=allies.concat(enemies);
    const recipient=collectHealth(model,candidates,blueprints,(soldier,previousHp)=>{markHealed(soldier,totalTime,previousHp,blueprints);soldier.userData.bodyHealAt=totalTime});
    if(!recipient)continue;
    if(!model.userData.automaticLoot)save=true;
    removePickup(model);
  }
  if(save)savePlacedModels();
}
function updateShieldPickups(soldiers){
 let save=false;
 for(const model of [...placedModels]){
   if(!model.userData.shieldPickup||totalTime<(model.userData.collectAt??0))continue;
   if(!collectShield(model,soldiers,{shieldAmount:blueprints.shieldAmount,pickupRadius:blueprints.pickupRadius},soldier=>{soldier.userData.shieldPickupAt=totalTime}))continue;
   if(!model.userData.automaticLoot)save=true;removePickup(model);
 }
 if(save)savePlacedModels();
}
function updateInvincibilityPickups(soldiers){
 let save=false;
 for(const model of [...placedModels]){
  if(!model.userData.invinciblePickup||!model.userData.alive||totalTime<(model.userData.collectAt??0))continue;
  const collector=soldiers.find(s=>s.userData.alive&&s.visible&&s.position.distanceToSquared(model.position)<=blueprints.invincibleRadius**2);
  if(!collector)continue;
  const owner=pickupEffectOwner(collector,playerPickupEffects);if(!owner)continue;
  owner.invincibleUntil=totalTime+blueprints.invincibleDuration;
  if(!model.userData.automaticLoot)save=true;removePickup(model);
 }
 if(save)savePlacedModels();
}
function updateEnergyPickups(allies){
  let save=false;
  for(const model of [...placedModels]){
    if(!model.userData.energyPickup||!model.userData.alive||totalTime<(model.userData.collectAt??0))continue;
    const collector=allies.find(soldier=>soldier.userData.alive&&soldier.visible&&soldier.position.distanceToSquared(model.position)<=blueprints.energyRadius**2);
    if(!collector)continue;
    if(!applySpeedPickup(collector,playerPickupEffects,totalTime,blueprints.energyDuration))continue;
    if(!model.userData.automaticLoot)save=true;
    removePickup(model);
  }
  if(save)savePlacedModels();
}
function hasSpawnClearance(point,key,spacing,ignore){
  const bomb=key===BOMB_KEY,health=key===HEALTH_KEY;
  const clearance=bomb?Math.max(4,blueprints.bombRadius+1):health?Math.max(4,blueprints.pickupRadius+1):4;
  const tooClose=unit=>unit.userData.alive&&unit.position.distanceToSquared(point)<clearance**2;
  if(followers.some(tooClose)||enemyUnits.some(tooClose))return false;
  return !placedModels.some(model=>{
    if(model===ignore)return false;
    const data=model.userData,otherBomb=data.placedModelKey===BOMB_KEY;
    const sameKind=bomb?otherBomb:health?data.healthPickup:data.interactable;
    const gap=Math.max(sameKind?spacing:8,bomb||otherBomb?blueprints.bombRadius+1:0);
    return model.position.distanceToSquared(point)<gap**2;
  });
}
function recycleDistantItems(){
  const bounds=mapBounds(playerCenter(),mapSize);
  for(let i=placedModels.length-1;i>=0;i--){
    const model=placedModels[i],data=model.userData;
    if(!data.ambientSpawn||insideMap(model.position,bounds)||waveSpawnIsVisible(model.position))continue;
    if(enemyHordes.some(h=>h.objective?.source===model)||
       [...companyAnchors.values()].some(anchor=>anchor.lootTarget===model))continue;
    removePickup(model);
  }
}
function findItemSpawnPoint(key,spacing){
  const center=playerCenter(),bounds=mapBounds(center,mapSize,ITEM_MARGIN);
  const occupied=placedModels.filter(m=>m.userData.ambientSpawn).map(m=>m.position);
  for(const state of spawnStates)if(state.pendingPoint)occupied.push(state.pendingPoint);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  return chooseItemSpawn({x:center.x,y:GROUND_Y,z:center.z},bounds,Math.atan2(right.z,right.x),occupied,rand,
    point=>!waveSpawnIsVisible(point)&&hasSpawnClearance(point,key,spacing));
}
function updateItemSpawns(state){
  if(state.busy)return;
  const {key,setting,delay}=state,count=blueprints[setting];
  let existing=0;
  for(const model of placedModels)if(spawnCategory(model.userData)===key)existing++;
  if(existing>count){
    // Keep hand-placed items and avoid despawning visible boxes or active targets.
    for(let i=placedModels.length-1;i>=0&&existing>count;i--){
      const model=placedModels[i],data=model.userData;
      if(!data.automaticLoot||spawnCategory(data)!==key)continue;
      if(enemyHordes.some(horde=>horde.objective?.source===model))continue;
      if(data.interactable&&(waveSpawnIsVisible(model.position)||[...companyAnchors.values()].some(anchor=>anchor.lootTarget===model)))continue;
      removePickup(model);existing--;
    }
  }
  const min=delay?blueprints[delay+"DelayMin"]:lootDelayMin,max=delay?blueprints[delay+"DelayMax"]:lootDelayMax;
  if(!scheduleSpawns(state,Math.max(0,count-existing),totalTime,min,max,rand)||totalTime<state.retryAt)return;
  const spacing=lootSpawnSpacing(mapSize*TILE_SIZE,delay?count:blueprints.squareCount+blueprints.tallCount+blueprints.crateCount);
  const point=findItemSpawnPoint(key,spacing);
  if(!point){state.retryAt=totalTime+1;return}
  state.pendingPoint=point;
  state.busy=true;
  return createPlacedModel(key,point).then(model=>{
    // Recheck positions and the requested count after the model finishes loading.
    const center=playerCenter();
    const current=placedModels.filter(other=>spawnCategory(other.userData)===key).length;
    if(current>blueprints[setting]||!insideMap(point,mapBounds(center,mapSize,ITEM_MARGIN))||waveSpawnIsVisible(point)||point.distanceToSquared(center)<25**2||
       !hasSpawnClearance(point,key,spacing,model)){
      removePickup(model);state.retryAt=totalTime+1;return;
    }
    state.queue.shift();
    model.userData.ambientSpawn=true;
    model.userData.automaticLoot=true;
    if(key!==BOMB_KEY)queueLootIndicator(model);
  }).catch(error=>{console.warn("Could not spawn",key,error);state.retryAt=totalTime+5})
    .finally(()=>{state.busy=false;state.pendingPoint=null});
}
let liquidAuraTexture;
const liquidAuraPosition=new THREE.Vector3(),liquidAuraScale=new THREE.Vector3(),liquidAuraSize=new THREE.Vector3();
function makeLiquidAura(group,mesh,side){
 if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
 const box=mesh.geometry.boundingBox;if(!box||box.isEmpty())return;
 if(!liquidAuraTexture){
   const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
   const ctx=canvas.getContext("2d"),gradient=ctx.createRadialGradient(64,64,4,64,64,64);
   gradient.addColorStop(0,"rgba(255,255,255,1)");gradient.addColorStop(.35,"rgba(255,255,255,.85)");gradient.addColorStop(.65,"rgba(255,255,255,.38)");gradient.addColorStop(1,"rgba(255,255,255,0)");
   ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);liquidAuraTexture=new THREE.CanvasTexture(canvas);liquidAuraTexture.colorSpace=THREE.SRGBColorSpace;
 }
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:liquidAuraTexture,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false}));
 sprite.raycast=()=>{};sprite.renderOrder=31;group.add(sprite);
 group.userData.liquidAura={sprite,mesh,side,center:box.getCenter(new THREE.Vector3()),size:box.getSize(new THREE.Vector3())};
}
function updateLiquidAura(group){
 const aura=group.userData.liquidAura;if(!aura)return;
 const {mesh,sprite,side,center,size}=aura;
 mesh.updateWorldMatrix(true,false);group.updateWorldMatrix(true,false);
 liquidAuraPosition.copy(center).applyMatrix4(mesh.matrixWorld);group.worldToLocal(liquidAuraPosition);sprite.position.copy(liquidAuraPosition);
 mesh.getWorldScale(liquidAuraScale);liquidAuraSize.set(Math.abs(size.x*liquidAuraScale.x),Math.abs(size.y*liquidAuraScale.y),Math.abs(size.z*liquidAuraScale.z));
 const extent=Math.max(liquidAuraSize.x,liquidAuraSize.y,liquidAuraSize.z)*1.35*blueprints[side+"AuraSize"];
 sprite.scale.set(extent,extent,1);
 const selected=blueprints[side+"LiquidColor"];
 sprite.material.color.setHex(selected===0xffffff?(side==="health"?0x70ff3c:0x9b7bff):selected);
 sprite.material.opacity=Math.min(1,blueprints[side+"AuraIntensity"]*.7);sprite.visible=blueprints[side+"AuraIntensity"]>0;
}
function applyLiquidSettings(root){
  root.traverse(mesh=>{if(!mesh.isMesh)return;for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
    const side=material.userData.liquidSide;if(!side)continue;
    const value=blueprints[side+"LiquidColor"],original=material.userData.originalEmissionMap;
    if(value!==0xffffff&&original?.image&&!material.userData.grayscaleEmissionMap){
      const img=original.image,canvas=document.createElement("canvas");canvas.width=img.width;canvas.height=img.height;
      const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      for(let i=0;i<pixels.data.length;i+=4){const y=Math.round(pixels.data[i]*.2126+pixels.data[i+1]*.7152+pixels.data[i+2]*.0722);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=y}
      ctx.putImageData(pixels,0,0);const map=original.clone();map.image=canvas;map.needsUpdate=true;material.userData.grayscaleEmissionMap=map;
    }
    material.emissiveMap=value===0xffffff?original:(material.userData.grayscaleEmissionMap??original);
    material.emissive.setHex(value);material.emissiveIntensity=blueprints[side+"LiquidGlow"];
    material.color.copy(material.userData.originalBaseColor);
    if(value!==0xffffff)material.color.setHex(value).multiplyScalar(.08);
    material.needsUpdate=true;
  }});
}
const builtinTemplates=new Map(),sharedGeometry=new WeakSet();
let dropTemplate,loadingModels=0,completedModels=0;
function droppedCoin(){
  if(!dropTemplate){
    // Match the authored tilt and rim at gameplay scale. One draw per drop.
    const profile=[[0,-.19],[.75,-.19],[.81,-.24],[.98,-.24],[1.07,-.15],[1.07,.15],[.98,.24],[.81,.24],[.75,.19],[0,.19]];
    const geometry=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24);
    const colors=[],palette=[0xe39013,0xffba22,0xffdf65,0xffb514,0x773900,0x773900,0xffdf61,0xffef90,0xe79007,0xffc22a];
    for(let i=0;i<geometry.attributes.position.count;i++)colors.push(...new THREE.Color(palette[i%profile.length]).toArray());
    geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    sharedGeometry.add(geometry);
    dropTemplate=new THREE.Group();
    const disc=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.12}));
    disc.rotation.z=-.51;
    dropTemplate.add(disc);
  }
  return dropTemplate.clone();
}
async function builtinInstance(url){
  if(!builtinTemplates.has(url)){
    loadingModels++;
    builtinTemplates.set(url,gltfLoader.loadAsync(url).then(({scene})=>{
      scene.traverse(m=>{if(m.isMesh)sharedGeometry.add(m.geometry)});
      completedModels++;
      return scene;
    }).catch(error=>{builtinTemplates.delete(url);throw error}).finally(()=>loadingModels--));
  }
  const instance=(await builtinTemplates.get(url)).clone();
  instance.traverse(m=>{
    if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(mat=>mat.clone()):m.material.clone();
  });
  return instance;
}
async function createPlacedModel(modelKey,point,drop=false){
  let result;
  const builtin=builtinModels.get(modelKey);
  if(builtin)result={scene:drop?droppedCoin():await builtinInstance(builtin.url)};
  else if(modelKey.startsWith("imported:")){
    const model=importedModels.get(modelKey.slice(9));
    if(!model)throw new Error("The imported model is no longer in the library.");
    result=await gltfLoader.parseAsync(await model.file.arrayBuffer(),"");
  }else throw new Error("Model not found.");
  const content=result.scene,group=new THREE.Group();
  if(modelKey===HEALTH_KEY||modelKey===SHIELD_KEY||modelKey===INVINCIBLE_KEY){
    const side=modelKey===HEALTH_KEY?"health":modelKey===SHIELD_KEY?"shield":"invincible";
    content.traverse(mesh=>{if(!mesh.isMesh)return;for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
      if(material.name===(side==="shield"?"Shield_Liquid":"Health_Liquid")){material.userData.liquidSide=side;material.userData.originalEmissionMap=material.emissiveMap;material.userData.originalBaseColor=material.color.clone()}
    }});
    applyLiquidSettings(content);
  }
  content.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(content),center=bounds.getCenter(new THREE.Vector3());
  if(bounds.isEmpty())throw new Error("This model has no visible geometry.");
  content.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
  content.traverse(child=>{if(child.isMesh){child.castShadow=!drop;child.receiveShadow=!drop}});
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
    const detectionPulse=ring.clone();
    detectionPulse.geometry=ring.geometry.clone();detectionPulse.material=ring.material.clone();
    detectionPulse.position.y=.045;detectionPulse.material.opacity=.42;detectionPulse.visible=false;detectionPulse.raycast=()=>{};
    group.add(ring,blast,detectionPulse);
    Object.assign(group.userData,{bombRing:ring,blastRing:blast,detectionPulse,alive:true});
    applyBlueprintSettings(group);
  }
  if(modelKey===COIN_KEY){
    Object.assign(group.userData,{coinPickup:true,alive:true,coinAge:0});
    applyBlueprintSettings(group);
  }
  if(modelKey===ENERGY_KEY){group.userData.energyPickup=true;group.userData.alive=true;applyBlueprintSettings(group)}
  if(modelKey===INVINCIBLE_KEY){group.userData.invinciblePickup=true;group.userData.alive=true;applyBlueprintSettings(group)}
  if(modelKey===SHIELD_KEY){group.userData.shieldPickup=true;group.userData.alive=true;applyBlueprintSettings(group)}
  if(modelKey===HEALTH_KEY){
    group.userData.healthPickup=true;
    group.userData.alive=true;
    applyBlueprintSettings(group);
  }
  const isBox=builtin?.isBox||(modelKey.startsWith("imported:")&&/box/i.test(importedModels.get(modelKey.slice(9))?.name??""));
  if(isBox){
    const entries=[];
    content.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const source=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      const cloned=source.map(material=>material.clone());
      mesh.material=Array.isArray(mesh.material)?cloned:cloned[0];
      for(const material of cloned)entries.push({material,color:material.color?.clone(),emissive:material.emissive?.clone(),intensity:material.emissiveIntensity??1});
    });
    group.userData.clickEffectMaterials=entries;
    group.userData.clickEffectPrefix=modelKey===SQUARE_KEY?"square":modelKey===TALL_KEY?"tall":modelKey===CRATE_KEY?"crate":"original";
    prepareBodyGradient(content,bodyGradientUniforms[group.userData.clickEffectPrefix],null);
    const size=bounds.getSize(new THREE.Vector3());
    group.userData.obstacle={halfX:size.x/2,halfZ:size.z/2,height:size.y};
    group.userData.interactable=true;group.userData.alive=true;group.userData.faction="loot";group.userData.hordeColor=0xd5a14a;group.userData.hp=group.userData.maxHp=boxHealth(modelKey);
    makeActorHealthWidget(group,false);group.userData.healthWidget.position.y=size.y+.2;group.userData.healthBarSizeKey=modelKey===TALL_KEY?"tallHealthBarSize":"squareHealthBarSize";
    if(modelKey===TALL_KEY){
      group.userData.healthWidget.userData.alwaysVisible=true;
      showActorHealth(group,group.userData.hp);
    }
    const collision=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-size.x/2,0,-size.z/2),new THREE.Vector3(size.x/2,size.y,size.z/2)),0xffbd4a);
    collision.material.depthTest=false;collision.renderOrder=49;collision.visible=false;collision.raycast=()=>{};group.add(collision);group.userData.collisionDebug=collision;
    const navigation=new THREE.Mesh(new THREE.PlaneGeometry(size.x+NAV_CLEARANCE*2,size.z+NAV_CLEARANCE*2),new THREE.MeshBasicMaterial({color:0xee5e66,transparent:true,opacity:.42,depthTest:false,side:THREE.DoubleSide}));
    navigation.rotation.x=-Math.PI/2;navigation.position.y=.04;navigation.renderOrder=48;navigation.visible=false;navigation.raycast=()=>{};group.add(navigation);group.userData.navigationDebug=navigation;
    applyBlueprintSettings(group);
  }
  if(modelKey===HEALTH_KEY||modelKey===SHIELD_KEY||modelKey===INVINCIBLE_KEY){
    const side=modelKey===HEALTH_KEY?"health":modelKey===SHIELD_KEY?"shield":"invincible";let liquid=null;
    content.traverse(mesh=>{if(mesh.isMesh&&!liquid&&(Array.isArray(mesh.material)?mesh.material:[mesh.material]).some(m=>m.userData.liquidSide===side))liquid=mesh});
    if(liquid){makeLiquidAura(group,liquid,side);updateLiquidAura(group)}
  }
  battle.add(group);placedModels.push(group);return group;
}
function placedRecords(){
  return placedModels.filter(model=>!model.userData.automaticLoot).map(model=>({key:model.userData.placedModelKey,adjustment:model.userData.adjustment,x:model.position.x,z:model.position.z,hp:model.userData.interactable?model.userData.hp:undefined,maxHp:model.userData.interactable?model.userData.maxHp:undefined})).map(record=>({...record,file:importedModels.get(record.key.slice(9))?.name}));
}
async function resolveCustomModels(records){
  for(const record of records){
    if(!record.key.startsWith("imported:")||!record.file)continue;
    const id=record.key.slice(9);
    if(importedModels.has(id)){
      if(importedModels.get(id).name!==record.file)throw new Error("Conflicting model reference.");
      continue;
    }
    const local=[...importedModels.values()].find(m=>m.name===record.file);
    if(local){record.key="imported:"+local.id;continue}
    const response=await fetch("./Models/"+encodeURIComponent(record.file));
    if(!response.ok)throw new Error("Missing model: "+record.file);
    const file=await response.blob();
    await gltfLoader.parseAsync(await file.arrayBuffer(),"");
    importedModels.set(id,{id,name:record.file,file});
  }
}
function savePlacedModels(){
  if(!lootModelsReady||missingPlacements)return;
  try{localStorage.setItem("crownwake.placedModels",JSON.stringify(placedRecords()))}
  catch{$("model-import-status").textContent="The model was placed, but its position could not be saved."}
}
async function restorePlacedModels(){
  let records;try{records=localLevel.models?JSON.parse(localLevel.models):(bundledLevel?.models??[])}catch{return}
  if(!Array.isArray(records))return;
  for(const record of records){
    if(typeof record?.key!=="string"||!Number.isFinite(record.x)||!Number.isFinite(record.z))continue;
    if(Number.isFinite(record.hp)&&record.hp<=0)continue;
    try{
      await resolveCustomModels([record]);
      const model=await createPlacedModel(record.key,record);
      if(record.adjustment){model.userData.adjustment=readAdjustment(record.adjustment);applyBlueprintSettings(model)}
      if(mode!=="title"&&(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.energyPickup))queueLootIndicator(model);
      if(model.userData.interactable&&Number.isFinite(record.hp)){
        const previousMax=Number.isFinite(record.maxHp)&&record.maxHp>0?record.maxHp:BOX_MAX_HEALTH;
        model.userData.hp=Math.min(model.userData.maxHp,record.hp/previousMax*model.userData.maxHp);
        const widget=model.userData.healthWidget;widget.userData.current=model.userData.hp;widget.userData.lagHealth=model.userData.hp;widget.visible=widget.userData.alwaysVisible||model.userData.hp<model.userData.maxHp;
      }
    }catch(error){missingPlacements++;console.warn("Could not restore placed model",error)}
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
$("editor-energy-lock").onclick=()=>{blueprints.energyLocked=!blueprints.energyLocked;refreshEditor()};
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
  const rect=viewport.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  camera.updateMatrixWorld(true);
  raycaster.setFromCamera(pointer,camera);
  return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),new THREE.Vector3());
}
function zoomBattlefield(factor){
  if(mode==="editor"){
    if(gizmo.dragging || editorDrag)return;
    const offset=camera.position.clone().sub(editorCamera.focus);
    offset.setLength(THREE.MathUtils.clamp(offset.length()/factor,10,110));
    camera.position.copy(editorCamera.focus).add(offset);
  }else if(mode==="playing" || mode==="paused"){
    playMagnification=THREE.MathUtils.clamp(playMagnification*factor,.75,2.75);
    applyCameraOffset();
  }else return;
  camera.updateMatrixWorld(true);
  if(mode==="paused" || mode==="editor")updateFloorTiles();
}
const touches=battlefieldTouches({
  mode:()=>mode,zoom:zoomBattlefield,tap:pointerWorld,
  interruptDrag(){
    if(gizmo.dragging)gizmo.cancel();
    if(editorDrag?.placed && editorDrag.moved)savePlacedModels();
    editorDrag=null;
    canvas.classList.remove("editor-dragging");
  }
});
canvas.addEventListener("pointerdown",event=>{
  if(event.pointerType==="touch"){
    canvas.setPointerCapture(event.pointerId);
    touches.down(event);
    if(!event.isPrimary)return;
  }else if(mode!=="editor")pointerWorld(event);
  if(mode==="editor"&&editorSimulation&&event.button===0&&!editorDrag){
    const point=editorGroundPoint(event);if(!point)return;
    editorDrag={pointerId:event.pointerId,point,previewCommand:true,startX:event.clientX,startY:event.clientY,moved:false};
    canvas.setPointerCapture(event.pointerId);return;
  }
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
  if(event.pointerType==="touch")touches.move(event);
  if(mode!=="editor")return;
  if(!editorDrag&&gizmo.move(event))return;
  if(!editorDrag||editorDrag.pointerId!==event.pointerId)return;
  const point=editorGroundPoint(event);
  if(!point)return;
  if(editorDrag.previewCommand){
    if(!editorDrag.moved&&!passedDragThreshold(event))return;
    editorDrag.moved=true;
    const offset=editorDrag.point.clone().sub(point);
    editorCamera.focus.add(offset);camera.position.add(offset);editorDrag.point.copy(point);
  }else if(editorDrag.placed){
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
  if(editorDrag.previewCommand&&event.type==="pointerup"&&!editorDrag.moved&&!passedDragThreshold(event)){
    const destination=editorGroundPoint(event);
    if(destination){
      const company=ensureCompanyLayout().find(group=>group.soldiers.length);
      if(company){selectCompany(company.groupIndex);issueCompanyOrder(destination,false,true)}
    }
  }
  if(editorDrag.placed){
    if(editorDrag.moved)savePlacedModels();
    else if(event.type==="pointerup"&&!passedDragThreshold(event))selectPlacement(editorDrag.placed);
  }
  editorDrag=null;canvas.classList.remove("editor-dragging");
  if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener("pointerup",endEditorDrag);
canvas.addEventListener("pointercancel",endEditorDrag);
for(const type of ["pointerup","pointercancel","lostpointercapture"]){
  canvas.addEventListener(type,event=>touches.end(event));
}
window.addEventListener("blur",touches.cancel);
canvas.addEventListener("wheel",event=>{
  if(event.ctrlKey || event.metaKey || !["playing","paused","editor"].includes(mode))return;
  event.preventDefault();
  const units=event.deltaMode===1?16:event.deltaMode===2?viewHeight:1;
  zoomBattlefield(Math.exp(-event.deltaY*units*.001));
},{passive:false});
canvas.addEventListener("pointermove",event=>{
  if(event.pointerType!=="touch")hoverTacticalGrid(event);
});
canvas.addEventListener("pointerleave",()=>{setHoveredLoot(null);setHoveredEnemy(null)});
const actionIcons={
  home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z"/>',
  pause:'<path d="M8 5h3v14H8zM14 5h3v14h-3z"/>',
  play:'<path d="M8 4v16l12-8z"/>',
  restart:'<path d="M4 5v5h5"/><path d="M5 10a8 8 0 1 1 2 7"/>',
  editor:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  sound:'<path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6"/>',
  mute:'<path d="M4 10v4h4l5 4V6L8 10zM16 10l4 4m0-4-4 4"/>',
  fullscreen:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  exitFullscreen:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>'
};
function setActionIcon(id,icon,label){
  const button=$(id);
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+actionIcons[icon]+'</svg>';
  button.setAttribute("aria-label",label);
  button.title=label;
}
setActionIcon("game-home","home","Back to Home");
setActionIcon("restart","restart","Restart game");
setActionIcon("editor-open","editor","Open editor");
function syncPauseStatus(){
  const paused=mode==="paused",label=paused?STR.resumeGame:STR.pause;
  $("pause-status").hidden=!paused;
  setActionIcon("pause",paused?"play":"pause",label);
  $("pause").setAttribute("aria-label",label);
}
function togglePause(forcePaused){
  if(coop)return;
  const shouldPause=forcePaused??mode==="playing";
  if(shouldPause&&mode==="playing"){
    setHoveredLoot(null);mode="paused";syncPauseStatus();
    sounds.music.pause();
  }else if(!shouldPause&&mode==="paused"){
    mode="playing";syncPauseStatus();
    if(audioOn)sounds.music.play().catch(()=>{});
  }
}
// Freeze the round when a mobile browser sends the page to the background.
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){
    touches.cancel();
    if(mode==="playing")togglePause(true);
  }
});
addEventListener("keydown",e=>{if(mode==="title"||coop)return;if(e.code==="Space"&&mode!=="editor"){e.preventDefault();mode==="map"?closeMap():mode==="playing"&&openMap()}if(e.code==="Escape"){if(gizmo.dragging)gizmo.cancel();else if(mode==="editor")closeEditor();else if(mode==="paused")togglePause(false);else if(selectedCompanyId!==null)clearTacticalSelection();else if(mode==="map")closeMap();else if(mode==="companies")closeCompanies()}});
$("return").onclick=closeMap;
const heroSelect=$("editor-hero");
for(const hero of heroes){
  const label="CH "+String(hero.id).padStart(2,"0")+" - "+hero.name.slice(4);
  heroSelect.add(new Option(label,hero.id));
}
function markActiveHero(){
  heroSelect.value=activeHeroId;
  for(const option of heroSelect.options){
    option.text=option.text.replace(" (active)","")+(Number(option.value)===activeHeroId?" (active)":"");
  }
}
markActiveHero();
const heroControls=attributes.slice(0,5).map(([key,name,min,max,step])=>{
  const control=document.createElement("input"),label=document.createElement("label");
  const output=document.createElement("output"),span=document.createElement("span");
  Object.assign(control,{type:"range",id:"hero-"+key,min,max,step});
  label.className="editor-control";
  label.htmlFor=control.id;
  span.textContent=name;
  label.append(span,output);
  $("hero-controls").append(label,control);
  control.oninput=()=>{
    const id=Number(heroSelect.value);
    heroTarget(id,key)[heroField(id,key)]=control.valueAsNumber;
    if(id===activeHeroId)refreshEditor();
    else refreshHeroControls();
  };
  return {key,control,output};
});
function refreshHeroControls(){
  const id=Number(heroSelect.value);
  for(const {key,control,output} of heroControls){
    const value=heroTarget(id,key)[heroField(id,key)];
    control.value=value;
    output.textContent=value+(key==="chSeekSpeed"||key==="chAttackRate"?"\u00d7":"");
  }
  $("editor-round-seconds").value=blueprints.roundSeconds;
  $("editor-round-seconds-value").textContent=formatTime(blueprints.roundSeconds);
}
heroSelect.onchange=refreshHeroControls;
$("editor-round-seconds").oninput=event=>{
  blueprints.roundSeconds=event.target.valueAsNumber;
  refreshHeroControls();
};
function refreshEditor(){
  refreshHeroControls();
  const texture=gridGroundMaterial.map;
  if(texture.image.dataset.palette!==blueprints.floorColor+":"+blueprints.gridColor){
    paintGrid(texture.image);
    texture.needsUpdate=true;
  }
  for(const group of document.querySelectorAll("[data-floor-key]")){
    const current=blueprints[group.dataset.floorKey];
    for(const button of group.children){
      button.setAttribute("aria-pressed",String(Number(button.dataset.color)===current));
    }
    group.previousElementSibling.querySelector("output").textContent=colourHex(current);
  }
  for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
    const preview=enColourSlotPreview?.horde===i?enColourSlotPreview:null;
    const value=preview?(part==="primary"?preview.primary:preview.secondary):blueprints["enHorde"+i+(part==="primary"?"Color":"SecondaryColor")];
    const current=$("en-horde-"+part+"-current-"+i),hex="#"+value.toString(16).padStart(6,"0").toUpperCase();
    current.querySelector(".current-colour-swatch").style.backgroundColor=hex;current.querySelector("output").textContent=hex;
    for(const button of $("en-horde-"+part+"-colors-"+i).querySelectorAll(".body-color-slot"))button.setAttribute("aria-pressed",String(Number(button.dataset.lastShade??button.dataset.color)===value));
  }
  for(const sync of trailControls)sync();
  for(const side of ["ch","en"])$("editor-"+side+"-permanent-outline").checked=blueprints[side+"PermanentOutline"];
  for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
    const key="chHorde"+i+(part==="primary"?"Color":"SecondaryColor");
    const preview=colourSlotPreview?.horde===i?colourSlotPreview:null;
    const value=preview?(part==="primary"?preview.primary:preview.secondary):blueprints[key];
    const current=$("ch-horde-"+part+"-current-"+i),hex="#"+value.toString(16).padStart(6,"0").toUpperCase();
    current.querySelector(".current-colour-swatch").style.backgroundColor=hex;
    current.querySelector("output").textContent=hex;
    for(const button of $("ch-horde-"+part+"-colors-"+i).querySelectorAll(".body-color-slot")){
      button.setAttribute("aria-pressed",String(Number(button.dataset.lastShade??button.dataset.color)===value));
    }
  }
  for(const side of ["health","shield"])for(const button of $("editor-"+side+"-liquid-colors").querySelectorAll("button"))button.setAttribute("aria-pressed",String(Number(button.dataset.color)===blueprints[side+"LiquidColor"]));
  for(const side of ["ch","en"])for(const kind of ["Health","Shield"]){const group=$("editor-"+side+"-"+kind.toLowerCase()+"-colors");for(const button of group.querySelectorAll("button"))button.setAttribute("aria-pressed",String(Number(button.dataset.color)===blueprints[side+kind+"Color"]))}
  for(const side of Object.keys(bodyGradientUniforms)){const value=blueprints[side+"BodyGradient"];$("editor-"+side+"-body-gradient").value=value;$("editor-"+side+"-body-gradient-value").textContent=value+"%";}
  for(const group of document.querySelectorAll("[data-body-effect]")){
    const prefix=group.dataset.bodyEffect;
    for(const property of ["Intensity","Glow","Duration"]){const key=prefix+"Body"+property;const input=group.querySelector("input[data-body-property="+property+"]");if(input){input.value=blueprints[key];input.previousElementSibling.querySelector("output").textContent=blueprints[key].toFixed(2)}}
    for(const button of group.querySelectorAll(".body-color-slot"))button.setAttribute("aria-pressed",String(Number(button.dataset.color)===blueprints[prefix+"BodyColor"]));
  }
  $("editor-energy-lock").setAttribute("aria-pressed",String(blueprints.energyLocked));
  for(const [name,value] of [["width",enemyAlertWidth],["height",enemyAlertHeight],["text",enemyAlertText]]){$("editor-en-alert-"+name).value=value;$("editor-en-alert-"+name+"-value").textContent=value+" px"}
  $("editor-en-alert-lock").setAttribute("aria-pressed",String(enemyAlertLocked));$("editor-en-show-alert").checked=showEnemyAlert;
  $("editor-show-en-hud").checked=showEnemyHordeHud;
  $("editor-hud-size").value=hordeHudSize;$("editor-hud-size-value").textContent=Math.round(hordeHudSize*100)+"%";
  $("editor-hud-offset").value=hordeHudOffset;$("editor-hud-offset-value").textContent=hordeHudOffset+" px";
  syncScaleLocks();
  for(const lock of document.querySelectorAll("[data-rotation-lock]"))lock.setAttribute("aria-pressed",String(blueprints[lock.dataset.rotationLock]));
  $("editor-show-rings").checked=showRings;
  for(const [id,key] of [["ch-roam","showChRoamRing"],["en-roam","showEnRoamRing"],["attack","showAttackRing"],["detection","showDetectionRing"],["evade","showEvadeRing"]])$("editor-show-"+id+"-ring").checked=ringVisibility[key];
  $("editor-show-navigation").checked=showNavigation;$("editor-show-collision").checked=showCollision;
  $("editor-show-indicator").checked=showIndicator;
  $("editor-show-indicator-block").checked=showIndicatorBlock;
  $("editor-loot-show-indicator").checked=lootIndicatorSettings.lootShowIndicator;
  $("editor-loot-show-indicator-block").checked=lootIndicatorSettings.lootShowIndicatorBlock;
  $("editor-loot-alert-show").checked=lootIndicatorSettings.lootAlertShow;
  for(const [name,key] of [["width","lootAlertWidth"],["height","lootAlertHeight"],["text","lootAlertText"]]){$("editor-loot-alert-"+name).value=lootIndicatorSettings[key];$("editor-loot-alert-"+name+"-value").textContent=lootIndicatorSettings[key]+" px"}
  $("editor-loot-alert-lock").setAttribute("aria-pressed",String(lootIndicatorSettings.lootAlertLocked));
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
  for(const [field,value] of [["distance",chChargeDistance],["delay",chChargeDelay],["speed",chChargeSpeed]]){$("editor-ch-charge-"+field).value=value;$("editor-ch-charge-"+field+"-value").textContent=value}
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
  $("editor-coin-show-ranges").checked=blueprints.coinShowRanges;
  $("editor-energy-slot").value=blueprints.energyFloatOnly?"float":"spin-float";$("editor-energy-spin-speed").disabled=blueprints.energyFloatOnly;
  $("editor-bomb-slot").value=blueprints.bombFloatOnly?"float":"spin-float";$("editor-bomb-spin-speed").disabled=blueprints.bombFloatOnly;
  $("editor-health-slot").value=blueprints.healthFloatOnly?"float":"spin-float";
  $("editor-health-spin-speed").disabled=blueprints.healthFloatOnly;
  $("editor-bomb-debug-rings").checked=blueprints.bombDebugRings;
  $("editor-coin-animation").checked=blueprints.coinAnimation;
  $("editor-coin-animation-fields").disabled=!blueprints.coinAnimation;
  $("editor-bomb-blast-radius").min=blueprints.bombRadius;
  $("editor-health-delay-color").value="#"+blueprints.healthDelayColor.toString(16).padStart(6,"0");
  for(const [id,key,suffix] of blueprintFields){
    $("editor-"+id).value=blueprints[key];
    $("editor-"+id+"-value").textContent=Number(blueprints[key].toFixed(2))+suffix;
  }
  for(const type of ["health","bomb","energy"]){
    const min=blueprints[type+"DelayMin"],max=blueprints[type+"DelayMax"],id="editor-"+type+"-delay-";
    $(id+"min").value=min;$(id+"max").value=max;
    $(id+"value").textContent=min+"–"+max+" s";
    $(id+"range").style.setProperty("--from",min/60*100+"%");
    $(id+"range").style.setProperty("--to",max/60*100+"%");
  }
  for(const model of placedModels){applyBlueprintSettings(model);if(model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup)applyLiquidSettings(model)}
  updateBlueprintAnimations(0);
  $("editor-map-size").value=mapSize;$("editor-map-size-value").textContent=mapSize+" × "+mapSize;
  for(const [name,value] of [["horde-count",hordeCount],["spawn-separation",spawnSeparation],["en-roam-interval",enRoamInterval],["ch-roam",CH_ROAM_RADIUS],["en-roam",EN_ROAM_RADIUS],["attack",CH_ATTACK_RADIUS],["detection",EN_DETECTION_RADIUS],["thickness",ringThickness],["zoom",cameraZoom],["fog",scene.fog.density],["indicator-length",indicatorLength],["indicator-thickness",indicatorThickness],["indicator-glow",indicatorGlow],["blob-length",blobLength],["indicator-extent",indicatorExtent],["indicator-timing",indicatorTiming],["en-sway",soldierSettings.enSway],["ch-sway",soldierSettings.chSway],["en-roam-speed",soldierSettings.enRoamSpeed],["en-seek-speed",soldierSettings.enSeekSpeed],["en-damage",soldierSettings.enDamage],["en-size",soldierSettings.enSize],["en-health",soldierSettings.enHealth],["ch-health",soldierSettings.chHealth],["ch-soldier-count",soldierSettings.chSoldierCount],["ch-roam-speed",soldierSettings.chRoamSpeed],["ch-seek-speed",soldierSettings.chSeekSpeed],["ch-damage",soldierSettings.chDamage],["ch-size",soldierSettings.chSize]]){
    $("editor-"+name).value=value;
    $("editor-"+name+"-value").textContent=value.toFixed(name==="fog"?3:(name.includes("damage")||name==="horde-count"||name==="ch-soldier-count"||name==="en-soldier-min"||name==="en-soldier-max"||name==="spawn-separation"||name==="en-roam-interval"||name==="en-roam-distance"||(name==="indicator-thickness"||name==="indicator-length"||name==="blob-length"))?0:name==="thickness"||name==="zoom"||name==="indicator-glow"||name.includes("speed")||name.includes("sway")||name.includes("size")?2:1);
  }
  $("editor-en-soldier-min").value=soldierSettings.enSoldierMin;$("editor-en-soldier-max").value=soldierSettings.enSoldierMax;
  $("editor-en-soldier-value").textContent=soldierSettings.enSoldierMin+"–"+soldierSettings.enSoldierMax;
  $("editor-en-soldier-range").style.setProperty("--from",(soldierSettings.enSoldierMin/20*100)+"%");$("editor-en-soldier-range").style.setProperty("--to",(soldierSettings.enSoldierMax/20*100)+"%");
  $("editor-counts-en-min").value=soldierSettings.enSoldierMin;$("editor-counts-en-max").value=soldierSettings.enSoldierMax;
  $("editor-counts-en-value").textContent=soldierSettings.enSoldierMin+"–"+soldierSettings.enSoldierMax;
  $("editor-counts-en-range").style.setProperty("--from",soldierSettings.enSoldierMin/20*100+"%");$("editor-counts-en-range").style.setProperty("--to",soldierSettings.enSoldierMax/20*100+"%");
  for(const field of ["health-count","shield-count","invincible-count","energy-count","bomb-count","square-count","tall-count","crate-count","ch-soldier-count"]){
    $("editor-counts-"+field).value=$("editor-"+field).value;
    $("editor-counts-"+field+"-value").textContent=$("editor-"+field+"-value").textContent;
  }
  $("editor-coin-drop-min").value=blueprints.coinDropMin;$("editor-coin-drop-max").value=blueprints.coinDropMax;
  $("editor-coin-drop-value").textContent=blueprints.coinDropMin+"–"+blueprints.coinDropMax;
  $("editor-coin-drop-range").style.setProperty("--from",blueprints.coinDropMin/COIN_DROP_LIMIT*100+"%");$("editor-coin-drop-range").style.setProperty("--to",blueprints.coinDropMax/COIN_DROP_LIMIT*100+"%");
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
    anchor.roamRing.visible=mode!=="title"&&showRings&&ringVisibility.showChRoamRing&&anchor.ringsActive!==false;anchor.rangeRing.visible=mode!=="title"&&showRings&&ringVisibility.showAttackRing&&anchor.ringsActive!==false;
  }
  for(const horde of enemyHordes){
    updateRing(horde.roamRing,EN_ROAM_RADIUS);updateRing(horde.rangeRing,EN_DETECTION_RADIUS);updateRing(horde.evadeRing,EN_DETECTION_RADIUS*.75);
    horde.evadeRing.visible=mode!=="title"&&showRings&&ringVisibility.showEvadeRing&&horde.ringsActive!==false;
    horde.roamRing.visible=mode!=="title"&&showRings&&ringVisibility.showEnRoamRing&&horde.ringsActive!==false;horde.rangeRing.visible=mode!=="title"&&showRings&&ringVisibility.showDetectionRing&&horde.ringsActive!==false;
  }
}
let editorPreviousMode="playing",editorSimulation=false,debugActive=false;
const performanceTracker=createPerformanceTracker();
let previousFrame=null;
let trailPreview=null,trailPreviewSide=null,trailPreviewTime=0;
function updateTrailPreview(dt){
  const section=["ch","en"].find(side=>{
    const input=$("editor-"+side+"-trail-enabled");
    return mode==="editor"&&input&&[...function*(node){while(node){if(node.tagName==="DETAILS")yield node;node=node.parentElement}}(input)].every(section=>section.open);
  });
  if(!section){
    if(trailPreview){battle.remove(trailPreview);trailPreview=null;trailPreviewSide=null}
    return null;
  }
  if(!trailPreview||trailPreviewSide!==section){
    if(trailPreview)battle.remove(trailPreview);
    const source=section==="ch"?followers.find(a=>a.visible):enemyUnits.find(a=>a.visible);
    const visual=source?.children.find(child=>child.userData.characterVisual)?.clone(true)??characterVisual(section==="ch"?"playerServant":"enemyServant");
    if(!visual)return null;
    visual.userData.characterVisual=true;
    trailPreview=new THREE.Group();trailPreview.userData={alive:true,faction:section==="ch"?"player":"enemy"};
    trailPreview.add(visual);trailPreviewSide=section;battle.add(trailPreview);trailPreviewTime=0;
  }
  trailPreviewTime+=dt;
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion).setY(0).normalize();
  trailPreview.position.copy(editorCamera.focus).addScaledVector(right,-2+Math.sin(trailPreviewTime*2)*2);
  trailPreview.position.y=GROUND_Y;
  return trailPreview;
}
function openEditor(){
  if(coop)return;
  if(mode!=="playing"&&mode!=="paused")return;
  editorPreviousMode=mode;clearTacticalSelection();
  editorCamera={focus:gameplayCameraFocus.clone(),focusAtOpen:gameplayCameraFocus.clone(),position:camera.position.clone(),quaternion:camera.quaternion.clone()};
  mode="editor";editorSimulation=false;$("editor-live-preview").textContent="Preview battle";$("editor-live-preview").setAttribute("aria-pressed","false");$("editor-simulation").textContent=debugActive?"Exit debug":"Run debug";$("debug-panel").classList.add("hidden");canvas.classList.add("editor-panning");
  $("editor-error").classList.add("hidden");
  $("editor-panel").classList.remove("hidden");
  $("hud").classList.add("editing");sounds.music.pause();renderHordeColourSlots();renderEnHordeColourSlots();refreshEditor();$("editor-close").focus();
}
function closeEditor(keepSettings=false){
  if(mode!=="editor")return;
  enColourSlotPreview=null;chosenEnColourSlot=null;deleteEnColourSlotNumber=null;enColourLoad.disabled=true;enColourStatus.textContent="";
  colourSlotPreview=null;
  chosenColourSlot=null;deleteColourSlotNumber=null;colourLoad.disabled=true;colourStatus.textContent="";
  renderHordeColourSlots();
  selectPlacement(null);
  editorSimulation=false;$("preview-performance-fps").textContent="Paused";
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
$("editor-live-preview").onclick=()=>{
  editorSimulation=!editorSimulation;
  if(editorSimulation){previousFrame=null;performanceTracker.start(performance.now())}
  $("preview-performance").hidden=false;
  if(!editorSimulation)$("preview-performance-fps").textContent="Paused";
  $("editor-live-preview").textContent=editorSimulation?"Pause preview":"Preview battle";
  $("editor-live-preview").setAttribute("aria-pressed",String(editorSimulation));
};
$("preview-performance-export").onclick=()=>{
  const report={...performanceTracker.report(),capturedAt:new Date().toISOString(),viewport:{width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio}};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="horde-performance.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("editor-simulation").onclick=()=>{
  if(debugActive){debugActive=false;$("debug-panel").classList.add("hidden");closeEditor();return}
  debugActive=true;editorPreviousMode="playing";closeEditor(true);updateDebugPanel();
};
const spawnPoint=({x,z})=>({x,z});
wireLevelFiles({
  ready:levelReady,validate:checkLevel,checkAssets:resolveCustomModels,
  snapshot:()=>{
    if(missingPlacements)throw new Error("Some placed models failed to load. Restore the missing GLB files and refresh before exporting.");
    return {format:"crownwake-level",version:1,settings:currentEditorSettings(),models:placedRecords(),
    scene:{player:spawnPoint(playerCenter()),enemies:enemyHordes.map(h=>spawnPoint(h.position)),sky:skyLight.intensity,sun:sun.intensity}};
  }
});
const editorSlotsKey="crownwake.editorSlots";
function readEditorSlots(){
  const data=JSON.parse(localStorage.getItem(editorSlotsKey)||"[]");
  if(!Array.isArray(data))throw new Error("Invalid slot data");
  return data;
}
function renderEditorSlots(){
  const list=$("editor-slot-list");list.replaceChildren();
  let slots;
  try{slots=readEditorSlots()}catch{$("editor-slot-status").textContent="Could not read saved slots.";return}
  if(!slots.length){list.textContent="No saved slots yet.";return}
  for(const slot of slots){
    const button=document.createElement("button");button.type="button";
    button.textContent="Slot "+slot.number;
    button.onclick=()=>{
      if(!slot.settings||typeof slot.settings!=="object"){$("editor-slot-status").textContent="This slot could not be loaded.";return}
      applyEditorSettings({...defaultEditorSettings,...slot.settings});
      updateFloorTiles();refreshEditor();
      $("editor-slot-status").textContent="Slot "+slot.number+" loaded. Press Save to keep these settings.";
    };
    list.append(button);
  }
}
$("editor-save-slot").onclick=()=>{
  try{
    const slots=readEditorSlots();
    const number=slots.reduce((max,slot)=>Math.max(max,Number.isSafeInteger(slot.number)?slot.number:0),0)+1;
    slots.push({number,settings:currentEditorSettings()});
    localStorage.setItem(editorSlotsKey,JSON.stringify(slots));
    $("editor-slot-status").textContent="Saved slot "+number+".";
    if(!$("editor-slot-list").hidden)renderEditorSlots();
  }catch{$("editor-slot-status").textContent="Could not save the slot. Check browser storage."}
};
$("editor-load-slots").onclick=()=>{
  const list=$("editor-slot-list");list.hidden=!list.hidden;
  $("editor-load-slots").setAttribute("aria-expanded",String(!list.hidden));
  if(!list.hidden)renderEditorSlots();
};
$("editor-open").onclick=openEditor;
$("editor-close").onclick=closeEditor;
$("editor-done").onclick=()=>{
  colourSlotPreview=null;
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
$("editor-ch-charge-distance").oninput=event=>{chChargeDistance=Number(event.target.value);refreshEditor()};
$("editor-ch-charge-delay").oninput=event=>{chChargeDelay=Number(event.target.value);refreshEditor()};
$("editor-ch-charge-speed").oninput=event=>{chChargeSpeed=Number(event.target.value);refreshEditor()};
$("editor-en-charge-distance").oninput=event=>{enChargeDistance=Number(event.target.value);refreshEditor()};
$("editor-en-charge-delay").oninput=event=>{enChargeDelay=Number(event.target.value);refreshEditor()};
$("editor-en-charge-speed").oninput=event=>{enChargeSpeed=Number(event.target.value);refreshEditor()};
for(const type of blueprintTypes){
  $("editor-"+type+"-animation").onchange=event=>{
    blueprints[type+"Animation"]=event.target.checked;
    refreshEditor();
  };
}
$("editor-coin-show-ranges").onchange=event=>{blueprints.coinShowRanges=event.target.checked;refreshEditor()};
$("editor-energy-slot").onchange=event=>{blueprints.energyFloatOnly=event.target.value==="float";refreshEditor()};
$("editor-bomb-slot").onchange=event=>{blueprints.bombFloatOnly=event.target.value==="float";refreshEditor()};
$("editor-health-slot").onchange=event=>{blueprints.healthFloatOnly=event.target.value==="float";refreshEditor()};
$("editor-bomb-debug-rings").onchange=event=>{blueprints.bombDebugRings=event.target.checked};
$("editor-coin-animation").onchange=event=>{blueprints.coinAnimation=event.target.checked;refreshEditor()};
// The border follows the most recently opened subclass, not its ancestors.
document.getElementById("editor-panel").addEventListener("click",event=>{
  const summary=event.target.closest("summary"),section=summary?.parentElement;
  if(!section?.classList.contains("editor-subgroup"))return;
  if(summary.textContent.trim()==="Colour management"){renderHordeColourSlots();renderEnHordeColourSlots()}
  requestAnimationFrame(()=>{
    document.querySelectorAll(".editor-subgroup-active").forEach(item=>item.classList.remove("editor-subgroup-active"));
    const active=section.open?section:section.parentElement?.closest(".editor-subgroup[open]");
    active?.classList.add("editor-subgroup-active");
  });
},true);
for(const side of Object.keys(bodyGradientUniforms)){
  $("editor-"+side+"-body-gradient").oninput=event=>{
    blueprints[side+"BodyGradient"]=Number(event.target.value);
    bodyGradientUniforms[side].value=blueprints[side+"BodyGradient"]/100;
    refreshEditor();
  };
}
// Slot previews affect rendering only until Load applies them to the editor.
let colourSlotPreview=null;
function updateCompanyBodyColor(actor){
  const data=actor.userData,id=data.companyId;
  if(data.faction!=="player"||id<0||id>7||!data.damageMaterials)return;
  const preview=colourSlotPreview?.horde===id+1?colourSlotPreview:null;
  const color=preview?.primary??blueprints["chHorde"+(id+1)+"Color"];
  const secondary=preview?.secondary??blueprints["chHorde"+(id+1)+"SecondaryColor"];
  if(data.appliedCompanyColor===color&&data.appliedCompanySecondaryColor===secondary&&data.appliedCompanyMaterials===data.damageMaterials)return;
  for(const entry of data.damageMaterials){
    entry.baseColor?.setHex(color);
    entry.material.color?.setHex(color);
  }
  prepareBodyGradient(actor.children.find(child=>child.userData.characterVisual),bodyGradientUniforms.ch,.12,secondary);
  data.appliedCompanyColor=color;data.appliedCompanySecondaryColor=secondary;data.appliedCompanyMaterials=data.damageMaterials;
}
const hordeColourSlotsKey="crownwake.chHordeColourSlots";
function readHordeColourSlots(){
  const stored=localStorage.getItem(hordeColourSlotsKey);
  if(stored===null)return [];
  const slots=JSON.parse(stored);
  if(!Array.isArray(slots)||!slots.every(slot=>Number.isSafeInteger(slot.number)&&slot.number>0&&
    [slot.primary,slot.secondary].every(value=>Number.isInteger(value)&&value>=0&&value<=0xffffff)))throw new Error("Invalid colour slots");
  return slots;
}
const colourTarget=$("ch-colour-slot-horde"),colourList=$("ch-colour-slot-list"),colourStatus=$("ch-colour-slot-status");
const colourLoad=$("ch-colour-slot-apply"),colourDelete=$("ch-colour-slot-delete");
let chosenColourSlot=null,deleteColourSlotNumber=null;
function colourHex(value){return "#"+value.toString(16).padStart(6,"0")}
function renderHordeColourSlots(){
  colourList.replaceChildren();
  colourDelete.disabled=!chosenColourSlot;
  const armed=chosenColourSlot!==null&&deleteColourSlotNumber===chosenColourSlot.number;
  colourDelete.classList.toggle("is-armed",armed);
  colourDelete.setAttribute("aria-label",armed?"Confirm delete slot "+chosenColourSlot.number:"Delete selected colour slot");
  colourDelete.title=armed?"Press again to delete slot "+chosenColourSlot.number:"Delete selected colour slot";
  let slots;
  try{slots=readHordeColourSlots()}catch{colourStatus.textContent="Could not read colour slots.";colourLoad.disabled=true;return}
  if(chosenColourSlot&&!slots.some(slot=>slot.number===chosenColourSlot.number)){chosenColourSlot=null;deleteColourSlotNumber=null;colourSlotPreview=null;colourLoad.disabled=true;colourDelete.disabled=true}
  if(!slots.length){colourList.textContent="No colour slots saved yet.";colourLoad.disabled=true;return}
  for(const slot of slots){
    const button=document.createElement("button");button.type="button";button.className="horde-colour-saved-slot";
    button.setAttribute("aria-pressed",String(chosenColourSlot?.number===slot.number));
    button.classList.toggle("delete-armed",deleteColourSlotNumber===slot.number);
    button.setAttribute("aria-label","Slot "+slot.number+", primary "+colourHex(slot.primary)+", secondary "+colourHex(slot.secondary));
    const label=document.createElement("span");label.textContent="Slot "+slot.number;
    const swatches=document.createElement("span");swatches.className="horde-colour-swatches";swatches.setAttribute("aria-hidden","true");
    for(const color of [slot.primary,slot.secondary]){const chip=document.createElement("i");chip.style.backgroundColor=colourHex(color);swatches.append(chip)}
    button.append(label,swatches);
    button.onclick=()=>{
      deleteColourSlotNumber=null;
      chosenColourSlot=slot;
      colourSlotPreview={horde:Number(colourTarget.value),primary:slot.primary,secondary:slot.secondary};
      colourLoad.disabled=false;
      colourStatus.textContent="Previewing slot "+slot.number+". Select Load to apply it.";
      renderHordeColourSlots();
      refreshEditor();
    };
    colourList.append(button);
  }
}
$("ch-colour-slot-save").onclick=()=>{
  const horde=Number(colourTarget.value);
  try{
    const slots=readHordeColourSlots();
    const number=slots.reduce((max,slot)=>Math.max(max,slot.number),0)+1;
    slots.push({number,primary:blueprints["chHorde"+horde+"Color"],secondary:blueprints["chHorde"+horde+"SecondaryColor"]});
    localStorage.setItem(hordeColourSlotsKey,JSON.stringify(slots));
    chosenColourSlot=null;deleteColourSlotNumber=null;colourSlotPreview=null;colourLoad.disabled=true;
    colourStatus.textContent="Saved Horde "+horde+" colours to slot "+number+".";
    renderHordeColourSlots();
  }catch{colourStatus.textContent="Could not save colour slot. Check browser storage."}
};
colourTarget.onchange=()=>{
  deleteColourSlotNumber=null;
  chosenColourSlot=null;colourSlotPreview=null;colourLoad.disabled=true;colourStatus.textContent="";
  renderHordeColourSlots();refreshEditor();
};
colourLoad.onclick=()=>{
  if(!chosenColourSlot)return;
  deleteColourSlotNumber=null;
  const horde=Number(colourTarget.value);
  blueprints["chHorde"+horde+"Color"]=chosenColourSlot.primary;
  blueprints["chHorde"+horde+"SecondaryColor"]=chosenColourSlot.secondary;
  colourSlotPreview=null;
  colourStatus.textContent="Slot "+chosenColourSlot.number+" loaded for Horde "+horde+". Use the main Save button to keep it.";
  chosenColourSlot=null;colourLoad.disabled=true;renderHordeColourSlots();refreshEditor();
};
colourDelete.onclick=()=>{
  if(!chosenColourSlot)return;
  const number=chosenColourSlot.number;
  if(deleteColourSlotNumber!==number){
    deleteColourSlotNumber=number;
    colourStatus.textContent="Slot "+number+" selected for deletion. Press the bin again to delete it.";
    renderHordeColourSlots();
    return;
  }
  try{
    const slots=readHordeColourSlots(),remaining=slots.filter(slot=>slot.number!==number);
    if(remaining.length===slots.length)throw new Error("Slot no longer exists");
    localStorage.setItem(hordeColourSlotsKey,JSON.stringify(remaining));
    deleteColourSlotNumber=null;chosenColourSlot=null;colourSlotPreview=null;colourLoad.disabled=true;
    colourStatus.textContent="Slot "+number+" deleted.";
    renderHordeColourSlots();refreshEditor();
  }catch{colourStatus.textContent="Could not delete the colour slot. Check browser storage."}
};
let enColourSlotPreview=null;
const enColourTarget=$("en-colour-slot-horde"),enColourList=$("en-colour-slot-list"),enColourStatus=$("en-colour-slot-status");
const enColourLoad=$("en-colour-slot-apply"),enColourDelete=$("en-colour-slot-delete");
let chosenEnColourSlot=null,deleteEnColourSlotNumber=null;
function renderEnHordeColourSlots(){
  enColourList.replaceChildren();
  enColourDelete.disabled=!chosenEnColourSlot;
  const armed=chosenEnColourSlot!==null&&deleteEnColourSlotNumber===chosenEnColourSlot.number;
  enColourDelete.classList.toggle("is-armed",armed);
  enColourDelete.setAttribute("aria-label",armed?"Confirm delete slot "+chosenEnColourSlot.number:"Delete selected colour slot");
  enColourDelete.title=armed?"Press again to delete slot "+chosenEnColourSlot.number:"Delete selected colour slot";
  let slots;
  try{slots=readHordeColourSlots()}catch{enColourStatus.textContent="Could not read colour slots.";enColourLoad.disabled=true;return}
  if(chosenEnColourSlot&&!slots.some(slot=>slot.number===chosenEnColourSlot.number)){chosenEnColourSlot=null;deleteEnColourSlotNumber=null;enColourSlotPreview=null;enColourLoad.disabled=true;enColourDelete.disabled=true}
  if(!slots.length){enColourList.textContent="No colour slots saved yet.";enColourLoad.disabled=true;return}
  for(const slot of slots){
    const button=document.createElement("button");button.type="button";button.className="horde-colour-saved-slot";
    button.setAttribute("aria-pressed",String(chosenEnColourSlot?.number===slot.number));
    button.classList.toggle("delete-armed",deleteEnColourSlotNumber===slot.number);
    button.setAttribute("aria-label","Slot "+slot.number+", primary "+colourHex(slot.primary)+", secondary "+colourHex(slot.secondary));
    const label=document.createElement("span");label.textContent="Slot "+slot.number;
    const swatches=document.createElement("span");swatches.className="horde-colour-swatches";swatches.setAttribute("aria-hidden","true");
    for(const color of [slot.primary,slot.secondary]){const chip=document.createElement("i");chip.style.backgroundColor=colourHex(color);swatches.append(chip)}
    button.append(label,swatches);
    button.onclick=()=>{
      deleteEnColourSlotNumber=null;
      chosenEnColourSlot=slot;
      enColourSlotPreview={horde:Number(enColourTarget.value),primary:slot.primary,secondary:slot.secondary};
      enColourLoad.disabled=false;
      enColourStatus.textContent="Previewing slot "+slot.number+". Select Load to apply it.";
      renderEnHordeColourSlots();
      refreshEditor();
    };
    enColourList.append(button);
  }
}
$("en-colour-slot-save").onclick=()=>{
  const horde=Number(enColourTarget.value);
  try{
    const slots=readHordeColourSlots();
    const number=slots.reduce((max,slot)=>Math.max(max,slot.number),0)+1;
    slots.push({number,primary:blueprints["enHorde"+horde+"Color"],secondary:blueprints["enHorde"+horde+"SecondaryColor"]});
    localStorage.setItem(hordeColourSlotsKey,JSON.stringify(slots));
    chosenEnColourSlot=null;deleteEnColourSlotNumber=null;enColourSlotPreview=null;enColourLoad.disabled=true;
    enColourStatus.textContent="Saved Horde "+horde+" colours to slot "+number+".";
    renderEnHordeColourSlots();
  }catch{enColourStatus.textContent="Could not save colour slot. Check browser storage."}
};
enColourTarget.onchange=()=>{
  deleteEnColourSlotNumber=null;
  chosenEnColourSlot=null;enColourSlotPreview=null;enColourLoad.disabled=true;enColourStatus.textContent="";
  renderEnHordeColourSlots();refreshEditor();
};
enColourLoad.onclick=()=>{
  if(!chosenEnColourSlot)return;
  deleteEnColourSlotNumber=null;
  const horde=Number(enColourTarget.value);
  blueprints["enHorde"+horde+"Color"]=chosenEnColourSlot.primary;
  blueprints["enHorde"+horde+"SecondaryColor"]=chosenEnColourSlot.secondary;
  enColourSlotPreview=null;
  enColourStatus.textContent="Slot "+chosenEnColourSlot.number+" loaded for Horde "+horde+". Use the main Save button to keep it.";
  chosenEnColourSlot=null;enColourLoad.disabled=true;renderEnHordeColourSlots();refreshEditor();
};
enColourDelete.onclick=()=>{
  if(!chosenEnColourSlot)return;
  const number=chosenEnColourSlot.number;
  if(deleteEnColourSlotNumber!==number){
    deleteEnColourSlotNumber=number;
    enColourStatus.textContent="Slot "+number+" selected for deletion. Press the bin again to delete it.";
    renderEnHordeColourSlots();
    return;
  }
  try{
    const slots=readHordeColourSlots(),remaining=slots.filter(slot=>slot.number!==number);
    if(remaining.length===slots.length)throw new Error("Slot no longer exists");
    localStorage.setItem(hordeColourSlotsKey,JSON.stringify(remaining));
    deleteEnColourSlotNumber=null;chosenEnColourSlot=null;enColourSlotPreview=null;enColourLoad.disabled=true;
    enColourStatus.textContent="Slot "+number+" deleted.";
    renderEnHordeColourSlots();refreshEditor();
  }catch{enColourStatus.textContent="Could not delete the colour slot. Check browser storage."}
};
const bodyColors=[["White",0xf8fff3],["Silver",0xb8c7d1],["Grey",0x70787a],["Dark grey",0x394245],["Black",0x000000],["Red",0xff5533],["Crimson",0xb91c36],["Orange",0xffa33b],["Gold",0xe5ad32],["Yellow",0xffe46b],["Mint green",0x76e6a2],["Emerald green",0x16a86a],["Forest green",0x267044],["Teal",0x20a99b],["PETRONAS turquoise",0x00d2be],["Turquoise bright",0x27f4d2],["Turquoise light",0x80eee0],["Turquoise deep",0x007a72],["Turquoise aqua",0x36cddd],["Turquoise mint",0x9cebd1],["F1 Mercedes turquoise",0x26eacb],["F1 Ferrari red",0xe8002d],["F1 Red Bull navy",0x163764],["F1 McLaren papaya",0xff8000],["F1 Racing Bulls blue",0x6692ff],["F1 Alpine blue",0x0093cc],["F1 Haas light grey",0xdddddd],["F1 Audi red",0xd92535],["F1 Williams blue",0x64c4ff],["F1 Aston Martin green",0x00665e],["Blue",0x4ca9ff],["Sky blue",0x66d8f1],["Deep blue",0x3155b5],["Purple",0xc18cff],["Lavender",0xb69aff],["Royal purple",0x7551d8],["Deep plum",0x5b277f],["Violet",0x803fc4],["Pink",0xef7db4]];
// Choose a specific shade before applying a palette colour.
for(const group of document.querySelectorAll("[data-floor-key]")){
  const key=group.dataset.floorKey;
  const palette=[
    ["Default",floorDefaults[key]],["Sage",0x74806e],["Moss",0x767b60],
    ["Slate",0x707b81],["Stone",0x7b7b76],["Clay",0x82776d],["Eucalyptus",0x687e76]
  ];
  for(const [name,base] of palette){
    const color=key==="gridColor"&&name!=="Default"?new THREE.Color(base).multiplyScalar(.46).getHex():base;
    const button=document.createElement("button");
    button.type="button";button.className="body-color-slot";
    button.dataset.color=color;button.style.backgroundColor=colourHex(color);
    button.title=name;button.setAttribute("aria-label",name+" "+colourHex(color));
    button.setAttribute("aria-pressed",String(blueprints[key]===color));
    group.append(button);
  }
}
let activeShadePopup=null;
function closeShadePopup(){if(activeShadePopup){activeShadePopup.remove();activeShadePopup=null}}
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&activeShadePopup){event.stopImmediatePropagation();closeShadePopup()}},true);
document.addEventListener("pointerdown",event=>{if(activeShadePopup&&!activeShadePopup.contains(event.target)&&!event.target.closest(".body-color-slot"))closeShadePopup()},true);
document.addEventListener("click",event=>{
 const button=event.target.closest(".body-color-slot");if(!button)return;
 if(button.title==="Original"){closeShadePopup();return}
 event.preventDefault();event.stopImmediatePropagation();closeShadePopup();
 const group=button.closest(".body-color-slots"),holder=button.closest("[data-body-effect]");
 let key=holder?holder.dataset.bodyEffect+"BodyColor":group.dataset.floorKey;
 if(group.dataset.floorKey){blueprints[key]=Number(button.dataset.color);refreshEditor()}
 if(!key){const m=group.id.match(/^en-horde-(primary|secondary)-colors-([1-8])$/);if(m)key="enHorde"+m[2]+(m[1]==="primary"?"Color":"SecondaryColor")}
 if(!key){const m=group.id.match(/^ch-horde-(primary|secondary)-colors-([1-8])$/);if(m)key="chHorde"+m[2]+(m[1]==="primary"?"Color":"SecondaryColor")}
 if(!key){const m=group.id.match(/^editor-(health|shield)-liquid-colors$/);if(m)key=m[1]+"LiquidColor"}
 if(!key){const m=group.id.match(/^editor-(ch|en)-(health|shield)-colors$/);if(m)key=m[1]+(m[2]==="health"?"Health":"Shield")+"Color"}
 if(!key)return;
 if(/^enHorde[1-8](?:Secondary)?Color$/.test(key)){enColourSlotPreview=null;chosenEnColourSlot=null;deleteEnColourSlotNumber=null;enColourLoad.disabled=true;blueprints[key]=Number(button.dataset.color);renderEnHordeColourSlots();refreshEditor()}
 // Choosing a horde swatch immediately applies its base colour. The shade
 // picker stays open so a lighter or darker variant can then be chosen.
 if(/^chHorde[1-8](?:Secondary)?Color$/.test(key)){
   colourSlotPreview=null;chosenColourSlot=null;deleteColourSlotNumber=null;colourLoad.disabled=true;renderHordeColourSlots();
   blueprints[key]=Number(button.dataset.color);
   delete button.dataset.lastShade;
   refreshEditor();
 }
 const base=new THREE.Color(Number(button.dataset.color)),white=new THREE.Color(0xffffff),black=new THREE.Color(0x000000);
 const shades=group.dataset.floorKey
   ?[.22,.10,0,-.16,-.30,-.45].map(amount=>base.clone().lerp(amount>0?white:black,Math.abs(amount)).getHex())
   :[base.clone().lerp(white,.72),base.clone().lerp(white,.38),base.clone(),base.clone().lerp(black,.22),base.clone().lerp(black,.45),base.clone().lerp(black,.65)].map(c=>c.getHex());
 const popup=document.createElement("div");popup.className="color-shades-popup";popup.setAttribute("role","group");popup.setAttribute("aria-label",button.title+" shades, light to dark");
 for(let i=0;i<shades.length;i++){
   const shade=document.createElement("button");shade.type="button";shade.className="color-shade";shade.style.backgroundColor="#"+shades[i].toString(16).padStart(6,"0");shade.title=button.title+" shade "+(i+1);shade.setAttribute("aria-label",shade.title);
   shade.onclick=()=>{
     if(/^chHorde[1-8](?:Secondary)?Color$/.test(key)){colourSlotPreview=null;chosenColourSlot=null;colourLoad.disabled=true}
     if(/^enHorde[1-8](?:Secondary)?Color$/.test(key)){enColourSlotPreview=null;chosenEnColourSlot=null;enColourLoad.disabled=true}
     blueprints[key]=shades[i];button.dataset.lastShade=String(shades[i]);closeShadePopup();refreshEditor()
   };popup.append(shade);
 }
 document.body.append(popup);const rect=button.getBoundingClientRect(),width=popup.offsetWidth,height=popup.offsetHeight;
 popup.style.left=Math.max(8,Math.min(document.documentElement.clientWidth-width-8,rect.left+rect.width/2-width/2))+"px";
 popup.style.top=(rect.top>=height+8?rect.top-height-6:Math.min(viewHeight-height-8,rect.bottom+6))+"px";
 activeShadePopup=popup;
},true);
for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
  const group=$("ch-horde-"+part+"-colors-"+i),key="chHorde"+i+(part==="primary"?"Color":"SecondaryColor");
  for(const [name,color] of [["Original white",0xffffff],...bodyColors]){
    const button=document.createElement("button");button.type="button";button.className="body-color-slot";
    button.style.backgroundColor="#"+color.toString(16).padStart(6,"0");
    button.title=name;button.setAttribute("aria-label","Horde "+i+" "+part+" "+name);
    button.dataset.color=String(color);
    button.onclick=()=>{blueprints[key]=color;refreshEditor()};
    group.append(button);
  }
}
for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
 const group=$("en-horde-"+part+"-colors-"+i),key="enHorde"+i+(part==="primary"?"Color":"SecondaryColor");
 for(const [name,color] of bodyColors){const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor=colourHex(color);button.title=name;button.setAttribute("aria-label","EN Horde "+i+" "+part+" "+name);button.dataset.color=String(color);button.onclick=()=>{blueprints[key]=color;refreshEditor()};group.append(button)}
}
function updateEnemyBodyColor(actor){
 const data=actor.userData,slot=data.horde?.colourSlot;if(!slot||!data.damageMaterials)return;
 const preview=enColourSlotPreview?.horde===slot?enColourSlotPreview:null;
 const primary=preview?.primary??blueprints["enHorde"+slot+"Color"],secondary=preview?.secondary??blueprints["enHorde"+slot+"SecondaryColor"];
 if(data.appliedEnPrimary===primary&&data.appliedEnSecondary===secondary&&data.appliedEnMaterials===data.damageMaterials)return;
 for(const entry of data.damageMaterials){entry.baseColor?.setHex(primary);entry.material.color?.setHex(primary)}
 prepareBodyGradient(actor.children.find(child=>child.userData.characterVisual),bodyGradientUniforms.en,.12,secondary);
 data.appliedEnPrimary=primary;data.appliedEnSecondary=secondary;data.appliedEnMaterials=data.damageMaterials;data.hordeColor=primary;data.horde.color=primary;
}
let copiedBodyEffect=null;
const bodyEffectPasteButtons=[];
for(const side of ["health","shield"]){
 const group=$("editor-"+side+"-liquid-colors"),key=side+"LiquidColor";
 const slots=[["Original",0xffffff],...bodyColors.filter(([name])=>name!=="White")];
 for(const [name,color] of slots){const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor="#"+color.toString(16).padStart(6,"0");button.title=name;button.setAttribute("aria-label",name);button.dataset.color=String(color);button.onclick=()=>{blueprints[key]=color;refreshEditor()};group.append(button)}
}
for(const side of ["ch","en"])for(const kind of ["Health","Shield"]){
 const group=$("editor-"+side+"-"+kind.toLowerCase()+"-colors"),key=side+kind+"Color";
 for(const [name,color] of bodyColors){
   const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor="#"+color.toString(16).padStart(6,"0");button.title=name;button.setAttribute("aria-label",name);button.dataset.color=String(color);
   button.onclick=()=>{blueprints[key]=color;refreshEditor()};group.append(button);
 }
}

for(const group of document.querySelectorAll("[data-body-effect]")){
  const prefix=group.dataset.bodyEffect;
  const toolbar=document.createElement("div");toolbar.className="scale-tools";
  const actions=document.createElement("span");actions.className="transform-copy-actions";
  const makeAction=(label,path)=>{
    const button=document.createElement("button");button.type="button";button.className="transform-copy-button";button.title=label;button.setAttribute("aria-label",label);
    const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.8");icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");icon.setAttribute("aria-hidden","true");icon.innerHTML=path;button.append(icon);return button;
  };
  const copy=makeAction("Copy body effect",'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>');
  const paste=makeAction("Paste body effect",'<rect x="7" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H9zM3 8v11a2 2 0 0 0 2 2"/>');
  paste.disabled=true;bodyEffectPasteButtons.push(paste);
  copy.onclick=()=>{copiedBodyEffect=Object.fromEntries(["Intensity","Glow","Duration","Color"].map(property=>[property,blueprints[prefix+"Body"+property]]));for(const button of bodyEffectPasteButtons)button.disabled=false};
  paste.onclick=()=>{if(!copiedBodyEffect)return;for(const property of ["Intensity","Glow","Duration","Color"])blueprints[prefix+"Body"+property]=copiedBodyEffect[property];refreshEditor()};
  actions.append(copy,paste);toolbar.append(actions);group.append(toolbar);
  for(const property of ["Intensity","Glow","Duration"]){
    const key=prefix+"Body"+property;
    const label=document.createElement("label");label.className="editor-control";label.textContent=property;
    const output=document.createElement("output");label.append(output);
    const input=document.createElement("input");input.type="range";input.min=property==="Duration"?".1":"0";input.max=property==="Duration"?"30":"3";input.step=property==="Duration"?".1":".05";
    input.dataset.bodyProperty=property;input.value=blueprints[key];output.textContent=blueprints[key].toFixed(2);
    input.oninput=()=>{blueprints[key]=Number(input.value);refreshEditor()};
    group.append(label,input);group.dataset[property.toLowerCase()+"Key"]=key;
  }
  const colorLabel=document.createElement("span");colorLabel.className="editor-control";colorLabel.textContent="Colour";group.append(colorLabel);
  const palette=document.createElement("div");palette.className="body-color-slots";palette.setAttribute("role","group");palette.setAttribute("aria-label","Effect colour");
  for(const [name,color] of bodyColors){
    const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor="#"+color.toString(16).padStart(6,"0");button.title=name;button.setAttribute("aria-label",name);button.dataset.color=String(color);
    button.onclick=()=>{blueprints[prefix+"BodyColor"]=color;refreshEditor()};
    palette.append(button);
  }
  group.append(palette);
}
function addSettingsCopyPaste(groups,fields,label){
  let copied=null;
  const pasteButtons=[];
  const paths={
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    paste:'<rect x="7" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H9zM3 8v11a2 2 0 0 0 2 2"/>'
  };
  for(const [prefix,container] of groups){
    if(!container)continue;
    const toolbar=document.createElement("div");toolbar.className="scale-tools";
    const actions=document.createElement("span");actions.className="transform-copy-actions";
    const button=action=>{
      const el=document.createElement("button");el.type="button";el.className="transform-copy-button";
      el.title=action+" "+label;el.setAttribute("aria-label",el.title);
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      for(const [key,value] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))icon.setAttribute(key,value);
      icon.innerHTML=paths[action.toLowerCase()];el.append(icon);return el;
    };
    const copy=button("Copy"),paste=button("Paste");paste.disabled=true;pasteButtons.push(paste);
    copy.onclick=()=>{copied=Object.fromEntries(fields.map(field=>[field,blueprints[prefix+field]]));for(const target of pasteButtons)target.disabled=false};
    paste.onclick=()=>{if(!copied)return;for(const field of fields)blueprints[prefix+field]=copied[field];refreshEditor()};
    actions.append(copy,paste);toolbar.append(actions);container.prepend(toolbar);
  }
}
addSettingsCopyPaste(["ch","en"].map(side=>[side+"Trail",$("editor-"+side+"-trail-enabled")?.closest(".editor-subgroup-content")]),[...trailSwitches,...Object.keys(trailRanges)],"motion blur");
addSettingsCopyPaste(["health","shield","invincible"].map(side=>[side,$("editor-"+side+"-liquid-glow")?.closest(".editor-subgroup-content")]),["LiquidGlow","AuraIntensity","AuraSize","LiquidColor"],"liquid appearance");
const blueprintFields=[
  ["loot-charge-speed","lootChargeSpeed",""],
  ["energy-spin-speed","energySpinSpeed","°/s"],["energy-bob-height","energyBobHeight",""],["energy-bob-period","energyBobPeriod"," s"],
  ["energy-boost","energyBoost","×"],["energy-duration","energyDuration"," s"],["energy-radius","energyRadius",""],["energy-count","energyCount",""],
  ["bomb-radius","bombRadius",""],["bomb-blast-radius","bombBlastRadius",""],["bomb-ring-thickness","bombRingThickness",""],["bomb-damage","bombDamage"," HP"],
  ["bomb-pushback","bombPushback",""],["bomb-shake","bombShake",""],
  ["bomb-count","bombCount",""],["bomb-debris-size","bombDebrisSize","×"],
  ["bomb-effect-size","bombEffectSize","×"],["bomb-debris-count","bombDebrisCount",""],
  ["bomb-smoke-count","bombSmokeCount",""],["bomb-smoke-duration","bombSmokeDuration"," s"],
  ["bomb-bob-height","bombBobHeight",""],["bomb-bob-period","bombBobPeriod"," s"],["bomb-spin-speed","bombSpinSpeed","°/s"],
  ["health-bob-height","healthBobHeight",""],["health-bob-period","healthBobPeriod"," s"],
  ["health-spin-speed","healthSpinSpeed","°/s"],["coin-bounce-height","coinBounceHeight",""],["coin-bounce-rate","coinBounceRate","×"],["coin-bounce-count","coinBounceCount",""],["coin-magnet-range","coinMagnetRange",""],["coin-pickup-range","coinPickupRange",""],["coin-magnet-speed","coinMagnetSpeed",""],["coin-spin-speed","coinSpinSpeed","°/s"],["coin-lifetime","coinLifetime"," s"],["coin-value","coinValue",""],["coin-drop-spacing","coinDropSpacing","×"],["square-bounce-delay","squareBounceDelay"," s"],["tall-bounce-delay","tallBounceDelay"," s"],
  ["tall-health","tallHealth",""],["square-count","squareCount",""],["tall-count","tallCount",""],["crate-count","crateCount",""],
  ["heal-fill-delay","healFillDelay"," s"],["heal-fill-time","healFillTime"," s"],["ch-bar-size","chHealthBarSize","×"],["en-bar-size","enHealthBarSize","×"],["ch-bar-offset","chHealthBarOffset",""],["en-bar-offset","enHealthBarOffset",""],["square-bar-size","squareHealthBarSize","×"],["tall-bar-size","tallHealthBarSize","×"],
  ["health-aura-intensity","healthAuraIntensity","×"],["health-aura-size","healthAuraSize","×"],["shield-aura-intensity","shieldAuraIntensity","×"],["shield-aura-size","shieldAuraSize","×"],["invincible-aura-intensity","invincibleAuraIntensity","×"],["invincible-aura-size","invincibleAuraSize","×"],["invincible-liquid-glow","invincibleLiquidGlow","×"],["health-liquid-glow","healthLiquidGlow","×"],["shield-liquid-glow","shieldLiquidGlow","×"],["invincible-duration","invincibleDuration"," s"],["invincible-speed","invincibleSpeed","×"],["invincible-radius","invincibleRadius",""],["invincible-count","invincibleCount",""],["shield-amount","shieldAmount"," HP"],["shield-count","shieldCount",""],["heal-amount","healAmount"," HP"],["pickup-radius","pickupRadius",""],["health-count","healthCount",""],
];
for(const field of ["health-count","shield-count","invincible-count","energy-count","bomb-count","square-count","tall-count","crate-count","ch-soldier-count"]){
  $("editor-counts-"+field).oninput=event=>{
    const target=$("editor-"+field);target.value=event.target.value;target.dispatchEvent(new Event("input",{bubbles:true}));
  };
}
const copiedTransforms={size:null,rotation:null};
const transformPasteButtons=[];
for(const container of document.querySelectorAll(".axis-sliders")){
  const prefix=container.dataset.transform,rotation=prefix.endsWith("Rotation");
  const kind=rotation?"rotation":"size";
  const section=container.closest(".editor-subgroup-content");
  let toolbar=!rotation?section.querySelector(":scope > .scale-tools"):null;
  if(!toolbar){toolbar=document.createElement("div");toolbar.className="scale-tools";container.before(toolbar)}
  if(rotation){
    const lock=document.createElement("button");lock.type="button";lock.className="scale-lock rotation-lock";lock.setAttribute("aria-label","Lock rotation axes");lock.title="Lock rotation axes";
    lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="11" width="16" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4M12 15v3"/></svg>';
    const lockKey=prefix+"Locked";lock.setAttribute("aria-pressed",String(blueprints[lockKey]));lock.onclick=()=>{blueprints[lockKey]=!blueprints[lockKey];refreshEditor()};
    lock.dataset.rotationLock=lockKey;toolbar.append(lock);
  }
  const actions=document.createElement("span");actions.className="transform-copy-actions";
  const createAction=(label,path)=>{
    const button=document.createElement("button");button.type="button";button.className="transform-copy-button";button.title=label;button.setAttribute("aria-label",label);
    const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.8");icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");icon.setAttribute("aria-hidden","true");icon.innerHTML=path;button.append(icon);return button;
  };
  const copy=createAction("Copy "+kind,'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>');
  const paste=createAction("Paste "+kind,'<rect x="7" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H9zM3 8v11a2 2 0 0 0 2 2"/>');
  paste.disabled=true;transformPasteButtons.push({button:paste,kind});
  copy.onclick=()=>{copiedTransforms[kind]=axes.map(axis=>blueprints[prefix+axis]);for(const item of transformPasteButtons)if(item.kind===kind)item.button.disabled=false};
  paste.onclick=()=>{
    const values=copiedTransforms[kind];if(!values)return;
    for(let i=0;i<axes.length;i++){const key=prefix+axes[i],[min,max]=transformBounds[key];blueprints[key]=Math.max(min,Math.min(max,values[i]))}
    refreshEditor();
  };
  actions.append(copy,paste);toolbar.append(actions);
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
  const size=key.match(/^(health|square|tall|bomb|coin|energy)Size([XYZ])$/);
  if(size&&blueprints[size[1]+"Locked"]){
    const prefix=size[1]+"Size",start=axes.map(axis=>blueprints[prefix+axis]);
    const next=scaleAxes(start,axes.indexOf(size[2]),value,...transformBounds[key],true);
    axes.forEach((axis,i)=>{blueprints[prefix+axis]=next[i]});
  }else{
    const rotation=key.match(/^(health|square|tall|bomb|coin|energy)Rotation([XYZ])$/);
    if(rotation&&blueprints[rotation[1]+"RotationLocked"]){
      const prefix=rotation[1]+"Rotation",delta=value-blueprints[key];
      const change=Math.max(...axes.map(axis=>transformBounds[prefix+axis][0]-blueprints[prefix+axis]),Math.min(delta,...axes.map(axis=>transformBounds[prefix+axis][1]-blueprints[prefix+axis])));
      for(const axis of axes)blueprints[prefix+axis]+=change;
    }else blueprints[key]=value;
  }
  if(key==="bombRadius")blueprints.bombBlastRadius=Math.max(value,blueprints.bombBlastRadius);
  refreshEditor();
};
for(const type of ["health","bomb","energy"]){
  const min=type+"DelayMin",max=type+"DelayMax",id="editor-"+type+"-delay-";
  $(id+"min").oninput=event=>{blueprints[min]=Math.min(Number(event.target.value),blueprints[max]-1);refreshEditor()};
  $(id+"max").oninput=event=>{blueprints[max]=Math.max(Number(event.target.value),blueprints[min]+1);refreshEditor()};
}
$("editor-health-delay-color").oninput=event=>{blueprints.healthDelayColor=parseInt(event.target.value.slice(1),16);refreshEditor()};
$("editor-loot-health").oninput=event=>{lootBoxHealth=Number(event.target.value);refreshEditor()};
$("editor-loot-delay-min").oninput=event=>{lootDelayMin=Math.min(Number(event.target.value),lootDelayMax-1);refreshEditor()};
$("editor-loot-delay-max").oninput=event=>{lootDelayMax=Math.max(Number(event.target.value),lootDelayMin+1);refreshEditor()};
$("editor-map-size").oninput=event=>{mapSize=Number(event.target.value);updateFloorTiles();refreshEditor()};
$("editor-thickness").oninput=event=>{ringThickness=Number(event.target.value);refreshEditor()};
$("editor-show-en-hud").onchange=event=>{showEnemyHordeHud=event.target.checked;refreshEditor()};
$("editor-hud-size").oninput=event=>{hordeHudSize=Number(event.target.value);refreshEditor()};
$("editor-hud-offset").oninput=event=>{hordeHudOffset=Number(event.target.value);refreshEditor()};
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
for(const end of ["min","max"])$("editor-counts-en-"+end).oninput=event=>{const target=$("editor-en-soldier-"+end);target.value=event.target.value;target.dispatchEvent(new Event("input",{bubbles:true}))};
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
$("editor-loot-alert-show").onchange=event=>{lootIndicatorSettings.lootAlertShow=event.target.checked;refreshEditor()};
$("editor-loot-alert-lock").onclick=()=>{lootIndicatorSettings.lootAlertLocked=!lootIndicatorSettings.lootAlertLocked;refreshEditor()};
for(const [name,key] of [["width","lootAlertWidth"],["height","lootAlertHeight"],["text","lootAlertText"]])$("editor-loot-alert-"+name).oninput=event=>{
  const value=Number(event.target.value),ratio=value/lootIndicatorSettings[key];
  if(lootIndicatorSettings.lootAlertLocked){
    for(const [setting,max] of [["lootAlertWidth",96],["lootAlertHeight",96],["lootAlertText",69]])lootIndicatorSettings[setting]=Math.max(6,Math.min(max,Math.round(lootIndicatorSettings[setting]*ratio)));
  }else lootIndicatorSettings[key]=value;
  refreshEditor();
};
$("editor-loot-show-indicator-block").onchange=event=>{lootIndicatorSettings.lootShowIndicatorBlock=event.target.checked;refreshEditor()};
for(const [id,key] of [["indicator-length","lootIndicatorLength"],["indicator-thickness","lootIndicatorThickness"],["indicator-glow","lootIndicatorGlow"],["blob-length","lootBlobLength"],["indicator-extent","lootIndicatorExtent"],["indicator-timing","lootIndicatorTiming"]])$("editor-loot-"+id).oninput=event=>{lootIndicatorSettings[key]=Number(event.target.value);refreshEditor()};
$("editor-en-alert-lock").onclick=()=>{enemyAlertLocked=!enemyAlertLocked;refreshEditor()};
for(const name of ["width","height","text"])$("editor-en-alert-"+name).oninput=event=>{
  const previous={width:enemyAlertWidth,height:enemyAlertHeight,text:enemyAlertText};
  const value=Number(event.target.value);
  const ratio=value/previous[name];
  if(enemyAlertLocked){
    enemyAlertWidth=Math.max(6,Math.min(96,Math.round(previous.width*ratio)));
    enemyAlertHeight=Math.max(6,Math.min(96,Math.round(previous.height*ratio)));
    enemyAlertText=Math.max(6,Math.min(69,Math.round(previous.text*ratio)));
  }else if(name==="width")enemyAlertWidth=value;
  else if(name==="height")enemyAlertHeight=value;
  else enemyAlertText=value;
  refreshEditor();
};
$("editor-en-show-alert").onchange=event=>{showEnemyAlert=event.target.checked;refreshEditor()};
$("editor-show-indicator").onchange=event=>{showIndicator=event.target.checked;refreshEditor()};
$("editor-show-indicator-block").onchange=event=>{showIndicatorBlock=event.target.checked;refreshEditor()};
$("editor-indicator-glow").oninput=event=>{indicatorGlow=Number(event.target.value);refreshEditor()};
$("editor-blob-length").oninput=event=>{blobLength=Number(event.target.value);refreshEditor()};
$("editor-indicator-extent").oninput=event=>{indicatorExtent=Number(event.target.value);refreshEditor()};
$("editor-indicator-timing").oninput=event=>{indicatorTiming=Number(event.target.value);refreshEditor()};
$("editor-indicator-length").oninput=event=>{indicatorLength=Number(event.target.value);refreshEditor()};
$("editor-indicator-thickness").oninput=event=>{indicatorThickness=Number(event.target.value);refreshEditor()};
$("editor-fog").oninput=event=>{scene.fog.density=Number(event.target.value);refreshEditor()};
for(const [field,key] of [["en-sway","enSway"],["ch-sway","chSway"],["en-roam-speed","enRoamSpeed"],["en-seek-speed","enSeekSpeed"],["en-damage","enDamage"],["en-size","enSize"],["en-health","enHealth"],["ch-health","chHealth"],["ch-soldier-count","chSoldierCount"],["ch-roam-speed","chRoamSpeed"],["ch-seek-speed","chSeekSpeed"],["ch-damage","chDamage"],["ch-size","chSize"]]){
  $("editor-"+field).oninput=event=>{soldierSettings[key]=Number(event.target.value);refreshEditor()};
}
$("editor-coin-drop-min").oninput=event=>{blueprints.coinDropMin=Math.min(Number(event.target.value),blueprints.coinDropMax);refreshEditor()};
$("editor-coin-drop-max").oninput=event=>{blueprints.coinDropMax=Math.max(Number(event.target.value),blueprints.coinDropMin);refreshEditor()};
$("editor-reset").onclick=()=>{applyEditorSettings(defaultEditorSettings);updateFloorTiles();refreshEditor()};
$("companies").onclick=openCompanies;$("companies-close").onclick=closeCompanies;

$("pause").onclick=()=>togglePause();
$("sound").onclick=()=>{audioOn=!audioOn;sounds.music.muted=!audioOn;setActionIcon("sound",audioOn?"sound":"mute",audioOn?STR.audioOn:STR.audioOff)};
$("menu-sound").hidden=false;
function syncMenuSound(){
  setActionIcon("menu-sound",audioOn?"sound":"mute",audioOn?"Mute sound":"Enable sound");
  $("menu-sound").setAttribute("aria-pressed",String(audioOn));
}
syncMenuSound();
$("menu-sound").onclick=()=>{
  $("sound").click();
  syncMenuSound();
  if(audioOn) sounds.music.play().catch(()=>{});
  else sounds.music.pause();
};
const fullscreenButton=$("fullscreen");
function syncFullscreenButton(){
  const active=!!document.fullscreenElement;
  setActionIcon("menu-fullscreen",active?"exitFullscreen":"fullscreen",active?"Exit fullscreen":"Enter fullscreen");
  setActionIcon("fullscreen",active?"exitFullscreen":"fullscreen",active?"Exit fullscreen":"Enter fullscreen");
}
syncFullscreenButton();
fullscreenButton.hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen;
fullscreenButton.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch(error){console.warn("Fullscreen unavailable",error)}
};
$("menu-fullscreen").hidden=fullscreenButton.hidden;
$("menu-fullscreen").onclick=fullscreenButton.onclick;
document.addEventListener("fullscreenchange",syncFullscreenButton);

$("restart").onclick=()=>{
  resetRunProgress();try{sessionStorage.setItem("crownwake.restart","1")}catch{}
  location.reload();
};
addEventListener("blur",()=>{if(mode==="playing")togglePause(true)});

const overheadTemplate=$("horde-overhead"),overheadPoint=new THREE.Vector3();
const enemyHudElements=new Map();
function updateHordeOverhead(){
  const active=new Set(enemyHordes);
  for(const [horde,element] of enemyHudElements){
    if(!active.has(horde)){element.remove();enemyHudElements.delete(horde)}
  }
  for(const horde of enemyHordes){
    let element=enemyHudElements.get(horde);
    if(!element){
      element=overheadTemplate.cloneNode(true);
      element.removeAttribute("id");
      for(const child of element.querySelectorAll("[id]"))child.removeAttribute("id");
      element.setAttribute("aria-label","EN horde");
      overheadTemplate.parentNode.appendChild(element);
      enemyHudElements.set(horde,element);
    }
    let power=0,visible=0,x=0,top=Infinity;
    for(const soldier of horde.soldiers){
      const stats=soldier.userData;
      if(!stats.alive)continue;
      power+=stats.attack;
      if(!soldier.visible)continue;
      overheadPoint.copy(soldier.position);
      overheadPoint.y+=1.75*soldierSettings.enSize;
      overheadPoint.project(camera);
      if(Math.abs(overheadPoint.x)>1||Math.abs(overheadPoint.y)>1||Math.abs(overheadPoint.z)>1)continue;
      x+=(overheadPoint.x+1)*viewWidth/2;
      top=Math.min(top,(1-overheadPoint.y)*viewHeight/2);
      visible++;
    }
    const detectionCenter=horde.rangeRing.position;
    const detected=[...followers,...enemyUnits].some(other=>{
      if(!other.userData.alive||!other.visible||other.userData.horde===horde)return false;
      const dx=other.position.x-detectionCenter.x,dz=other.position.z-detectionCenter.z;
      return dx*dx+dz*dz<=EN_DETECTION_RADIUS**2;
    });
    element.hidden=!showEnemyHordeHud||!visible||!detected||!["playing","paused","editor"].includes(mode);
    if(element.hidden)continue;
    const value=String(Math.round(power*10)/10);
    const field=element.querySelector("b");if(field.textContent!==value)field.textContent=value;
    element.style.transform="translate("+Math.round(x/visible)+"px,"+Math.round(top-5-hordeHudOffset)+"px) translate(-50%,-100%) scale("+hordeHudSize+")";
  }
}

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
  $("coin-count").textContent=coinsCollected;
}
let roundElapsed=0,lastDisplayedSecond=-1;
function formatTime(seconds){
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function updateClock(dt){
  roundElapsed+=dt;
  const remaining=Math.max(0,Math.ceil(blueprints.roundSeconds-roundElapsed));
  if(lastDisplayedSecond===remaining)return;
  lastDisplayedSecond=remaining;
  $("round-clock").textContent=formatTime(remaining);
  $("round-clock").classList.toggle("urgent",remaining<=10);
  if(remaining>0)return;
  mode="end";
  sounds.music.pause();
  clearTacticalSelection();
  $("end-title").textContent="Time's up";
  $("end-hero").textContent=heroes[activeHeroId-1].name;
  $("end-screen").querySelector(".hq-squad").style.setProperty("--tint","#"+blueprints.chHorde1Color.toString(16).padStart(6,"0"));
  $("end-kills").textContent=chKills;
  $("end-earned").textContent="+"+coinsCollected.toLocaleString("en-US");
  $("end-balance").textContent=progress.coins.toLocaleString("en-US");
  $("end-screen").classList.remove("hidden");
  $("hud").classList.add("hidden");
  $("end-home").focus();
}
function resetRunProgress(){coinsCollected=0;chKills=0;updateStats()}
let stage;

try {
  stage=mountStage($("menu-stage"), {
    soldier:modelTemplates.playerServant, grid:gridGroundMaterial, loader:gltfLoader,
    boxURL:builtinModels.get(SQUARE_KEY).url, skyLight, sun, exposure:renderer.toneMappingExposure
  });
  $("spin-stage").onclick=()=>stage?.rotate(1);
} catch(error) {
  console.warn("Horde preview unavailable",error);
  $("spin-stage").hidden=true;
  $("menu-stage").hidden=true;
}
// The first player runs Campaign. The second sends orders and renders that same battle.
let coop=null;
function startMultiplayer(session){
  start();
  if(session.players.length<2)return;
  const guest=session.me===1;
  coop={guest,session,sequence:0,credited:0,actors:new Map(),items:new Map(),groups:new Map(),last:performance.now()};
  for(const id of ["editor-open","pause","restart","companies","retry"])$(id).hidden=true;
  if(guest){
    clearEnemyHordes();
    for(const s of followers)battle.remove(s);
    followers=[];
    for(const m of [...placedModels])removePickup(m);
    $("pause-status").textContent="Joining campaign…";$("pause-status").hidden=false;
  }else spawnPartner();
  addEventListener("pagehide",()=>session.send("leave").catch(()=>{}),{once:true});
  campaignSync();
}
function spawnPartner(){
  const hero=heroes[coop.session.players[1]-1];
  const stats=heroValues(savedEditorSettings,hero.id);
  const point=playerCenter().clone();point.x+=19;
  const color=hero.id===activeHeroId?(blueprints.chHorde1Color===0x16a8bd?0xde002c:0x16a8bd):stats.chHorde1Color??hero.tint;
  spawnLootEnemies(point,stats.chSoldierCount||9,color);
  const h=coop.partner=enemyHordes.at(-1);
  Object.assign(h,{remote:true,color,stats,coins:0,kills:0});
  h.soldiers.forEach((s,i)=>{
    s.position.copy(formationSlot(i,h.soldiers.length,point,new THREE.Vector3(0,0,-1)));
    Object.assign(s.userData,{attack:stats.chDamage,hp:stats.chHealth,maxHp:stats.chHealth,hordeColor:color});
    tintCharacter(s,color);
  });
}
function movePartner(h,allies,dt,idle){
  const live=h.soldiers.filter(s=>s.userData.alive);
  if(!live.length)return;
  const center=hordeCenter(live,h.position);
  if(h.goal?.userData?.alive===false)h.goal=null;
  const target=h.goal?.position??h.goal;
  const box=h.goal?.userData?.interactable;
  if(target&&center.distanceTo(target)<1.6&&!box)h.goal=null;
  if(box)attackLootBox(h.goal,h,live.slice(0,3),allies,dt);
  for(const [i,s] of live.entries()){
    if(box&&i<3)continue;
    if(h.goal&&(!box||s.position.distanceTo(target)>CH_ROAM_RADIUS)){
      const dest=formationSlot(i,live.length,target,new THREE.Vector3(0,0,-1));
      moveSoldier(s,allies,dest,2.65,dt);
    }else idle(s,allies,box?target:h.position,CH_ROAM_RADIUS);
  }
  if(target)h.position.copy(center);
  updateHordeRings(h,center);
}
function campaignSnapshot(){
  const h=coop.partner;
  const pos=s=>[s.id,Math.round(s.position.x*100),Math.round(s.position.z*100),Math.round(s.position.y*100)];
  return JSON.stringify({time:roundElapsed,duration:blueprints.roundSeconds,coins:h.coins,kills:h.kills,end:mode==="end",
    view:[cameraZoom,cameraVerticalOffset,blueprints.floorColor,blueprints.gridColor,mapSize],
    units:[...followers,...enemyUnits].filter(s=>s.userData.alive).map(s=>{
      const d=s.userData,g=d.horde;
      return [...pos(s),g===h?1:g?g.debugId+2:0,d.hp,d.maxHp,d.attack,d.shield||0,g?.color??blueprints.chHorde1Color,Math.round(s.rotation.y*100),Math.round(d.attackAnim*10),Math.round(d.damageAnim*10),Math.max(0,Math.ceil((g??playerPickupEffects).energyUntil-totalTime)||0),Math.max(0,Math.ceil((g??playerPickupEffects).invincibleUntil-totalTime)||0)];
    }),
    items:placedModels.filter(m=>m.userData.alive&&builtinModels.has(m.userData.placedModelKey))
      .map(m=>[...pos(m),m.userData.placedModelKey,m.userData.hp??0])});
}
function applySnapshot(data){
  if(!Array.isArray(data.units)||!Array.isArray(data.items))return;
  const alive=new Set(),items=new Set();
  const first=!coop.ready;coop.ready=true;$("pause-status").hidden=true;
  for(const [id,x,z,y,team,hp,maxHp,attack,shield,color,yaw,strike,hurt,speed,inv] of data.units){
    alive.add(id);
    let s=coop.actors.get(id);
    if(!s){
      const tint=team===0&&color===blueprints.chHorde1Color?(color===0x16a8bd?0xde002c:0x16a8bd):color;
      s=makeUnit(team===1?"player":FACTION.CORAL,tint);
      if(team===1){followers.push(s);updateCompanyBodyColor(s)}
      else{
        if(!coop.groups.has(team)){
          const h=makeHordeAnchor(new THREE.Vector3(),EN_ROAM_RADIUS,EN_DETECTION_RADIUS,color,true);
          h.soldiers=[];h.color=color;enemyHordes.push(h);coop.groups.set(team,h);
        }
        s.userData.horde=coop.groups.get(team);s.userData.horde.soldiers.push(s);enemyUnits.push(s);
      }
      s.position.set(x/100,y/100,z/100);battle.add(s);coop.actors.set(id,s);
    }
    if(s.userData.hp>hp){s.userData.bodyDamageAt=totalTime;showActorHealth(s,s.userData.hp)}
    if(s.userData.hp<hp&&!first){markHealed(s,totalTime,s.userData.hp,blueprints);s.userData.bodyHealAt=totalTime}
    const owner=s.userData.horde??playerPickupEffects;
    owner.energyUntil=totalTime+speed;owner.invincibleUntil=totalTime+inv;
    s.rotation.y=yaw/100;
    Object.assign(s.userData,{hp,maxHp,attack,shield,attackAnim:strike/10,damageAnim:hurt/10,netId:id,nextPoint:new THREE.Vector3(x/100,y/100,z/100)});
  }
  for(const [id,s] of coop.actors)if(!alive.has(id)){
    shatterSoldier(s);battle.remove(s);coop.actors.delete(id);s.userData.alive=false;
    const h=s.userData.horde;
    if(h)h.soldiers=h.soldiers.filter(v=>v!==s);
  }
  followers=followers.filter(s=>s.userData.alive);enemyUnits=enemyUnits.filter(s=>s.userData.alive);
  for(const [key,h] of coop.groups){
    if(!h.soldiers.length){
      removeHordeRings(h);coop.groups.delete(key);enemyHordes=enemyHordes.filter(other=>other!==h);
    }else{
      h.position.copy(hordeCenter(h.soldiers,h.position));h.rangeRing.position.copy(h.position);
    }
  }
  for(const [id,x,z,y,key,hp] of data.items){
    if(!builtinModels.has(key))continue;
    items.add(id);
    let entry=coop.items.get(id);
    if(!entry){
      entry={};coop.items.set(id,entry);
      createPlacedModel(key,{x:x/100,z:z/100},key===COIN_KEY).then(m=>{
        if(!coop.items.has(id))return removePickup(m);
        entry.model=m;m.userData.netId=id;m.userData.automaticLoot=true;
        if(key!==COIN_KEY&&key!==BOMB_KEY)queueLootIndicator(m);
      }).catch(()=>coop.items.delete(id));
    }
    if(entry.model){entry.model.position.set(x/100,y/100,z/100);entry.model.userData.hp=hp}
  }
  for(const [id,e] of coop.items)if(!items.has(id)){
    if(e.model){if(e.model.userData.placedModelKey===BOMB_KEY)spawnBombEffects(e.model.position);removePickup(e.model)}coop.items.delete(id);
  }
  if(first&&followers.length){
    if(data.view?.length===5&&data.view.every(Number.isFinite)){
      const [zoom,vertical,floor,grid,size]=data.view;
      cameraZoom=Math.max(.1,Math.min(5,zoom));cameraVerticalOffset=vertical;mapSize=Math.min(25,Math.max(1,size));
      blueprints.floorColor=floor;blueprints.gridColor=grid;
      paintGrid(gridGroundMaterial.map.image);gridGroundMaterial.map.needsUpdate=true;applyCameraOffset();
    }
    gameplayCameraFocus.copy(playerCenter());
    camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  }
  if(Number.isSafeInteger(data.coins)&&data.coins>coop.credited&&data.coins<1000000){
    earnCoins(data.coins-coop.credited);coop.credited=coinsCollected=data.coins;
  }
  chKills=data.kills||0;updateStats();blueprints.roundSeconds=data.duration;
  roundElapsed=data.end?blueprints.roundSeconds:Math.max(0,data.time);
  updateClock(0);
}
function guestFrame(dt){
  for(const s of coop.actors.values())s.position.lerp(s.userData.nextPoint,1-Math.exp(-dt*12));
  updateBlueprintAnimations(dt);updateActorCombatAnimations(dt);updateActorHealthWidgets(dt);updateParticles(dt);
}
async function campaignSync(){
  const c=coop;
  try{
    const reply=await c.session.send("sync",c.guest?{order:c.order}:{state:campaignSnapshot()});
    const snapshot=c.guest&&reply.state?JSON.parse(reply.state):null;
    if(snapshot?.end){applySnapshot(snapshot);return}
    if(reply.moves?.some(m=>m.length===2&&m[1]!==c.session.me))throw Error("Left");
    if(snapshot)applySnapshot(snapshot);
    if(!c.guest&&reply.order&&reply.order[0]>c.sequence){
      const [seq,x,z,id]=reply.order;c.sequence=seq;
      const p=playerCenter();
      const point=clampToMap(new THREE.Vector3(x,GROUND_Y,z),mapBounds(p,mapSize,1));
      c.partner.goal=[...placedModels,...followers,...enemyUnits].find(m=>m.id===id&&m.userData.alive&&m.userData.horde!==c.partner)??point;
      for(const s of c.partner.soldiers){s.userData.lootSlam=null;s.userData.roamTarget=null;if(!id){releaseStaleDuel(s);s.userData.charge=null}}
    }
    c.last=performance.now();
  }catch(error){
    if(error.message==="Left"||performance.now()-c.last>6500){
      if(!c.guest){c.partner.remote=false;coop=null;for(const id of ["editor-open","pause","restart","companies","retry"])$(id).hidden=false;}
      else{mode="paused";$("pause-status").textContent="Host disconnected · Tap Home";$("pause-status").hidden=false}
      return;
    }
  }
  if(mode!=="end")setTimeout(campaignSync,90);
}

function start(){
  stage?.dispose();stage=null;
  if(activeHeroId!==progress.choice){
    bindHero(savedEditorSettings);
    markActiveHero();
    resetPlayerArmyAfterDefeat();
  }
  updateClock(0);
  mode="playing";for(const model of placedModels)if((model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.energyPickup)&&model.userData.alive)queueLootIndicator(model);$("title-screen").classList.add("hidden");$("hud").classList.remove("hidden");syncPauseStatus();setActionIcon("sound",audioOn?"sound":"mute",audioOn?STR.audioOn:STR.audioOff);updateStats();sounds.music.play().catch(()=>{});}

$("training").onclick=()=>{start();openEditor();$("editor-live-preview").click()};
$("begin").onclick=start;
$("retry").onclick=()=>$("restart").click();
$("game-home").onclick=$("end-home").onclick=()=>location.reload();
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
  const alert=document.createElement("span");alert.className="loot-alert";alert.textContent="!";element.append(alert);
  $("loot-indicators").append(element);lootIndicators.set(model,{element,started:null});
}
// The bundled level normally shows only the glow. Add the thin line for
// landscape play on this profile, leaving editor and saved levels alone.
function usePhoneEdgeLines(){
  return mode!=="editor" && viewWidth>viewHeight && viewport.classList.contains("full-game-frame") &&
    savedEditorSettings===bundledLevel?.settings;
}
function updateLootIndicators(){
  const container=$("loot-indicators");
  container.hidden=mode!=="playing"&&mode!=="paused";
  container.classList.toggle("hide-loot-line",!lootIndicatorSettings.lootShowIndicator&&!usePhoneEdgeLines());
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
    element.querySelector(".loot-alert").hidden=!lootIndicatorSettings.lootAlertShow;element.style.setProperty("--loot-alert-width",lootIndicatorSettings.lootAlertWidth+"px");element.style.setProperty("--loot-alert-height",lootIndicatorSettings.lootAlertHeight+"px");element.style.setProperty("--loot-alert-text",lootIndicatorSettings.lootAlertText+"px");
    element.style.setProperty("--loot-length",length+"px");
    element.style.setProperty("--loot-thickness",lootIndicatorSettings.lootIndicatorThickness+"px");
    element.style.setProperty("--loot-glow",lootIndicatorSettings.lootIndicatorGlow);
    element.style.setProperty("--loot-glow-length",lootIndicatorSettings.lootBlobLength+"px");
    element.style.setProperty("--loot-extent",lootIndicatorSettings.lootIndicatorExtent);
    const center=model.position.clone();center.y+=.65;
    const view=center.clone().applyMatrix4(camera.matrixWorldInverse),projected=center.project(camera);
    let x=projected.x*viewWidth/2,y=-projected.y*viewHeight/2;
    if(view.z>0){x=-x;y=-y}
    if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    if(Math.abs(x)+Math.abs(y)<.001)y=1;
    const halfWidth=viewWidth/2,halfHeight=viewHeight/2;
    const scale=Math.min(halfWidth/Math.max(Math.abs(x),.001),halfHeight/Math.max(Math.abs(y),.001));
    const edgeX=x*scale,edgeY=y*scale,vertical=Math.abs(edgeX)>=halfWidth-.5,margin=Math.min(vertical?halfHeight:halfWidth,length/2+2);
    element.classList.toggle("vertical",vertical);
    element.style.left=(vertical?(edgeX<0?0:viewWidth):Math.max(margin,Math.min(viewWidth-margin,halfWidth+edgeX)))+"px";
    element.style.top=(vertical?Math.max(margin,Math.min(viewHeight-margin,halfHeight+edgeY)):(edgeY<0?0:viewHeight))+"px";
    element.dataset.edge=vertical?(edgeX<0?"left":"right"):(edgeY<0?"top":"bottom");
    element.style.opacity=String(opacity);
  }
}
const enemyIndicators=new Map();
function updateEnemyIndicators(){
  const container=$("enemy-indicators");
  const lineVisible=showIndicator||usePhoneEdgeLines();
  container.hidden=(!lineVisible&&!showIndicatorBlock&&!showEnemyAlert)||(mode!=="playing"&&mode!=="paused"&&mode!=="editor");
  container.classList.toggle("hide-indicator-line",!lineVisible);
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
      const alert=document.createElement("span");alert.className="enemy-alert";alert.textContent="!";indicator.append(alert);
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
    indicator.querySelector(".enemy-alert").hidden=!showEnemyAlert;indicator.style.setProperty("--alert-width",enemyAlertWidth+"px");indicator.style.setProperty("--alert-height",enemyAlertHeight+"px");indicator.style.setProperty("--alert-text",enemyAlertText+"px");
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
    let x=projected.x*viewWidth/2,y=-projected.y*viewHeight/2;
    if(view.z>0){x=-x;y=-y}
    if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    if(Math.abs(x)+Math.abs(y)<.001)y=1;
    const halfWidth=viewWidth/2,halfHeight=viewHeight/2;
    const scale=Math.min(halfWidth/Math.max(Math.abs(x),.001),halfHeight/Math.max(Math.abs(y),.001));
    const edgeX=x*scale,edgeY=y*scale;
    const vertical=Math.abs(edgeX)>=halfWidth-.5;
    indicator.classList.toggle("vertical",vertical);
    const horizontalMargin=Math.min(halfWidth,length/2+2),verticalMargin=Math.min(halfHeight,length/2+2);
    indicator.style.left=(vertical?(edgeX<0?0:viewWidth):Math.max(horizontalMargin,Math.min(viewWidth-horizontalMargin,halfWidth+edgeX)))+"px";
    indicator.style.top=(vertical?Math.max(verticalMargin,Math.min(viewHeight-verticalMargin,halfHeight+edgeY)):(edgeY<0?0:viewHeight))+"px";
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
    const {bombRing,blastRing,detectionPulse}=model.userData;
    if(bombRing){
      syncBombDebugRings(model.userData);
      const enabled=blueprints.bombDebugRings&&(mode==="playing"||mode==="paused"||mode==="editor");
      bombRing.visible=enabled;
      blastRing.visible=enabled&&blueprints.bombBlastRadius>blueprints.bombRadius;
      detectionPulse.visible=enabled;
      const phase=(totalTime%2.8)/2.8,eased=1-Math.pow(1-phase,3);
      detectionPulse.scale.setScalar(blueprints.bombRadius*Math.max(.04,eased));
      detectionPulse.material.opacity=.42*(1-phase)*(1-phase);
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
      const lootAnchor=soldier.userData.faction==="player"?companyAnchors.get(soldier.userData.companyId):null;
      const assigned=lootAnchor?.lootTarget?.userData.alive&&lootAnchor.lootTeam?.includes(soldier);
      const state=soldier.userData.lockedTarget?.userData.alive?"Fighting":assigned?(soldier.userData.orderPending?"Approaching box":"Attacking box"):lootAnchor?.lootTarget?.userData.alive?"Roaming":objective?objective:soldier.userData.orderPending?"Moving":pursuing?"Chasing":travelling?"Travelling":"Roaming";
      return '<div class="debug-soldier"><span>Soldier '+(index+1)+'</span><span>'+state+' · '+Math.ceil(soldier.userData.hp)+' HP</span></div>';
    }).join("");
    return '<details class="debug-soldiers" data-key="'+key+'"'+(openCards.has(key)?' open':'')+'><summary>Soldiers ('+soldiers.length+')</summary>'+rows+'</details>';
  };
  const groups=ensureCompanyLayout().map(company=>{
    const soldiers=company.soldiers.filter(s=>s.userData.alive),anchor=ensureCompanyAnchor(company.groupIndex);
    const fighting=soldiers.filter(s=>s.userData.lockedTarget?.userData.alive).length;
    const moving=soldiers.filter(s=>s.userData.orderPending).length;
    const state=fighting?"Fighting EN":anchor.lootTarget?.userData.alive?"Looting":moving?"Moving":"Roaming";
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
function alignGameFrame(){
  if(viewport.classList.contains("full-game-frame"))resetFrameScroll(window);
}
function resize(){
  // iOS may continue reporting portrait screen dimensions after rotation.
  viewport.classList.toggle("full-game-frame",usesFullGameFrame(screen.width,screen.height));
  const span=Math.max(screen.width,screen.height)+"px";
  if(viewport.style.getPropertyValue("--screen-span")!==span)viewport.style.setProperty("--screen-span",span);
  const width=viewport.clientWidth,height=viewport.clientHeight;
  const paintWidth=canvas.clientWidth,dpr=battlePixelRatio(paintWidth,height);
  leftExtension=-canvas.offsetLeft;
  // A rotation can change the scroll origin even if the frame size is unchanged.
  alignGameFrame();
  if(!width || !height || !paintWidth || (width===viewWidth && height===viewHeight && paintWidth===surfaceWidth && dpr===renderer.getPixelRatio()))return;
  viewWidth=width;
  viewHeight=height;
  surfaceWidth=paintWidth;
  renderer.setDrawingBufferSize(surfaceWidth,height,dpr);
  applyCameraOffset();
  if(mode!=="map")updateFloorTiles();
}
if(window.ResizeObserver){
  const observer=new ResizeObserver(resize);
  observer.observe(viewport);
  observer.observe(canvas);
}
window.addEventListener("resize",resize);
window.visualViewport?.addEventListener("resize",resize);
// iOS can restore a horizontal scroll offset after the last resize event.
window.addEventListener("scroll",alignGameFrame,{passive:true});
window.visualViewport?.addEventListener("scroll",alignGameFrame,{passive:true});
window.addEventListener("pageshow",resize);
window.addEventListener("orientationchange",()=>{touches.cancel();requestAnimationFrame(resize)});
resize();
const showViewport=new URLSearchParams(location.search).has("viewport");
if(showViewport){
  viewport.classList.add("viewport-debug");
}
const dev=new URLSearchParams(location.search).has("dev");if(dev)$("dev").style.display="block";
let frames=0,fps=0,fpsAt=performance.now(),acc=0,last=performance.now();const STEP=1/60;
function loop(now){
  if(document.hidden||mode==="title"||mode==="end"){last=now;requestAnimationFrame(loop);return}
  refreshEffectPreview(now/1000);
  const profile=mode==="editor"&&editorSimulation&&!document.hidden;
  const frameStart=profile?performance.now():0,frameMs=now-last;
  requestAnimationFrame(loop);let frame=Math.min(.05,frameMs/1000);last=now;acc+=frame;if(mode==="playing"||(mode==="editor"&&editorSimulation&&!editorDrag))totalTime+=frame;
  if(mode==="playing"&&!coop?.guest)updateClock(Math.max(0,frameMs)/1000);
  const gp0=navigator.getGamepads?.()[0], padDown=!!gp0?.buttons?.[0]?.pressed;
  if(!coop&&padDown&&!padPrev.has(0)&&mode!=="editor"){mode==="map"?closeMap():mode==="playing"&&openMap()} padDown?padPrev.add(0):padPrev.delete(0);
  const simulationStart=profile?performance.now():0;
  if(coop?.guest){acc=0;guestFrame(frame)}
  while(acc>=STEP){if(mode==="playing"||(mode==="editor"&&editorSimulation&&!editorDrag))updateBattle(STEP*tacticalCommandScale(selectedCompanyId!==null));acc-=STEP}
  const simulationMs=profile?performance.now()-simulationStart:0;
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
  if(bombShakeStarted!==null){
    const offset=mode==="playing"&&!reducedMotion&&bombShakeOffset(totalTime-bombShakeStarted,blueprints.bombShake,Math.min(viewWidth,viewHeight));
    if(offset)applyCameraOffset(offset.x,offset.y);
    else{bombShakeStarted=null;applyCameraOffset()}
  }
  if(mode==="playing"||mode==="editor")updateFloorTiles();
  if(mode==="editor"&&!editorSimulation&&!editorDrag)updateBlueprintAnimations(frame);
  for(const flag of flags)flag.rotation.y=-.12+Math.sin(totalTime*2+flag.id)*.08;
  for(const actor of followers){
    const anchor=companyAnchors.get(actor.userData.companyId);
    const assigned=anchor?.lootTarget?.userData.alive&&anchor.lootTeam?.includes(actor);
    const selected=(selectedCompanyId!==null&&actor.userData.companyId===selectedCompanyId)||assigned;
    updateCompanyBodyColor(actor);
    updateSoldierFeedback(actor,selected,totalTime,camera,viewHeight,soldierSettings.chSize,bodyEffectsFor(actor));
  }
  for(const actor of enemyUnits){updateEnemyBodyColor(actor);updateSoldierFeedback(actor,false,totalTime,camera,viewHeight,soldierSettings.enSize,bodyEffectsFor(actor))}
  if(selectedPlacement)gizmo.update();
  updateDestinationMarkers();
  updateEnemyIndicators();updateLootIndicators();updateDebugVisuals();updateCoinRangeRings();
  camera.updateMatrixWorld();
  const chTrail=trailOptions("ch"),enTrail=trailOptions("en");
  const trailSample=updateTrailPreview(frame);
  lungeTrails.update([...followers,...enemyUnits,...(trailSample?[trailSample]:[])],camera,frame,{enabled:mode==="playing"||(mode==="editor"&&(editorSimulation||trailSample)&&!editorDrag),reducedMotion,
    settingsFor:actor=>actor.userData.faction==="player"?chTrail:enTrail,
    gradientStart:actor=>bodyGradientUniforms[actor.userData.faction==="player"?"ch":"en"].value,isLunging:actor=>actor===trailSample||actor.userData.charge?.phase==="dash"||(actor.userData.duelPhase===DUEL_PHASE.LUNGE&&actor.userData.lockedTarget?.userData.alive),
    isBoosted:actor=>actor===trailSample||speedBoostActive(pickupEffectOwner(actor,playerPickupEffects),totalTime,blueprints.energyBoost)});
  const renderStart=profile?performance.now():0;
  renderer.render(scene,renderCamera(camera,extraCamera,viewWidth,viewHeight,leftExtension,surfaceWidth));
  const renderMs=profile?performance.now()-renderStart:0;
  updateHordeOverhead();
  if(profile&&frameMs>=40){
    const frameData={previousFrame,loadingModels,completedModels,coins:placedModels.filter(m=>m.userData.coinPickup).length,frameMs:+frameMs.toFixed(1),simulationMs:+simulationMs.toFixed(1),
      renderSubmitMs:+renderMs.toFixed(1),cpuFrameMs:+(performance.now()-frameStart).toFixed(1),
      ch:followers.filter(s=>s.userData.alive).length,en:enemyUnits.filter(s=>s.userData.alive).length,
      enemyHordes:enemyHordes.length,items:placedModels.length,
      fights:[...followers,...enemyUnits].filter(s=>s.userData.alive&&s.userData.lockedTarget?.userData.alive).length,
      charges:[...followers,...enemyUnits].filter(s=>s.userData.alive&&s.userData.charge).length,
      draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    performanceTracker.record(now,frameData);
    $("preview-performance-drops").textContent=performanceTracker.count+" slow frames recorded";
  }
  if(profile)previousFrame={cpuMs:Math.round(performance.now()-frameStart),simulationMs:Math.round(simulationMs),renderSubmitMs:Math.round(renderMs),completedModels,triangles:renderer.info.render.triangles};
  if(now-fpsAt>500){
    fps=Math.round(frames*1000/(now-fpsAt));
    if(profile)$("preview-performance-fps").textContent=fps+" FPS";
    if(showViewport)$("dev").textContent=`edge4 · HUD ${$("hud").clientWidth||viewWidth}×${viewHeight} · canvas ${surfaceWidth} · left ${-canvas.getBoundingClientRect().left} · scroll ${window.scrollX}`;
    else if(dev)$("dev").textContent=`${fps} fps · ${renderer.info.render.calls} draws · ${followers.length+enemyUnits.length} units`;
    updateDebugPanel();frames=0;fpsAt=now;
  }
  frames++;
}
requestAnimationFrame(loop);











