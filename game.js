import {resizeEditorGrates} from "./grate-editor-layout.js?v=399b221cdaab";
import {gemStumbleDuration,gemDefaults,gemBounds,GEM_MODEL_URL,gemGeometry,createGemPickupView,createGemBeam,gemHatchProgress,gemBeamProgress,gemChargeTicks,gemSpawnCycleTicks,gemFirstSpawnTicks} from "./gem-pickup.js?v=691eb46929a7";
import {gemLanding,gemArenaLayout,withCentralGemShaft,createSoloGemControl,nearestLandedGem} from "./gem-control.js?v=3f8ed386ec59";
import {grateJoints,snapPlacement,reflowGrateContacts} from "./grate-joints.js?v=5e2e90cdd664";
import {upgradeGrateFinish,GRATE_STEEL,GRATE_RIM,GRATE_CORNER_COLOUR,GRATE_METALNESS,GRATE_ROUGHNESS,grateHighlightGeometry,tintGrateHighlights,grateCornerPreference,saveGrateCornerPreference} from "./grate-appearance.js?v=d596a066f286";
import {balanceCrossroadsWalkways,closeWalkwayGaps,makeCrossroads,compactCrossroads,refineCrossroads,CROSSROADS_VERSION,fixedGrateFootprint} from "./crossroads.js?v=0ee00d65bed5";
import {campaignSpawn} from "./campaign-spawn.js?v=179f850143b9";
import {careerLevelFromURL,careerLevelURL,resolveCareerLevels} from "./career-levels.js?v=b2df9e30a5e1";
import {coinShading} from "./coin-shading.js?v=07617e032d25";
import {skinMarkCoverage,skinOutlineDistance,applySkinOutline} from "./skin-outline.js?v=2a0d229b0a4e";
import {paintConcrete,concreteSpan,concreteFinish} from "./concrete.js?v=d7203bc3c7cc";
import {paintInterlocking,span as interlockingSpan} from "./interlocking.js?v=cc86ec30cdd7";
import {paintCourtyardOctagons,span as octagonSpan} from "./octagon.js?v=4d86247aa39b";
import {paintHex,rows as hexRows} from "./hex-stone.js?v=54c3f2642db6";
import {paintStaggered,cells as staggeredCells} from "./staggered.js?v=0d7f984916a5";
import {paintCourtyard} from "./courtyard.js?v=7d3eeaace9a4";
import {DECAL,paintDecal,decalMesh,snapDecal} from "./floor-decals.js?v=26ad2d77d974";
import {queueGratePickup,gratePoint,reachableGrates,pickupGrates,onGrate} from "./grate-pickups.js?v=7f12c8c6b4d9";
import {hingedGrate} from "./hinged-grate.js?v=1a4e55ef7cea";
import {savedColourLibrary,saveGrateSwatches} from "./saved-colours.js?v=6da92517031a";
import {organicCircleRadius,circleFadeCoverage,circleFadeGLSL} from "./circle-fade.js?v=a6eebc02fa7b";
import {circleGridOffsets,circleGridGLSL} from "./circle-grid.js?v=29b303399f89";
import {landingDisk} from "./landing-prediction.js?v=1f603649b076";
import {openingPositions,homeWaypoint,homeHordeColour} from "./home-battle.js?v=eded022bdb28";
import {createArrowTrails} from "./arrow-trail.js?v=e6962a157589";
import {createAimPreview,previewVolley} from "./arrow-aim.js?v=8007315679e4";
import {createHudCounters,paintCounterFeedback} from "./hud-counters.js?v=0abab49cc808";
import {observeMovement,leadVolley,spendArrows,arrowCounter,planVolley,createVolleyQueue,createPerfectVolley} from "./arrow-volley.js?v=9d5b948e3e1b";
import {updateFuse} from "./bomb-fuse.js?v=103e5345fca2";
import {loadRelease,editorSource,useLocalLevel,reopenSettings,wireSettings,newReleaseAvailable,resolveSharedHud,withSharedHud} from "./settings-management.js?v=f704f67a47f5";
import {recordEnemyVolley,planEnemyVolley,blockedArrowTile,impactWobble,arrowDefaults,arrowBounds,embeddedSeconds} from "./arrow-projectile.js?v=506bbadb0b68";
import {setArrowBuried,visibleArrowPoint,arrowSizeFactor,weaponLandingAnchor} from "./arrow-view.js?v=a549085406fe";
import {coinLaunch,advanceCoin} from "./coin-motion.js?v=2a74919aabf2";
import {behaviourDefaults,behaviourBounds,soldierLogic,SOLDIER_STEP,applySoldierHit} from "./soldier-logic.js?v=9cf97cbe3b95";
import {campaignMatch} from "./campaign-match.js?v=0ff9fe8e2da4";
import {initHordeMenu,updateMenuCoins} from "./horde-menu.js?v=0724e6fc3af3";
import {heroes,heroKey,heroValues,attributes,heroBounds,heroDefaults,progress,earnCoins} from "./horde-roster.js?v=fd6753a0843f";
import {mountStage} from "./horde-stage.js?v=a0a9a8c1df5b";
import {createPerformanceTracker} from "./performance-tracker.js?v=2f808073a6dd";
import {projectileTargetDefaults as targetDefaults,daggerDefaults,seedDagger,daggerBoundsFrom,daggerFlagsFrom,daggerKey,daggerKeys,weaponSettings,weaponTargetAllowed,weaponSelectionDefaults,equippedWeapon,weaponStock,weaponPaletteKey} from "./weapon-profile.js?v=b90f027ab484";
import {makeDagger,styleDagger,styleDaggerGripColours} from "./dagger-model.js?v=958f1f932814";
import "./editor-layout.js?v=f179969d2c3a";
import {createLungeTrails,speedBoostActive} from "./lunge-trail.js?v=8c5a6eab960f";
import {chooseCompanyForAttack,shouldSupportBattle} from "./ch-cooperation.js?v=617e9240ae61";
import {renderCamera,landscapeFrame,edgeMargin,resetFrameScroll,frameSettler} from "./battlefield-view.js?v=4c086de30eab";
import {battlefieldTouches, framing} from "./battlefield-input.js?v=e34d2fa4a7f2";
import {syncGrateGridSettings,sharedGrateGridSettings,retiredGrate,readLocalLevel,validScene,defaultLevel,validateLevel,wireLevelFiles,readLevelCopies,duplicateLevel,saveLevelCopy,installLevelCopyDesign} from "./level-json.js?v=d8620f7461f2";
import "./editor-icons.js?v=e194610353dd";
import {DYNAMITE_KEY,dynamiteDefaults,dynamiteBounds,armDynamite} from "./dynamite-pickup.js?v=846174b0c22b";
import { BOMB_KEY, bombDefaults, bombBounds, triggerBomb, crossesBombShell, bombShakeOffset } from "./bomb-blueprint.js?v=67a30a02ab58";
import { COIN_DROP_LIMIT, coinDefaults, coinBounds, rollCoinDropCount, coinDropValues, coinScatterScale } from "./coin-blueprint.js?v=5ec18207f318";
import { recoverStalledHorde, recoverStalledPursuit, pursuitCoolingDown, resetEnemyLoot, chooseObjective, chooseRecoveryObjective, needsHealth, orangeBattle, selectPickupPriority, shouldFleeHorde } from "./enemy-objectives.js?v=cc747e1adf5f";
import { editorBoundary, editorSliderDistance, editorSliderValue, EDITOR_MIN_DISTANCE, editorZoomLimit, editorFog } from "./editor-map-view.js?v=4b74b25dec3d";
import { clampBattlefield, battlefieldCorners, arenaOrigin, itemDistance, edgeFocus, TILE_SIZE, ITEM_MARGIN, mapBounds, insideMap, chooseHordeSpawn, chooseItemSpawn, bufferedFloorKeys, addVisibleFloor } from "./map-window.js?v=5e53faee3176";
import { bodyEffectPulse, prepareBodyGradient, markRecruit, clearSoldierFeedback, updateSoldierFeedback, markHealed, updateHealingGlow, displayedHealth } from "./soldier-feedback.js?v=070f7903e7c0";
import { animationDefaults, animationBounds, animateBlueprint } from "./blueprint-animations.js?v=d37de665f957";
import { createPlacementGizmo } from "./placement-gizmo.js?v=dbb17bc12dbe";
import { straightGrate, squareGrateParts, squareGrateDefaults, squareGrateBounds } from "./square-grate.js?v=cd9fcd432efb";
import { floorCutouts, GRATE_HALF } from "./grate-floor.js?v=37112a7dffcd";
import { DROP_GRATE_KEY, FIXED_GRATE_KEY, HINGED_KEY, GRATE_KEY, STRAIGHT_GRATE_KEY, isGrate, grateCells, axes, scaleAxes, transformType, transformDefaults, transformBounds, migrateSizes, readAdjustment, applyModelTransform, clearGrateLayoutReference } from "./blueprint-transforms.js?v=3512bae4e977";
import { REFILL_KEY, HEALTH_KEY, SHIELD_KEY, INVINCIBLE_KEY, ENERGY_KEY, SQUARE_KEY, TALL_KEY, COIN_CRATE_KEY,coinCrateHealth,CRATE_KEY, COIN_KEY, migrateBoxCounts, spawnCategory, nearestInjured, collectHealth, collectShield, absorbShieldDamage, scheduleSpawns, pickupEffectOwner, isInvincible, applySpeedPickup } from "./pickup-blueprints.js?v=757c5a9049fe";
import {prepareCarton,repackCarton} from "./carton-layout.js?v=4a2d02e0eade";
import {syncCrateCoins} from "./crate-coins.js?v=d45c1d535be2";
import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js?v=relative1";
import { STR } from "./strings.js?v=d28e1faa22be";
import { expandedObstacle, findObstaclePath, pointInsideObstacle, gemShaftNavigation, gemShaftBlocks } from "./navigation.js?v=d0c646026086";
import { chargeImpact } from "./charge.js?v=a6ba87a4e04d";
import { BOX_MAX_HEALTH, isAssignedLootAttacker, clearLootAssignment, boxApproach, advanceLootSlam, lootAttackSlots, assignLootSlots, applyBoxDamage, rollLootOutcome, advanceIndicatorPulse, lootSpawnSpacing } from "./loot-interaction.js?v=3c3c3815cb86";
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
let cameraZoom = 1, ringThickness = .04, hordeHudSize=1, hordeHudOffset=0, showEnemyHordeHud=true;
// User magnification is transient. Keep the level's authored camera distance.
const playMagnification={landscape:1,portrait:1};
const levelOffset={landscape:0,portrait:0};
const levelZoom={landscape:1,portrait:1};
function cameraOrientation(){return viewHeight>viewWidth?"portrait":"landscape"}
function syncLevelZoom(){
  const previous=cameraZoom;
  cameraZoom=levelZoom[cameraOrientation()];
  if(previous===cameraZoom||mode==="map")return;
  const focus=homePreview?gameplayCameraFocus:(editorCamera?.focus??gameplayCameraFocus);
  const rescale=position=>position.sub(focus).multiplyScalar(previous/cameraZoom).add(focus);
  rescale(camera.position);
  if(homePreview)rescale(homePreview.cameraPosition);
  if(mode==="editor")updateEditorCameraRange();
  camera.updateMatrixWorld(true);
}
let bombShakeStarted=null;
function applyCameraOffset(x=0,y=0){
  const cameraVerticalOffset=levelOffset[cameraOrientation()];
  camera.aspect=viewWidth/viewHeight;
  camera.zoom=mode==="map"?1:framing(viewWidth,viewHeight)*playMagnification[cameraOrientation()];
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
import {createDust} from "./movement-dust.js?v=dfbddfa6b989";
import {createVisionCones} from "./vision-cones.js?v=71dc705f1c67";
const chVision=createVisionCones(battle,"ch"),enVision=createVisionCones(battle,"en");
const dust=createDust(battle);
const lungeTrails=createLungeTrails(battle);
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
const spawnProjection=new THREE.Matrix4(),spawnFrustum=new THREE.Frustum(),spawnSphere=new THREE.Sphere(new THREE.Vector3(),1.5);
const hoverable = [];
const flags = [];
let rngState = 0xC0FFEE;
function rand() { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; }
let homePreview=null;
let spectating=null;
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
const visionDefaults={},visionBounds={};
const visionRanges={
  Length:[1.8,.25,15,""],Gap:[0,-90,90,"%"],Width:[90,10,180,"°"],Edge:[.035,0,.25,""],Fade:[1.6,.1,5,"×"],Opacity:[13,0,100,"%"]
};
for(const side of ["ch","en"]){
  const prefix=side+"Vision";
  visionDefaults[prefix+"Enabled"]=true;
  visionDefaults[prefix+"Color"]=side==="ch"?0x62e6e3:0xff7569;
  visionBounds[prefix+"Color"]=[0,0xffffff];
  for(const [field,[value,min,max]] of Object.entries(visionRanges)){
    visionDefaults[prefix+field]=value;
    visionBounds[prefix+field]=[min,max];
  }
}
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
// Shared by old level imports, local saves and the global level editor.
const lightDefaults={sunPower:1.9,sunElevation:54,sunHeading:139,sunTint:0xfffbed,skyPower:1.55,skyTint:0xe4f5ff,bounceTint:0x758887,shadowStrength:88,mistTint:0x67bdbe,sceneExposure:.84,floorLight:1,floorRoughness:.96,edgeShade:7,postSaturation:110,postContrast:96,postBrightness:102};
const iconKeys=["ch","en"].flatMap(side=>Array.from({length:8},(_,i)=>side+"Horde"+(i+1)));
const iconDefaults={},iconBounds={};
for(const key of iconKeys){
  if(key==="chHorde1")continue; // Main soldiers use the active skin's branding colour.
  iconDefaults[key+"IconColor"]=0xfff9ef;
  iconBounds[key+"IconColor"]=[0,0xffffff];
}
const lightBounds={...iconBounds,skinPatternOutline:[0,48],skinPatternFade:[0,100],wrap0Primary:[0,16777215],wrap0Secondary:[0,16777215],wrap0Brand:[0,16777215],wrap1Primary:[0,16777215],wrap1Secondary:[0,16777215],wrap1Brand:[0,16777215],wrap2Primary:[0,16777215],wrap2Secondary:[0,16777215],wrap2Brand:[0,16777215],wrap3Primary:[0,16777215],wrap3Secondary:[0,16777215],wrap3Brand:[0,16777215],wrap4Primary:[0,16777215],wrap4Secondary:[0,16777215],wrap4Brand:[0,16777215],wrap5Primary:[0,16777215],wrap5Secondary:[0,16777215],wrap5Brand:[0,16777215],wrap6Primary:[0,16777215],wrap6Secondary:[0,16777215],wrap6Brand:[0,16777215],wrap7Primary:[0,16777215],wrap7Secondary:[0,16777215],wrap7Brand:[0,16777215],wrap8Primary:[0,16777215],wrap8Secondary:[0,16777215],wrap8Brand:[0,16777215],wrap9Primary:[0,16777215],wrap9Secondary:[0,16777215],wrap9Brand:[0,16777215],deletedSkins:[0,1023],chWrap:[0,9],dustOpacity:[0,100],dustLength:[0.3,5],dustTaper:[0,100],dustSoftness:[0,100],dustSize:[0.05,0.8],dustLife:[0.1,2],dustRate:[0,20],dustDelay:[0,2],dustAngle:[5,90],dustLimit:[10,500],pavingStyle:[0,7],pavingCut:[10,40],pavingNoise:[0,200],pavingMix:[0,200],pavingWide:[0,100],pavingGrey:[0,16777215],pavingColor:[0,16777215],stoneMaster:[0,100],stoneWear:[0,100],stoneMoss:[0,100],gridScale:[0.1,3],gridDepth:[0,100],gridVariation:[0,100],gridSoftness:[0,100],gridShadow:[0,100],gridHighlight:[0,100],gridSeed:[1,1000],postSaturation:[0,180],postContrast:[60,140],postBrightness:[60,140],alternateTile:[0,16777215],tileMix:[0,100],sunPower:[0,5],sunElevation:[20,85],sunHeading:[0,360],sunTint:[0,16777215],skyPower:[0,4],skyTint:[0,16777215],bounceTint:[0,16777215],shadowStrength:[0,100],mistTint:[0,16777215],sceneExposure:[0.35,1.6],floorLight:[0.5,3],floorRoughness:[0.3,1],edgeShade:[0,60]};
const gridDefaults={pavingStyle:2,pavingCut:25,pavingNoise:57,pavingGrey:0x848278,pavingMix:100,pavingWide:71,pavingColor:0xc4aa87,stoneMaster:30,stoneWear:55,stoneMoss:18,gridScale:.65,gridDepth:12,gridVariation:35,gridSoftness:60,gridShadow:15,gridHighlight:10,gridSeed:42};
const floorDefaults={...iconDefaults,skinPatternOutline:6,skinPatternFade:0,wrap0Primary:0x10ace6,wrap0Secondary:0xff2961,wrap0Brand:0xffffff,wrap1Primary:0x101c99,wrap1Secondary:0x84cdff,wrap1Brand:0xfff9f5,wrap2Primary:0x14116e,wrap2Secondary:0x719aff,wrap2Brand:0xfff9f5,wrap3Primary:0x191b20,wrap3Secondary:0xff4237,wrap3Brand:0xfff9ee,wrap4Primary:0x971906,wrap4Secondary:0xee5034,wrap4Brand:0xf1eedc,wrap5Primary:0x116779,wrap5Secondary:0x7bd8da,wrap5Brand:0xffffff,wrap6Primary:0x111215,wrap6Secondary:0x44474d,wrap6Brand:0xf54b10,wrap7Primary:0x25124e,wrap7Secondary:0xa478ff,wrap7Brand:0xa1ffda,wrap8Primary:0x061c3c,wrap8Secondary:0x13b6aa,wrap8Brand:0xfff7f5,wrap9Primary:0x290e52,wrap9Secondary:0xff6542,wrap9Brand:0xfff7f5,deletedSkins:0,chWrap:0,dustEnabled:true,dustOpacity:15,dustLength:1.65,dustTaper:85,dustSoftness:80,dustSize:0.18,dustLife:0.45,dustRate:4,dustDelay:0.4,dustAngle:25,dustLimit:150,...gridDefaults,...lightDefaults,...squareGrateDefaults,grateColor:GRATE_STEEL,grateSize:1,grateDepth:1,showGridLines:true,floorColor:0xd4dbc2,alternateTile:0x919981,tileMix:0,gridColor:0x606955,destinationMarkerSize:1.4,destinationMarkerColor:0xffffff};
const backdropDefaults={enHordeMin:2,enHordeMax:3,homeFog:.013,homeArrowScale:2,"homeZoom":85,"homeBombShake":3,"homeWaveSize":3,homeWaveDelay:1,"homeSurvivors":2,"homeWait":4,"homeBoxes":1,"homePickups":1,"homeRadius":9,"homeDelayMin":4,"homeDelayMax":8,"homeHeader":50,"homeSide":50};
const backdropBounds={enHordeMin:[1,12],enHordeMax:[1,12],homeFog:[0,.05],homeArrowScale:[.25,5],"homeZoom":[65,120],"homeBombShake":[0,10],"homeWaveSize":[2,3],homeWaveDelay:[0,15],"homeSurvivors":[0,10],"homeWait":[0,15],"homeBoxes":[0,3],"homePickups":[0,3],"homeRadius":[5,14],"homeDelayMin":[0,30],"homeDelayMax":[0,30],"homeHeader":[0,100],"homeSide":[0,100]};
const targetSwitches=[["aim-trail","arrowAimTrail"],["aim-ring","arrowAimRing"],["aim-grid","arrowAimGridVisible"],["visible","arrowTargetVisible"],["grid-visible","arrowTargetGridVisible"],["ring-visible","arrowTargetRingVisible"]];
const coinCrateDefaults={cartonWidth:100,cartonLength:100,cartonHeight:100,cartonEdge:100,cartonDiameter:100,cartonThickness:100,cartonFill:100,cartonLeaning:1,cartonClickEnabled:1,cartonClickColor:16768901,cartonClickIntensity:1,cartonClickGlow:0.45,cartonClickDuration:0.65,cartonDamageEnabled:1,cartonDamageColor:16729122,cartonDamageIntensity:1,cartonDamageGlow:0.45,cartonDamageDuration:0.24,coinCrateDrops:1,coinCrateSize:100,coinCrateMultiplier:12,coinCrateSpread:100};
const inventoryDefaults={inventorySize:64,inventorySpacing:4,inventoryIcon:36,inventoryShadow:3,inventoryOffset:14,inventoryColour:0x15171d,inventoryShade:0xff8b32,
  inventoryPaneColour:0x0c0d0e,inventoryPaneOpacity:48,inventoryPaneBlur:8,inventoryOverheadSize:65,inventoryOverheadOffset:8,inventoryPaneBorderColour:0xffffff,inventoryPaneBorderOpacity:80,inventoryPaneBorderWidth:1,inventoryPaneRadius:10,inventoryPanePadding:7,
  inventoryOverheadPaneColour:0x0c0d0e,inventoryOverheadPaneOpacity:48,inventoryOverheadPaneBlur:8,inventoryOverheadPaneBorderColour:0xffffff,inventoryOverheadPaneBorderOpacity:80,inventoryOverheadPaneBorderWidth:1,inventoryOverheadPaneRadius:10,inventoryOverheadPanePadding:7,inventoryOverheadSpacing:4,
  inventoryOverheadSlotRatio:1.2,inventoryOverheadSlotHeightRatio:.82,inventoryOverheadSlotRadius:7,inventoryOverheadIcon:36,inventoryOverheadBombScale:1,inventoryOverheadIconGap:15,inventoryOverheadIconStroke:1.9,inventoryOverheadIconColour:0xf1f2f4,inventoryOverheadCountSize:18,inventoryOverheadCountColour:0xffffff,inventoryOverheadShade:0xff8b32,
  inventorySlotRatio:1.2,inventorySlotHeightRatio:.82,inventorySlotRadius:7,inventorySlotBorderWidth:1,inventoryIconGap:15,inventoryIconStroke:1.9,inventoryIconColour:0xf1f2f4,inventoryCountSize:18,inventoryCountColour:0xffffff,inventoryMarkerWidth:14};
const inventoryBounds={inventoryStyleVersion:[2,2],inventorySize:[32,100],inventorySpacing:[0,32],inventoryIcon:[25,85],inventoryShadow:[0,9],inventoryOffset:[0,100],inventoryColour:[0,0xffffff],inventoryShade:[0,0xffffff],
  inventoryPaneColour:[0,0xffffff],inventoryPaneOpacity:[0,100],inventoryPaneBlur:[0,24],inventoryOverheadSize:[40,150],inventoryOverheadOffset:[-30,100],inventoryPaneBorderColour:[0,0xffffff],inventoryPaneBorderOpacity:[0,100],inventoryPaneBorderWidth:[0,6],inventoryPaneRadius:[0,32],inventoryPanePadding:[0,24],
  inventoryOverheadPaneColour:[0,0xffffff],inventoryOverheadPaneOpacity:[0,100],inventoryOverheadPaneBlur:[0,24],inventoryOverheadPaneBorderColour:[0,0xffffff],inventoryOverheadPaneBorderOpacity:[0,100],inventoryOverheadPaneBorderWidth:[0,6],inventoryOverheadPaneRadius:[0,32],inventoryOverheadPanePadding:[0,24],inventoryOverheadSpacing:[0,32],
  inventoryOverheadSlotRatio:[.9,1.6],inventoryOverheadSlotHeightRatio:[.6,1.25],inventoryOverheadSlotRadius:[0,24],inventoryOverheadIcon:[25,85],inventoryOverheadBombScale:[.5,3],inventoryOverheadIconGap:[0,30],inventoryOverheadIconStroke:[.5,4],inventoryOverheadIconColour:[0,0xffffff],inventoryOverheadCountSize:[10,32],inventoryOverheadCountColour:[0,0xffffff],inventoryOverheadShade:[0,0xffffff],
  inventorySlotRatio:[.9,1.6],inventorySlotHeightRatio:[.6,1.25],inventorySlotRadius:[0,24],inventorySlotBorderWidth:[0,5],inventoryIconGap:[0,30],inventoryIconStroke:[.5,4],inventoryIconColour:[0,0xffffff],inventoryCountSize:[10,32],inventoryCountColour:[0,0xffffff],inventoryMarkerWidth:[0,40]};
const inventoryColourKeys=new Set(Object.keys(inventoryDefaults).filter(k=>/(Colour|Shade)$/.test(k)));
const inventoryPercentKeys=new Set(["inventoryIcon","inventoryOverheadSize","inventoryPaneOpacity","inventoryPaneBorderOpacity","inventoryOverheadPaneOpacity","inventoryOverheadPaneBorderOpacity","inventoryIconGap","inventoryCountSize","inventoryMarkerWidth","inventoryOverheadIcon","inventoryOverheadIconGap","inventoryOverheadCountSize"]);
const blueprintDefaults={crossroadsWalkwayVersion:0,...inventoryDefaults,inventoryStyleVersion:2,...weaponSelectionDefaults,...daggerDefaults,...coinCrateDefaults,...targetDefaults,...backdropDefaults,...arrowDefaults,arrowHudSize:1,consistentArrowSize:true,...behaviourDefaults,...heroDefaults,...floorDefaults,...trailDefaults,...visionDefaults,...chExtraColourDefaults,...enColourDefaults,chPermanentOutline:false,enPermanentOutline:false,chHorde1SecondaryColor:0xffffff,chHorde2SecondaryColor:0xffffff,chHorde3SecondaryColor:0xffffff,chHorde1Color:0xffffff,chHorde2Color:0xffffff,chHorde3Color:0xffffff,chBodyGradient:0,enBodyGradient:0,squareBodyGradient:0,tallBodyGradient:0,originalBodyGradient:0,crateBodyGradient:0,...bodyEffectDefaults,...rotationLockDefaults,...bombDefaults,...dynamiteDefaults,bombDynamite:false,...coinDefaults,...gemDefaults,energyLocked:false,energyBoost:1.5,energyDuration:10,energyRadius:1.5,energyCount:0,energyDelayMin:5,energyDelayMax:10,healthLocked:false,squareLocked:false,tallLocked:false,coinLocked:false,...transformDefaults,...animationDefaults,lootChargeSpeed:7,coinSizeX:1,coinSizeY:1,coinSizeZ:1,tallHealth:BOX_MAX_HEALTH,squareCount:1,tallCount:1,crateCount:0,shieldAmount:15,shieldCount:0,invincibleDuration:20,invincibleSpeed:1.5,invincibleCount:0,invincibleRadius:1.5,invincibleLiquidColor:0xff3030,invincibleLiquidGlow:1,healthAuraIntensity:.3,healthAuraSize:1,shieldAuraIntensity:.3,shieldAuraSize:1,invincibleAuraIntensity:.3,invincibleAuraSize:1,healthLiquidGlow:1,shieldLiquidGlow:1,healthLiquidColor:16777215,shieldLiquidColor:16777215,chHealthColor:0x35c9c2,enHealthColor:0xe53935,enHealthColorVersion:1,chShieldColor:0x9b7bff,enShieldColor:0x9b7bff,healAmount:15,healFillDelay:.3,healFillTime:4.5,healthDelayColor:0xffe0aa,chHealthBarSize:1,enHealthBarSize:1,chHealthBarOffset:0,enHealthBarOffset:0,squareHealthBarSize:1,tallHealthBarSize:1,pickupRadius:1.5,healthCount:2,healthDelayMin:5,healthDelayMax:10};
const blueprints={...blueprintDefaults};
const activeWeapon=()=>equippedWeapon(blueprints);
const editWeaponKey=key=>activeWeapon()==="dagger"&&daggerKeys.has(key)?daggerKey(key):key;
const activeWeaponSettings=()=>weaponSettings(blueprints,activeWeapon());
const editWeaponSettings=activeWeaponSettings;

const bodyGradientUniforms=Object.fromEntries(["ch","en","square","tall","original","crate"].map(side=>[side,{value:0}]));
const defaultEditorSettings={...blueprintDefaults,chRoam:2.6,enRoam:2.6,attack:4,detection:12,thickness:.04,zoom:1,portraitZoom:1,cameraVerticalOffset:0,portraitCameraVerticalOffset:0,hordeHudSize:1,hordeHudOffset:0,showEnemyHordeHud:true,fog:.013,mapSize:9,mapDepth:9,hordeCount:10,spawnSeparation:20,enRoamInterval:10,enRoamDistance:20,enRoamDistanceMin:12,enDisengagePercent:75,enChargeDistance:9,enChargeDelay:2.5,enChargeSpeed:16,chChargeDistance:9,chChargeDelay:2.5,chChargeSpeed:16,enSoldierMin:2,enSoldierMax:4,lootBoxHealth:BOX_MAX_HEALTH,lootBoxDelay:5,lootDelayMin:5,lootDelayMax:6,enemyAlertSize:18,enemyAlertWidth:18,enemyAlertHeight:18,enemyAlertText:13,enemyAlertLocked:false,showEnemyAlert:true,indicatorLength:42,indicatorThickness:4,indicatorGlow:1,blobLength:78,indicatorExtent:1,indicatorTiming:2,lootAlertSize:18,lootAlertWidth:18,lootAlertHeight:18,lootAlertText:13,lootAlertLocked:false,lootAlertShow:true,lootIndicatorLength:42,lootIndicatorThickness:4,lootIndicatorGlow:1,lootBlobLength:78,lootIndicatorExtent:1,lootIndicatorTiming:2,lootIndicatorInterval:5,lootPulseMin:5,lootPulseMax:6,enPulseMin:2,enPulseMax:3,lootShowIndicator:true,lootShowIndicatorBlock:true,enRoamSpeed:1,enSeekSpeed:1,enSway:1,enDamage:8,enSize:1,enHealth:25.6,chRoamSpeed:1,chSeekSpeed:.7,chSway:1,chDamage:10,chSize:1,chHealth:32,chSoldierCount:4,showRings:true,showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showNoFireRing:true,showEvadeRing:true,showNavigation:false,showCollision:false,showIndicator:false,showIndicatorBlock:false};
let mapSize=9,mapDepth=9,hordeCount=10,spawnSeparation=20,enRoamInterval=10,enRoamDistance=20,enRoamDistanceMin=12,enDisengagePercent=75,enChargeDistance=9,enChargeDelay=2.5,enChargeSpeed=16,chChargeDistance=9,chChargeDelay=2.5,chChargeSpeed=16,lootBoxHealth=BOX_MAX_HEALTH,lootBoxDelay=5,lootDelayMin=5,lootDelayMax=6;
let lootIndicatorSettings={},pulseRanges={};
let ringVisibility={showRoamRing:true,showChRoamRing:true,showEnRoamRing:true,showAttackRing:true,showDetectionRing:true,showNoFireRing:true,showEvadeRing:true};
let soldierSettings={},showRings=true,showNavigation=false,showCollision=false,showIndicator=false,showIndicatorBlock=false,enemyAlertSize=18,enemyAlertWidth=18,enemyAlertHeight=18,enemyAlertText=13,enemyAlertLocked=false,showEnemyAlert=true,indicatorLength=42,indicatorThickness=4,indicatorGlow=1,blobLength=78,indicatorExtent=1,indicatorTiming=2;
// Keep original CH controls bound to the equipped hero. Serialize these
// live controls back to their own slot, preserving Vanguard's legacy keys.
let vanguard,activeHeroId;
function bindHero(settings,id=progress.choice){
  vanguard=heroValues(settings,1);
  activeHeroId=id;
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
let floorSurface;
const sunlightOffset=new THREE.Vector3();
function applyLighting(){
  const b=blueprints;
  skyLight.color.setHex(b.skyTint);
  skyLight.groundColor.setHex(b.bounceTint);
  skyLight.intensity=b.skyPower;
  sun.color.setHex(b.sunTint);
  sun.intensity=b.sunPower;
  sun.shadow.intensity=b.shadowStrength/100;
  const angle=THREE.MathUtils.degToRad(b.sunHeading);
  const distance=144/Math.tan(THREE.MathUtils.degToRad(b.sunElevation));
  sunlightOffset.set(distance*Math.cos(angle),144,distance*Math.sin(angle));
  scene.fog.color.setHex(b.mistTint);
  scene.background.copy(scene.fog.color);
  renderer.toneMappingExposure=b.sceneExposure;
  if(floorSurface){
    floorSurface.roughness=b.floorRoughness;
    floorSurface.color.setScalar(b.floorLight);
  }
  // Grade the rendered battlefield only. DOM controls retain their original colours.
  renderer.domElement.style.filter=b.postSaturation===100&&b.postContrast===100&&b.postBrightness===100?"none":
    "saturate("+b.postSaturation+"%) contrast("+b.postContrast+"%) brightness("+b.postBrightness+"%)";
  const vignette=document.getElementById("vignette");
  vignette.style.mixBlendMode="normal";
  vignette.style.background=b.edgeShade?"radial-gradient(ellipse at center,transparent 52%,rgba(13,51,58,"+b.edgeShade/100+") 100%)":"none";
}
function applyEditorSettings(settings){
  for(const key of Object.keys(blueprints))blueprints[key]=settings[key];
  paintInventory();
  blueprints.grateCornerMarks=grateCornerPreference(globalThis.localStorage,settings.grateCornerMarks);
  applyLighting();
  for(const side of Object.keys(bodyGradientUniforms))bodyGradientUniforms[side].value=blueprints[side+"BodyGradient"]/100;
  CH_ROAM_RADIUS=settings.chRoam;EN_ROAM_RADIUS=settings.enRoam;CH_ATTACK_RADIUS=settings.attack;EN_DETECTION_RADIUS=settings.detection;
  lootBoxHealth=settings.lootBoxHealth;lootBoxDelay=settings.lootBoxDelay;lootDelayMin=settings.lootDelayMin;lootDelayMax=settings.lootDelayMax;
  mapSize=settings.mapSize;mapDepth=settings.mapDepth??mapSize;hordeCount=settings.hordeCount;spawnSeparation=settings.spawnSeparation;enRoamInterval=settings.enRoamInterval;enRoamDistance=settings.enRoamDistance;enRoamDistanceMin=settings.enRoamDistanceMin;enDisengagePercent=settings.enDisengagePercent??75;enChargeDistance=settings.enChargeDistance;enChargeDelay=settings.enChargeDelay;enChargeSpeed=settings.enChargeSpeed;chChargeDistance=settings.chChargeDistance;chChargeDelay=settings.chChargeDelay;chChargeSpeed=settings.chChargeSpeed;
  ringThickness=settings.thickness;levelZoom.landscape=settings.zoom;levelZoom.portrait=settings.portraitZoom??settings.zoom;syncLevelZoom();levelOffset.landscape=settings.cameraVerticalOffset;levelOffset.portrait=settings.portraitCameraVerticalOffset??settings.cameraVerticalOffset;hordeHudSize=settings.hordeHudSize;hordeHudOffset=settings.hordeHudOffset;showEnemyHordeHud=settings.showEnemyHordeHud;applyCameraOffset();scene.fog.density=settings.fog;showRings=settings.showRings;showNavigation=settings.showNavigation;showCollision=settings.showCollision;showIndicator=settings.showIndicator;showIndicatorBlock=settings.showIndicatorBlock;enemyAlertSize=settings.enemyAlertSize;enemyAlertWidth=settings.enemyAlertWidth;enemyAlertHeight=settings.enemyAlertHeight;enemyAlertText=settings.enemyAlertText;enemyAlertLocked=settings.enemyAlertLocked;showEnemyAlert=settings.showEnemyAlert;indicatorLength=settings.indicatorLength;indicatorThickness=settings.indicatorThickness;indicatorGlow=settings.indicatorGlow;blobLength=settings.blobLength;indicatorExtent=settings.indicatorExtent;indicatorTiming=settings.indicatorTiming;
  lootIndicatorSettings={lootAlertSize:settings.lootAlertSize,lootAlertWidth:settings.lootAlertWidth,lootAlertHeight:settings.lootAlertHeight,lootAlertText:settings.lootAlertText,lootAlertLocked:settings.lootAlertLocked,lootAlertShow:settings.lootAlertShow,lootIndicatorLength:settings.lootIndicatorLength,lootIndicatorThickness:settings.lootIndicatorThickness,lootIndicatorGlow:settings.lootIndicatorGlow,lootBlobLength:settings.lootBlobLength,lootIndicatorExtent:settings.lootIndicatorExtent,lootIndicatorTiming:settings.lootIndicatorTiming,lootIndicatorInterval:settings.lootIndicatorInterval,lootShowIndicator:settings.lootShowIndicator,lootShowIndicatorBlock:settings.lootShowIndicatorBlock};
  pulseRanges={lootPulseMin:settings.lootPulseMin,lootPulseMax:settings.lootPulseMax,enPulseMin:settings.enPulseMin,enPulseMax:settings.enPulseMax};
  ringVisibility={showRoamRing:settings.showRoamRing,showChRoamRing:settings.showChRoamRing,showEnRoamRing:settings.showEnRoamRing,showAttackRing:settings.showAttackRing,showDetectionRing:settings.showDetectionRing,showNoFireRing:settings.showNoFireRing,showEvadeRing:settings.showEvadeRing};
  soldierSettings={enRoamSpeed:settings.enRoamSpeed,enSeekSpeed:settings.enSeekSpeed,enSway:settings.enSway,enSoldierMin:settings.enSoldierMin,enSoldierMax:settings.enSoldierMax,enDamage:settings.enDamage,enSize:settings.enSize,enHealth:settings.enHealth,chRoamSpeed:settings.chRoamSpeed,chSeekSpeed:settings.chSeekSpeed,chSway:settings.chSway,chDamage:settings.chDamage,chSize:settings.chSize,chHealth:settings.chHealth,chSoldierCount:settings.chSoldierCount};
  bindHero(settings);
}
function currentEditorSettings(){
  return {...blueprints,chRoam:CH_ROAM_RADIUS,enRoam:EN_ROAM_RADIUS,attack:CH_ATTACK_RADIUS,detection:EN_DETECTION_RADIUS,thickness:ringThickness,zoom:levelZoom.landscape,portraitZoom:levelZoom.portrait,cameraVerticalOffset:levelOffset.landscape,portraitCameraVerticalOffset:levelOffset.portrait,hordeHudSize,hordeHudOffset,showEnemyHordeHud,fog:scene.fog.density,mapSize,mapDepth,hordeCount,spawnSeparation,enRoamInterval,enRoamDistance,enRoamDistanceMin,enDisengagePercent,enChargeDistance,enChargeDelay,enChargeSpeed,chChargeDistance,chChargeDelay,chChargeSpeed,lootBoxHealth,lootBoxDelay,lootDelayMin,lootDelayMax,showRings,showNavigation,showCollision,showIndicator,showIndicatorBlock,enemyAlertSize,enemyAlertWidth,enemyAlertHeight,enemyAlertText,enemyAlertLocked,showEnemyAlert,indicatorLength,indicatorThickness,indicatorGlow,blobLength,indicatorExtent,indicatorTiming,...lootIndicatorSettings,...pulseRanges,...ringVisibility,...soldierSettings,...rosterPatch()};
}
// Switch old stock lighting to the board palette once. Keep manually edited values.
function upgradeBoard(settings,source){
  if(source?.inventoryStyleVersion!==2){
    // The approved dark outlined inventory replaces the old gold buttons.
    const offset=settings.inventoryOffset;
    Object.assign(settings,inventoryDefaults,{inventoryStyleVersion:2,inventoryOffset:offset??inventoryDefaults.inventoryOffset});
  }
  if(source?.inventoryPaneBlur===undefined&&source?.inventoryPaneOpacity===92)settings.inventoryPaneOpacity=48;
  // Old saves get the same frosted design as their existing bottom pane.
  // Once customised, the floating pane remains independently editable.
  for(const suffix of ["PaneColour","PaneOpacity","PaneBlur","PaneBorderColour","PaneBorderOpacity","PaneBorderWidth","PaneRadius","PanePadding","Spacing","SlotRatio","SlotHeightRatio","SlotRadius","Icon","IconGap","IconStroke","IconColour","CountSize","CountColour","Shade"]){
    const key="inventoryOverhead"+suffix;
    if(source?.[key]===undefined)settings[key]=settings["inventory"+suffix]??settings[key];
  }
  if(source?.gemShaftCornerColor==null&&source?.grateCornerColor!=null)settings.gemShaftCornerColor=source.grateCornerColor;
  if(source?.gemGridRingColor==null&&source?.gemShaftEdgeColor!=null)settings.gemGridRingColor=source.gemShaftEdgeColor;
  if(source?.gemShaftInteriorColor==null&&source?.gemShaftEdgeColor!=null)settings.gemShaftInteriorColor=source.gemShaftEdgeColor;
  if(source?.gemStumbleRate==null&&source?.gemSpawnHeight===1.9&&(source.gemSpawnHeightVariation??.18)===.18){
    settings.gemSpawnHeight=gemDefaults.gemSpawnHeight;
    settings.gemSpawnHeightVariation=gemDefaults.gemSpawnHeightVariation;
  }
  migrateRetiredFloor(settings);
  if(source?.pavingGrey===0x908078)settings.pavingGrey=gridDefaults.pavingGrey;
  if(source?.alternateTile!=null)return;
  const old={sunPower:2.2,sunElevation:52,sunHeading:139,sunTint:16770232,skyPower:1.3,skyTint:16774367,bounceTint:11832434,shadowStrength:90,mistTint:15123352,sceneExposure:.95,floorLight:1.85,floorRoughness:.9,edgeShade:12};
  for(const key of Object.keys(old))if(source?.[key]===old[key])settings[key]=lightDefaults[key];
  if([0x82776d,ENVIRONMENT.groundColor].includes(source?.floorColor))settings.floorColor=floorDefaults.floorColor;
  if(source?.gridColor===ENVIRONMENT.gridColor)settings.gridColor=floorDefaults.gridColor;
}
// Keep saved colours and slider values when replacing retired floor 5.
function migrateRetiredFloor(settings){
  if(settings?.pavingStyle===5)settings.pavingStyle=2;
  if(settings){
    delete settings.pavingCurve;
    delete settings.pavingFrequency;
  }
}
function loadEditorSettings(saved){
  try{
    const stored=saved&&{...defaultEditorSettings,...saved,...seedDagger(saved)};
    if(stored){
      if(saved.mapDepth===undefined)stored.mapDepth=stored.mapSize;
      upgradeBoard(stored,saved);
      upgradeGrateFinish(stored,saved);
      if(saved.portraitCameraVerticalOffset===undefined)stored.portraitCameraVerticalOffset=stored.cameraVerticalOffset;
      if(saved.portraitZoom===undefined)stored.portraitZoom=stored.zoom;
      if(saved.homeFog===undefined)stored.homeFog=stored.fog;
      if(saved.homeArrowScale===undefined)stored.homeArrowScale=stored.arrowScale;
      if(saved.enArrowDamage===undefined)stored.enArrowDamage=stored.arrowDamage;
      if(!Number.isInteger(stored.arrowWaves)||!Number.isInteger(stored.enArrowWaves))return null;
      if(saved.destinationMarkerColor===0x39a9ff)stored.destinationMarkerColor=0xffffff;
      if(saved.enHealthColorVersion!==1){stored.enHealthColor=0xe53935;stored.enHealthColorVersion=1}
      for(let i=1;i<=3;i++)if(saved["chHorde"+i+"SecondaryColor"]===undefined)stored["chHorde"+i+"SecondaryColor"]=stored["chHorde"+i+"Color"];
      if(saved.enemyAlertWidth===undefined&&Number.isFinite(saved.enemyAlertSize)){stored.enemyAlertWidth=saved.enemyAlertSize;stored.enemyAlertHeight=saved.enemyAlertSize;stored.enemyAlertText=Math.max(6,Math.round(saved.enemyAlertSize*.72))}
      if(saved.lootAlertWidth===undefined&&Number.isFinite(saved.lootAlertSize)){stored.lootAlertWidth=saved.lootAlertSize;stored.lootAlertHeight=saved.lootAlertSize;stored.lootAlertText=Math.max(6,Math.round(saved.lootAlertSize*.72))}
      if(saved.tallHealth===undefined)stored.tallHealth=stored.lootBoxHealth;
      if(Number.isInteger(stored.healthCount))stored.healthCount=Math.min(10,stored.healthCount);
      // Replace the generated legacy shade while preserving custom hero colours.
      for(let id=2;id<=40;id++){
        const key=heroKey(id,"chHorde1SecondaryColor");
        if(saved[key]===undefined||saved[key]===0x636a69)
          stored[key]=stored.chHorde1SecondaryColor;
      }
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
    const bounds={cartonWidth:[50,220],cartonLength:[50,220],cartonHeight:[50,220],cartonEdge:[40,300],cartonDiameter:[60,180],cartonThickness:[60,200],cartonFill:[0,120],cartonLeaning:[0,1],cartonClickEnabled:[0,1],cartonClickColor:[0,16777215],cartonClickIntensity:[0,2],cartonClickGlow:[0,2],cartonClickDuration:[0.1,3],cartonDamageEnabled:[0,1],cartonDamageColor:[0,16777215],cartonDamageIntensity:[0,2],cartonDamageGlow:[0,2],cartonDamageDuration:[0.1,3],coinCrateDrops:[1,12],coinCrateSize:[25,300],coinCrateMultiplier:[1,50],coinCrateSpread:[0,300],arrowAimColor:[0,0xffffff],arrowAimOpacity:[0,100],arrowAimSize:[100,300],arrowAimWidth:[.01,1],arrowAimRingOpacity:[0,100],arrowAimRingWidth:[.01,.4],arrowAimRingFade:[0,300],arrowNoFireFade:[0,300],arrowTargetFade:[0,300],arrowTargetOpacity:[0,100],arrowTargetSize:[100,200],arrowTargetGridWidth:[.025,3],arrowGridSize:[.25,3],arrowTargetGridSize:[.25,3],arrowAimGridSize:[.25,3],arrowAimGridWidth:[.025,3],arrowTargetRingWidth:[.25,3],arrowTargetColor:[0,0xffffff],...backdropBounds,...arrowBounds,...behaviourBounds,...heroBounds,...lightBounds,...squareGrateBounds,grateFinishVersion:[1,3],gratePreviewScale:[1,2],grateSize:[.1,8],grateDepth:[.25,2],grateColor:[0,0xffffff],floorColor:[0,0xffffff],gridColor:[0,0xffffff],destinationMarkerColor:[0,0xffffff],destinationMarkerSize:[.3,4],arrowHudSize:[.5,3],...trailBounds,...visionBounds,...Object.fromEntries([...Object.keys(chExtraColourDefaults),...Object.keys(enColourDefaults)].map(key=>[key,[0,0xffffff]])),chHorde1SecondaryColor:[0,16777215],chHorde2SecondaryColor:[0,16777215],chHorde3SecondaryColor:[0,16777215],chHorde1Color:[0,16777215],chHorde2Color:[0,16777215],chHorde3Color:[0,16777215],chBodyGradient:[0,100],enBodyGradient:[0,100],squareBodyGradient:[0,100],tallBodyGradient:[0,100],originalBodyGradient:[0,100],crateBodyGradient:[0,100],...Object.fromEntries(Object.keys(bodyEffectDefaults).map(key=>[key,key.endsWith("Color")?[0,0xffffff]:key.endsWith("Duration")?[.1,30]:[0,3]])),lootChargeSpeed:[4,30],energyBoost:[1,3],energyDuration:[1,180],energyRadius:[.25,6],energyCount:[0,10],energyDelayMin:[0,59],energyDelayMax:[1,60],lootAlertWidth:[6,96],lootAlertHeight:[6,96],lootAlertText:[6,69],lootAlertSize:[10,48],enemyAlertWidth:[6,96],enemyAlertHeight:[6,96],enemyAlertText:[6,69],enemyAlertSize:[10,48],hordeHudSize:[.7,2],hordeHudOffset:[-100,100],...bombBounds,...dynamiteBounds,...coinBounds,...gemBounds,...transformBounds,...animationBounds,tallHealth:[1,200],squareCount:[0,12],tallCount:[0,12],crateCount:[0,12],shieldAmount:[1,100],shieldCount:[0,10],invincibleDuration:[1,60],invincibleSpeed:[1,3],invincibleCount:[0,10],invincibleRadius:[.25,6],invincibleLiquidColor:[0,16777215],invincibleLiquidGlow:[0,5],healthAuraIntensity:[0,2],healthAuraSize:[.5,3],shieldAuraIntensity:[0,2],shieldAuraSize:[.5,3],invincibleAuraIntensity:[0,2],invincibleAuraSize:[.5,3],healthLiquidGlow:[0,5],shieldLiquidGlow:[0,5],healthLiquidColor:[0,16777215],shieldLiquidColor:[0,16777215],chHealthColor:[0,16777215],enHealthColor:[0,16777215],enHealthColorVersion:[1,1],chShieldColor:[0,16777215],enShieldColor:[0,16777215],healAmount:[1,100],healFillDelay:[0,1],healFillTime:[.1,6],healthDelayColor:[0,16777215],chHealthBarSize:[.5,4],enHealthBarSize:[.5,4],chHealthBarOffset:[-.5,2],enHealthBarOffset:[-.5,2],squareHealthBarSize:[.5,4],tallHealthBarSize:[.5,4],pickupRadius:[.75,6],healthCount:[0,10],healthDelayMin:[0,59],healthDelayMax:[1,60],chRoam:[1,10.5],enRoam:[1,10.5],attack:[3.6,24],detection:[8.1,20],thickness:[.02,.2],zoom:[.35,1.5],portraitZoom:[.35,1.5],cameraVerticalOffset:[-.3,.3],portraitCameraVerticalOffset:[-.3,.3],fog:[0,.05],mapSize:[3,21],mapDepth:[3,21],hordeCount:[1,12],spawnSeparation:[0,50],enRoamInterval:[1,60],enRoamDistance:[2,50],enRoamDistanceMin:[1,49],enDisengagePercent:[10,120],enChargeDistance:[1,10],enChargeDelay:[0,10],enChargeSpeed:[4,30],chChargeDistance:[1,10],chChargeDelay:[0,10],chChargeSpeed:[4,30],lootBoxHealth:[1,200],lootBoxDelay:[0,60],lootDelayMin:[0,59],lootDelayMax:[1,60],indicatorLength:[10,120],indicatorThickness:[1,12],indicatorGlow:[0,5],blobLength:[1,300],indicatorExtent:[.1,4],indicatorTiming:[.5,6],lootIndicatorLength:[10,120],lootIndicatorThickness:[1,12],lootIndicatorGlow:[0,5],lootBlobLength:[1,300],lootIndicatorExtent:[.1,4],lootIndicatorTiming:[.5,6],lootIndicatorInterval:[1,10],lootPulseMin:[1,10],lootPulseMax:[1,10],enPulseMin:[1,10],enPulseMax:[1,10],enRoamSpeed:[.25,3],enSeekSpeed:[.25,3],enSway:[0,2],...coinBounds,...gemBounds,enSoldierMin:[0,20],enSoldierMax:[0,20],enDamage:[1,30],enSize:[.5,2],enHealth:[1,100],chRoamSpeed:[.25,3],chSeekSpeed:[.25,3],chSway:[0,2],chDamage:[1,30],chSize:[.5,2],chHealth:[1,100],chSoldierCount:[1,40]};
    Object.assign(bounds,{crossroadsWalkwayVersion:[0,1]},inventoryBounds,daggerBoundsFrom(bounds),{weaponSelection:[0,1],weaponLandingDepth:[0,150]});
    if(!Number.isInteger(stored?.weaponSelection))return null;
    if(!stored||typeof stored.showRings!=="boolean"||["showRoamRing","showChRoamRing","showEnRoamRing","showAttackRing","showDetectionRing","showEvadeRing","showNoFireRing"].some(key=>typeof stored[key]!=="boolean")||typeof stored.showNavigation!=="boolean"||typeof stored.showCollision!=="boolean"||typeof stored.showIndicator!=="boolean"||typeof stored.showIndicatorBlock!=="boolean"||typeof stored.lootShowIndicator!=="boolean"||typeof stored.lootShowIndicatorBlock!=="boolean"||!Object.entries(bounds).every(([key,[min,max]])=>typeof stored[key]==="number"&&Number.isFinite(stored[key])&&stored[key]>=min&&stored[key]<=max))return null;
    if(stored.enRoamDistanceMin>=stored.enRoamDistance)stored.enRoamDistanceMin=stored.enRoamDistance-1;
    for(const type of ["health","bomb","energy","refill"]){
      const min=type+"DelayMin",max=type+"DelayMax";
      if(stored[min]>=stored[max])stored[max]=stored[min]+1;
    }
    for(const key of Object.keys(backdropBounds))if(!["homeBombShake","homeFog","homeArrowScale"].includes(key))stored[key]=Math.round(stored[key]);
    stored.homeDelayMax=Math.max(stored.homeDelayMin,stored.homeDelayMax);
    stored.enHordeMin=Math.min(stored.enHordeMin,stored.enHordeMax);
    if(stored.lootDelayMin>=stored.lootDelayMax){stored.lootDelayMax=Math.min(60,stored.lootDelayMin+1);stored.lootDelayMin=Math.min(stored.lootDelayMin,stored.lootDelayMax-1)}
    for(const type of ["loot","en"]){
      const min=type+"PulseMin",max=type+"PulseMax";
      if(stored[min]>=stored[max]){stored[max]=Math.min(10,stored[min]+1);stored[min]=Math.min(stored[min],stored[max]-1)}
    }
    if(["startingArrows","enStartingArrows","arrowsPerPickup","arrowWaves","enArrowWaves"].some(k=>!Number.isInteger(stored[daggerKey(k)])))return null;
    if(!Number.isInteger(stored.enStartingArrows)||!Number.isInteger(stored.startingArrows)||!Number.isInteger(stored.arrowsPerPickup)||!Number.isInteger(stored.roundSeconds)||!Number.isInteger(stored.multiplayerHordeCount)||heroes.some(h=>!Number.isInteger(stored[heroKey(h.id,"chSoldierCount")])))return null;
    stored.bombBlastRadius=Math.max(stored.bombRadius,stored.bombBlastRadius);
    const blueprintFlags={...daggerFlagsFrom(stored),grateCornerMarks:stored.grateCornerMarks!==false,grateSeamless:stored.grateSeamless!==false,dustEnabled:stored.dustEnabled!==false,...Object.fromEntries(targetSwitches.map(([,key])=>[key,stored[key]!==false])),arrowTrailVisible:stored.arrowTrailVisible!==false,arrowGridVisible:stored.arrowGridVisible!==false,arrowRingVisible:stored.arrowRingVisible!==false,bombFuseEnabled:stored.bombFuseEnabled!==false,bombDynamite:stored.bombDynamite===true,consistentArrowSize:stored.consistentArrowSize!==false,showGridLines:stored.showGridLines!==false,chPermanentOutline:stored.chPermanentOutline===true,enPermanentOutline:stored.enPermanentOutline===true,...Object.fromEntries(Object.keys(rotationLockDefaults).map(key=>[key,stored[key]===true])),energyFloatOnly:stored.energyFloatOnly===true,bombFloatOnly:stored.bombFloatOnly===true,energyLocked:stored.energyLocked===true,lootAlertLocked:stored.lootAlertLocked===true,lootAlertShow:stored.lootAlertShow!==false,enemyAlertLocked:stored.enemyAlertLocked===true,showEnemyAlert:stored.showEnemyAlert!==false,showEnemyHordeHud:stored.showEnemyHordeHud!==false,coinShowRanges:stored.coinShowRanges===true,healthFloatOnly:stored.healthFloatOnly===true,bombDebugRings:typeof stored.bombDebugRings==="boolean"?stored.bombDebugRings:bombDefaults.bombDebugRings};
    for(const side of ["ch","en"])blueprintFlags[side+"VisionEnabled"]=stored[side+"VisionEnabled"]!==false;
    for(const side of ["ch","en"])for(const field of trailSwitches){
      const key=side+"Trail"+field;
      blueprintFlags[key]=stored[key]!==false;
    }
    for(const type of blueprintTypes){
      const key=type+"Animation";
      blueprintFlags[key]=typeof stored[key]==="boolean"?stored[key]:animationDefaults[key];
      blueprintFlags[type+"Locked"]=stored[type+"Locked"]===true;
    }
    return {...blueprintFlags,...Object.fromEntries(Object.keys(bounds).map(key=>[key,stored[key]])),showRings:stored.showRings,showRoamRing:stored.showRoamRing,showChRoamRing:stored.showChRoamRing,showEnRoamRing:stored.showEnRoamRing,showAttackRing:stored.showAttackRing,showDetectionRing:stored.showDetectionRing,showNoFireRing:stored.showNoFireRing,showEvadeRing:stored.showEvadeRing,showNavigation:stored.showNavigation,showCollision:stored.showCollision,showIndicator:stored.showIndicator,showIndicatorBlock:stored.showIndicatorBlock,lootShowIndicator:stored.lootShowIndicator,lootShowIndicatorBlock:stored.lootShowIndicatorBlock};
  }catch{return null}
}
const obsoleteGrate=key=>key===retiredGrate||(isGrate(key)&&key!==DROP_GRATE_KEY&&key!==FIXED_GRATE_KEY);
const levelKeys=new Set([...document.querySelectorAll("[data-model-key]")].map(el=>el.dataset.modelKey));
levelKeys.add(DECAL);
const checkLevel=data=>{
  // Legacy releases predate independent camera offsets and HUD controls.
  const {arrowHudSize,enDisengagePercent}=defaultEditorSettings;
  const {zoom:portraitZoom,cameraVerticalOffset:portraitCameraVerticalOffset}=data.settings??{};
  const settings={crossroadsWalkwayVersion:0,...dynamiteDefaults,...inventoryDefaults,inventoryStyleVersion:2,...gemDefaults,...weaponSelectionDefaults,...daggerDefaults,arrowHudSize,enDisengagePercent,portraitZoom,portraitCameraVerticalOffset,...coinCrateDefaults,...targetDefaults,showNoFireRing:true,...backdropDefaults,...bombDefaults,...dynamiteDefaults,bombDynamite:false,...arrowDefaults,consistentArrowSize:true,multiplayerHordeCount:10,coinThickness:coinDefaults.coinThickness,coinShading:coinDefaults.coinShading,...behaviourDefaults,...heroDefaults,...floorDefaults,lootChargeSpeed:7,enHealthColorVersion:0,...trailDefaults,...visionDefaults,...chExtraColourDefaults,...enColourDefaults,chPermanentOutline:false,enPermanentOutline:false,chHorde1Color:0xffffff,chHorde2Color:0xffffff,chHorde3Color:0xffffff,...data.settings,...seedDagger(data.settings)};
  for(let i=1;i<=3;i++)if(settings["chHorde"+i+"SecondaryColor"]===undefined)settings["chHorde"+i+"SecondaryColor"]=settings["chHorde"+i+"Color"];
  settings.mapDepth??=settings.mapSize;
  upgradeBoard(settings,data.settings);
  upgradeGrateFinish(settings,data.settings??{});
  if(data.settings?.homeFog===undefined)settings.homeFog=settings.fog;
  if(data.settings?.homeArrowScale===undefined)settings.homeArrowScale=settings.arrowScale;
  if(data.settings?.enArrowDamage===undefined)settings.enArrowDamage=settings.arrowDamage;
  return validateLevel({...data,settings,models:Array.isArray(data.models)?data.models.filter(m=>!obsoleteGrate(m?.key)):data.models},levelKeys,loadEditorSettings);
};
// Level and soldier files have built-in fallbacks. Don't hold the menu
// indefinitely when a mobile connection stalls during a response.
async function startupAsset(load){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),6000);
  try{return await load(controller.signal)}
  finally{clearTimeout(timer)}
}
const source=editorSource();
const [secondRelease,release,originalLevel,bundledCopy]=await Promise.all([
  startupAsset(signal=>loadRelease(checkLevel,signal,2)),
  startupAsset(signal=>loadRelease(checkLevel,signal)),
  startupAsset(signal=>defaultLevel(checkLevel,signal)).catch(error=>{console.warn("Could not open level",error);return null}),
  startupAsset(async signal=>{
    const response=await fetch("./levels/level-2.json",{cache:"no-store",signal});
    if(!response.ok)return null;
    return checkLevel(await response.json());
  }).catch(error=>{console.warn("Could not open Level 2",error);return null})
]);
const globalHud=resolveSharedHud([release,secondRelease],(release.level??secondRelease.level)?.settings);
const hudRevision=Math.max(release.hudRevision??0,secondRelease.hudRevision??0);
let savedOriginal=null,savedCopy=null,careerDraft=null,savedDesign=null;
try{
  const copies=readLevelCopies(localStorage);
  if(copies){
    savedDesign=copies.design;
    try{savedOriginal=checkLevel(structuredClone(copies.original))}catch(error){console.warn("Could not read saved original",error)}
    try{savedCopy=checkLevel(structuredClone(copies.copy))}catch(error){console.warn("Could not read saved Level 2",error)}
  }
}catch(error){console.warn("Could not read saved level copies",error)}
// Offline/editor-only accounts may have a complete current map saved in the
// browser. Keep its model coordinates instead of showing the old fallback.
if(!release.level){
  try{
    const {settings,models,scene}=readLocalLevel(localStorage);
    if(settings&&models&&scene)careerDraft=checkLevel({format:"crownwake-level",version:1,settings:JSON.parse(settings),models:JSON.parse(models),scene:JSON.parse(scene)});
  }catch(error){console.warn("Could not read current local level for Career",error)}
}
const {primary:primarySource,copy:previousCareerCopy}=resolveCareerLevels({
  published:release.level,bundledPrimary:originalLevel,bundledCopy,savedOriginal,savedCopy,draft:careerDraft
});
// Install Crossroads on the duplicate only. Start from the user's saved
// duplicate, or from the current released Level 1 if there is no copy.
// Save the pre-redesign snapshot in the same local record; never write
// the shared draft, the published settings, or the original snapshot.
const primaryLevel=withSharedHud(primarySource,globalHud);
const needsCrossroads=savedDesign!==CROSSROADS_VERSION||!savedCopy;
const designSource=savedCopy??primaryLevel??previousCareerCopy;
let careerCopy=needsCrossroads?(designSource?checkLevel(savedDesign==="crossroads-v1"?refineCrossroads(compactCrossroads(designSource)):savedDesign==="crossroads-v2"?refineCrossroads(designSource):makeCrossroads(designSource)):null):savedCopy;
if(needsCrossroads&&careerCopy&&primaryLevel){
  try{installLevelCopyDesign(localStorage,primaryLevel,careerCopy,CROSSROADS_VERSION)}
  catch(error){console.warn("Could not save Crossroads on this device",error)}
}
// Keep the editable browser copy independent of the public Crossroads release.
const originalTwo=primaryLevel?checkLevel(makeCrossroads(primaryLevel)):bundledCopy;
if(primaryLevel){
  Object.assign(originalTwo.settings,sharedGrateGridSettings(primaryLevel.settings));
  try{saveGrateSwatches(localStorage,primaryLevel.settings)}
  catch(error){console.warn("Could not save grate swatches",error)}
  try{if(careerCopy&&!secondRelease.version)syncGrateGridSettings(localStorage,primaryLevel,careerCopy)}
  catch(error){console.warn("Could not save Level 2 grate/grid settings",error)}
}
const requestedCareer=careerLevelFromURL(location.href);
if(!(requestedCareer===2&&source==="draft")){
  if(secondRelease.level)careerCopy=secondRelease.level;
  else if(!secondRelease.repair&&(secondRelease.version||requestedCareer===2&&source==="published"))careerCopy=originalTwo;
}
if(!(requestedCareer===2&&source==="draft"))careerCopy=withSharedHud(careerCopy,globalHud);
careerCopy=withCentralGemShaft(careerCopy);
closeWalkwayGaps(careerCopy);
careerCopy=balanceCrossroadsWalkways(careerCopy);
const careerTwo=requestedCareer===2&&!!careerCopy,careerOne=requestedCareer===1&&!!primaryLevel;
const careerRun=careerOne||careerTwo;
if(requestedCareer&&!careerRun)history.replaceState(null,"",careerLevelURL(location.href,0));
const bundledLevel=careerTwo?careerCopy:careerOne?primaryLevel:withSharedHud(release.level??originalLevel,globalHud);
let localLevel={},levelScene=null;
if(!careerTwo&&(!careerOne||source==="draft")&&useLocalLevel(release,source)){
  try{localLevel=readLocalLevel(localStorage)}catch{console.warn("Browser storage unavailable")}
}
if(localLevel.scene){
  try{
    const scene=JSON.parse(localLevel.scene);
    if(validScene(scene))levelScene=scene;
  }catch{console.warn("Ignoring unreadable saved scene")}
}
levelScene??=bundledLevel?.scene;
let savedEditorSettings;
try{savedEditorSettings??=loadEditorSettings(JSON.parse(localLevel.settings||"null"))}catch{}
savedEditorSettings??=bundledLevel?.settings??{...defaultEditorSettings};
if(source!=="draft")savedEditorSettings={...savedEditorSettings,...globalHud};

applyEditorSettings(savedEditorSettings);
initHordeMenu(savedEditorSettings,startMultiplayer,()=>primaryLevel?.settings.multiplayerHordeCount??10,release.version,()=>modelTemplates.playerServant,{primary:primaryLevel,copy:careerCopy,launch:launchCareerLevel});
const {beginShaftStep,pointOnCircle,hordeCenter,mainBodyCenter,resetDuel,opposingSoldiers,assignEngagements,assignEnemyEngagements,turnSoldier,placedObstacleBounds,attackSpeedMultiplier,roamDestination,moveSoldier,attackLootBox,hitLootWithArrow,updatePlayerCharges,orderCompany,orderLoot,prepareCompanies,reserveLoot,idleMotion,moveCompanies,collide}=soldierLogic({
  get GROUND_Y(){return GROUND_Y},
  get CH_ATTACK_RADIUS(){return CH_ATTACK_RADIUS},
  get CH_ROAM_RADIUS(){return CH_ROAM_RADIUS},
  get chChargeDistance(){return chChargeDistance},
  get chChargeSpeed(){return chChargeSpeed},
  get chChargeDelay(){return chChargeDelay},
  get totalTime(){return totalTime},
  get followers(){return followers},
  get enemyUnits(){return enemyUnits},
  get placedModels(){return placedModels},
  get obstacleRevision(){return obstacleRevision},
  get companyAnchors(){return companyAnchors},
  get soldierSettings(){return soldierSettings},
  get playerPickupEffects(){return playerPickupEffects},
  get blueprints(){return blueprints},
  dealDamage,rand,showActorHealth,spawnBoxHitDebris,savePlacedModels,destroyLootBox,ensureCompanyAnchor,updateHordeRings
});
const STARTING_POSITION=levelScene?new THREE.Vector3(levelScene.player.x,GROUND_Y,levelScene.player.z):pointOnCircle(new THREE.Vector3(),Math.random()*Math.PI*2,Math.sqrt(Math.random())*7);
let followers=[],enemyUnits=[],enemyHordes=[];
const particles=[];
const arrowProjectiles=[],embeddedArrows=[];
const arrowBaseLength=.891245;
const featherCanvas=document.createElement("canvas");
featherCanvas.width=1;featherCanvas.height=128;
const featherMap=new THREE.CanvasTexture(featherCanvas);
featherMap.colorSpace=THREE.SRGBColorSpace;
featherMap.flipY=false;
let featherPalette;
function updateFeatherPalette(){
  const key=blueprints.featherPrimary+":"+blueprints.featherSecondary;
  if(key===featherPalette)return;
  featherPalette=key;
  const ctx=featherCanvas.getContext("2d"),gradient=ctx.createLinearGradient(0,0,0,128);
  gradient.addColorStop(0,colourHex(blueprints.featherPrimary));
  gradient.addColorStop(1,colourHex(blueprints.featherSecondary));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1,128);featherMap.needsUpdate=true;
}
function currentArrowScale(){return homePreview?blueprints.homeArrowScale:blueprints.arrowScale}
function sizeArrow(mesh){
  if(mesh.userData.weapon==="dagger"){styleDagger(mesh,weaponSettings(blueprints,"dagger"));return}
  updateFeatherPalette();
  const b=blueprints, L=b.arrowShaftLength;
  const head=mesh.getObjectByName("Arrow_Head_Pivot");
  if(head){
    const shaft=mesh.getObjectByName("Arrow_Shaft");
    shaft.scale.set(b.arrowShaftThickness,L,b.arrowShaftThickness);
    // The original white tint preserves the GLB wood texture.
    shaft.material=b.shaftTint===arrowDefaults.shaftTint?woodShaftMaterial:paintedShaftMaterial;
    shaft.material.color.setHex(b.shaftTint);
    head.position.y=head.userData.baseY*L;
    head.scale.set(b.arrowHeadWidth,b.arrowHeadLength,b.arrowHeadThickness).multiplyScalar(b.arrowHeadSize);
    const metal=head.children[0].material;
    metal.color.setHex(b.headTint);
    metal.emissive.copy(metal.color);
    metal.emissiveIntensity=b.arrowHeadEmission;
    metal.metalness=b.arrowHeadMetalness;
    metal.roughness=b.arrowHeadRoughness;
    for(const [name,key,tint] of [["Arrow_Head_Binding","arrowFrontBand",b.frontBandTint],["Arrow_Tail_Binding","arrowRearBand",b.rearBandTint]]){
      const band=mesh.getObjectByName(name),diameter=b.arrowShaftThickness*b[key+"Thickness"];
      band.scale.set(diameter,b[key+"Width"],diameter);
      band.position.y=band.userData.baseY*L;
      band.material.color.setHex(tint);
      band.material.metalness=b[key+"Metalness"];
    }
    const model=mesh.children[0];
    mesh.userData.headBaseY=model.position.y+model.scale.y*head.position.y;
    const headMesh=head.children[0];
    if(!headMesh.geometry.boundingBox)headMesh.geometry.computeBoundingBox();
    mesh.userData.headTipY=model.position.y+model.scale.y*(head.position.y+head.scale.y*(headMesh.position.y+headMesh.scale.y*headMesh.geometry.boundingBox.max.y));
  }
  const rows=mesh.getObjectByName("Arrow_Feathers")?.children??[];
  for(const [i,row] of rows.entries()){
    row.visible=i<blueprints.featherRows;
    row.scale.set(blueprints.featherWidth,blueprints.featherHeight,1);
    row.position.y=rows[0].userData.baseY*L+(row.userData.baseY-rows[0].userData.baseY)*blueprints.featherSpacing;
  }
  const scale=currentArrowScale();
  mesh.scale.set(scale,scale*blueprints.arrowLength,scale);
}
const arrowGeometry=new THREE.CylinderGeometry(.035,.035,arrowBaseLength,6);
const arrowMaterial=new THREE.MeshStandardMaterial({color:0xe4c48b,roughness:.8});
let arrowMode=false,campaignVolleys=blueprints.startingArrows,previewVolleys=blueprints.startingArrows;
let campaignDaggers=blueprints.daggerStartingArrows,previewDaggers=blueprints.daggerStartingArrows;
let countDaggers=arrowCounter(),daggerRefundTotal=0;
let countArrows=arrowCounter(),perfectRefundTotal=0;
const perfectArrowWaves=new WeakMap(),gameplayCounters=createHudCounters();
function volleysLeft(weapon="arrow"){
  if(weapon==="dagger"){if(coop)return coop.game.units[coop.session.me]?.daggers??0;return mode==="editor"?previewDaggers:campaignDaggers}
  if(coop)return coop.game.units[coop.session.me]?.volleys??0;
  return mode==="editor"?previewVolleys:campaignVolleys;
}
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
  if (homePreview || !audioOn || !sounds[name]) return;
  const a = sounds[name].cloneNode(); a.volume = sounds[name].volume; a.play().catch(()=>{});
}
function synthTone(freq=180, duration=.16, type="sine", volume=.035) {
  if (homePreview || !audioOn) return;
  const ctx = synthTone.ctx ??= new (window.AudioContext||window.webkitAudioContext)();
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,ctx.currentTime);
  g.gain.setValueAtTime(volume,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
  o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration);
}

function mat(color, rough = .82) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: .02, flatShading: true });
}
// Fake shallow stone faces in the existing colour map. Keep the stroke RNG
// independent so that adjusting depth never moves the faded grid segments.
function paintGridDepth(ctx,cells,step,b){
  if(!b.gridDepth)return;
  let seed=b.gridSeed;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const heights=Array.from({length:cells*cells},(_,i)=>i%4===0?1:i%4===1?-1:0);
  for(let i=heights.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [heights[i],heights[j]]=[heights[j],heights[i]];
  }
  const width=step*(.035+.0016*b.gridSoftness);
  function edge(colour){
    const g=ctx.createLinearGradient(0,0,0,width);
    g.addColorStop(0,colour);
    g.addColorStop(.28,colour+"a0");
    g.addColorStop(1,colour+"00");
    return g;
  }
  const light=edge("#fffbed"),shade=edge("#19232c");
  ctx.save();
  for(let i=0;i<heights.length;i++){
    const sign=heights[i];
    if(!sign)continue;
    const amount=b.gridDepth/100*(1+(2*random()-1)*b.gridVariation/100);
    const bright=Math.min(.85,amount*b.gridHighlight/20);
    const dark=Math.min(.85,amount*b.gridShadow/20);
    ctx.save();
    ctx.translate((i%cells+.5)*step,(Math.floor(i/cells)+.5)*step);
    ctx.globalAlpha=.26*(sign>0?bright:dark);
    ctx.fillStyle=sign>0?"#fffbed":"#19232c";
    ctx.fillRect(-step/2,-step/2,step,step);
    for(let side=0;side<4;side++){
      const lit=(side===0||side===3)===(sign>0);
      ctx.globalAlpha=lit?bright:dark;
      ctx.fillStyle=lit?light:shade;
      ctx.save();ctx.translate(-step/2,-step/2);
      ctx.fillRect(0,0,step,width);
      ctx.restore();ctx.rotate(Math.PI/2);
    }
    ctx.restore();
  }
  ctx.restore();
}
function groundColour(b){return b.pavingStyle>=2?b.pavingGrey:b.pavingStyle===1?b.pavingColor:b.floorColor}
function gridPalette(){
  const b=blueprints;
  return [b.pavingStyle,b.pavingCut,b.pavingNoise,b.pavingGrey,b.pavingMix,b.pavingWide,b.pavingColor,b.stoneMaster,b.stoneWear,b.stoneMoss,b.floorColor,b.gridColor,b.showGridLines,b.gridDepth,b.gridVariation,b.gridSoftness,b.gridShadow,b.gridHighlight,b.gridSeed].join(":");
}
function paintGrid(canvas){
  const size=blueprints.pavingStyle?1024:512;
  if(canvas.width!==size)canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle=colourHex(groundColour(blueprints));ctx.fillRect(0,0,size,size);
  document.documentElement.style.setProperty("--ground-fill",ctx.fillStyle);
  canvas.dataset.palette=gridPalette();
  if(blueprints.pavingStyle===7)return drawConcrete(ctx);
  if(blueprints.pavingStyle===6)return paintInterlocking(ctx,blueprints);
  if(blueprints.pavingStyle===4)return paintCourtyardOctagons(ctx,blueprints);
  if(blueprints.pavingStyle===3)return paintHex(ctx,blueprints);
  if(blueprints.pavingStyle===2)return paintStaggered(ctx,blueprints);
  if(blueprints.pavingStyle===1)return paintCourtyard(ctx,blueprints);
  if(!blueprints.showGridLines)return;
  // Paint once per palette. Wrapped endpoints keep the strokes continuous
  // across streamed terrain and the original cell centres remain unchanged.
  const cells=ENVIRONMENT.gridCells,step=size/cells;
  paintGridDepth(ctx,cells,step,blueprints);
  const rgb=[16,8,0].map(shift=>(blueprints.gridColor>>shift)&255).join(",");
  let seed=513;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const nodes=Array.from({length:cells*cells},()=>.14+.61*random()**1.4);
  const opacity=(x,y)=>nodes[(y%cells)*cells+x%cells];
  ctx.save();
  ctx.scale(step,step);
  for(let axis=0;axis<2;axis++){
    ctx.save();
    if(axis)ctx.transform(0,1,1,0,0,0);
    for(let y=0;y<cells;y++)for(let x=0;x<cells;x++){
      const a=axis?opacity(y,x):opacity(x,y);
      const b=axis?opacity(y,x+1):opacity(x+1,y);
      const mid=.29+.42*random(),low=random()<.52?0:.09+.19*random();
      const stroke=ctx.createLinearGradient(x,0,x+1,0);
      const stop=(u,v)=>stroke.addColorStop(u,"rgba("+rgb+","+v+")");
      stop(0,a);stop(.09,a*.79);stop(mid-.1,low);stop(mid+.1,low);
      stop(.91,b*.79);stop(1,b);
      ctx.fillStyle=stroke;
      const width=.024+.008*random();
      ctx.fillRect(x,y-width/2,1,width);
      if(y===0)ctx.fillRect(x,cells-width/2,1,width);
    }
    ctx.restore();
  }
  ctx.restore();
}
const concreteNormals=new THREE.CanvasTexture(document.createElement("canvas"));
concreteNormals.wrapS=concreteNormals.wrapT=THREE.RepeatWrapping;
function drawConcrete(ctx){
  const canvas=concreteNormals.image;
  if(canvas.width!==512)canvas.width=canvas.height=512;
  paintConcrete(ctx,blueprints,canvas.getContext("2d"));
  concreteNormals.needsUpdate=true;
}
function makeGridGroundMaterial(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  paintGrid(canvas);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  return new THREE.MeshStandardMaterial({map:texture,color:0xffffff,roughness:ENVIRONMENT.roughness,metalness:ENVIRONMENT.metalness});
}
// Two adjacent worn stones. Store relative shading so the editor's floor
// colour and lighting still come through the chips and bevels.
function stoneSamples(){
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=1024;
  const ctx=canvas.getContext("2d");
  ctx.scale(256,256);
  function face(points,colour){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fillStyle=colour;ctx.fill();
  }
  for(let i=0;i<2;i++){
    ctx.save();
    ctx.translate(i,0);
    const rim=i?
      [[.02,.06],[.14,.015],[.63,.026],[.91,.014],[.98,.09],[.97,.48],[.985,.91],[.91,.98],[.32,.97],[.11,.98],[.018,.84],[.033,.4]]:
      [[.024,.09],[.09,.02],[.37,.038],[.94,.016],[.98,.07],[.96,.48],[.98,.72],[.89,.79],[.76,.77],[.59,.965],[.2,.98],[.04,.94],[.013,.62]];
    face([[0,0],[1,0],[1,1],[0,1]],"#595959");
    face(rim,"#808080");
    if(!i){
      face([[.59,.965],[.76,.77],[.89,.79],[.97,.93],[.8,.9]],"#656565");
      face([[.89,.79],[.98,.72],[.97,.93]],"#525252");
    }
    const inset=rim.map(([x,y])=>[.031+.938*x,.031+.938*y]);
    rim.forEach(([x,y],j)=>{
      const k=(j+1)%rim.length,[u,v]=rim[k];
      face([rim[j],rim[k],inset[k],inset[j]],u-x>v-y?"#717171":"#b4b4b4");
    });
    const wash=ctx.createLinearGradient(0,0,.65,1);
    wash.addColorStop(0,i?"#868686":"#929292");
    wash.addColorStop(1,i?"#797979":"#828282");
    face(inset,wash);
    ctx.restore();
  }
  // Atlas row 1 carries fine scoring and rows 2–3 carry moss coverage.
  // Neutral grey leaves the original floor tint unchanged.
  function split(path,width){
    ctx.lineJoin="round";
    ctx.lineCap="round";
    for(const [offset,ink] of [[width*.68,"#adadad"],[0,"#323232"]]){
      ctx.beginPath();
      for(const [x,y] of path)ctx.lineTo(x+offset,y+offset*.4);
      ctx.strokeStyle=ink;
      ctx.lineWidth=width;
      ctx.stroke();
    }
  }
  let seed=913;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Grow one continuous mat from the stone edge. Broad lobes define the
  // silhouette, with finer variation along the advancing edge and within it.
  function paintGrowth(kind){
    const patch=document.createElement("canvas");
    const n=patch.width=patch.height=128;
    const brush=patch.getContext("2d"),image=brush.createImageData(n,n);
    function noise(scale){
      const stride=scale+1,values=Float32Array.from({length:stride*stride},()=>random()-.5);
      return (x,y)=>{
        const u=x*scale,v=y*scale,i=Math.floor(u),j=Math.floor(v);
        const a=u-i,b=v-j,k=j*stride+i;
        return (1-b)*((1-a)*values[k]+a*values[k+1])+b*((1-a)*values[k+stride]+a*values[k+stride+1]);
      };
    }
    const broad=noise(4),fine=noise(15),grain=noise(43);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=(i+.5)/n,y=(j+.5)/n;
      const front=kind===0?.52-y:kind===1?(1.04-x-y)*.71:
        kind===2?.92-Math.hypot(x,y):.38-Math.min(x,y);
      const a=broad(x,y),b=fine(x,y),c=grain(x,y);
      const edge=Math.min(x,y,1-x,1-y);
      const growth=Math.min(1,edge*34,Math.max(0,.5+12*(front+.36*a+.19*b+.09*c)));
      // Red stores coverage and green stores local colour variation.
      const k=(j*n+i)*4;
      image.data[k]=128+127*growth;
      image.data[k+1]=128+growth*(64+90*a+54*b+30*c);
      image.data[k+2]=128;
      image.data[k+3]=255;
    }
    brush.putImageData(image,0,0);
    ctx.drawImage(patch,0,0,1,1);
  }
  for(let row=1;row<4;row++)for(let i=0;i<2;i++){
    ctx.save();
    ctx.translate(i,row);
    ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
    ctx.fillStyle="#808080";ctx.fillRect(0,0,1,1);
    if(row===1){
      split(i?[[.02,.28],[.27,.33],[.51,.31],[.68,.35],[.87,.34]]:
        [[.21,0],[.24,.18],[.35,.34],[.36,.47],[.51,.68]],.025);
      if(i)split([[0,.37],[.2,.39],[.31,.42]],.014);
    }else{
      paintGrowth((row-2)*2+i);
    }
    ctx.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.flipY=false;
  return texture;
}
// One byte per grid cell. Rebuild only when the cutouts or grid settings change.
const stoneSize=1024;
const stoneMask=new THREE.DataTexture(new Uint8Array(stoneSize**2),stoneSize,stoneSize,THREE.RedFormat);
let stoneKey,lastHoles,lastScale;
function markGrateStones(holes){
  const {gridScale}=blueprints;
  if(holes===lastHoles&&gridScale===lastScale)return;
  lastHoles=holes;lastScale=gridScale;
  const key=[gridScale,...holes.map(h=>h.key)].join("|");
  if(key===stoneKey)return;
  stoneKey=key;
  const cell=TILE_SIZE*gridScale/ENVIRONMENT.gridCells;
  const pixels=stoneMask.image.data;
  pixels.fill(0);
  for(const {rings} of holes){
    const points=rings[0].points;
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      const ax=a.x/cell,az=a.z/cell,bx=b.x/cell,bz=b.z/cell;
      const dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz;
      if(!len2)return;
      // The cutout ring winds counterclockwise in XZ. Only the first
      // row of exterior cell centres gets guaranteed wear.
      for(let z=Math.floor(Math.min(az,bz)-1);z<=Math.max(az,bz)+1;z++){
        for(let x=Math.floor(Math.min(ax,bx)-1);x<=Math.max(ax,bx)+1;x++){
          if(Math.max(Math.abs(x),Math.abs(z))>=stoneSize/2)continue;
          const u=x+.5-ax,v=z+.5-az;
          if(dx*v-dz*u>0)continue;
          const t=Math.max(0,Math.min(1,(u*dx+v*dz)/len2));
          if(Math.hypot(u-dx*t,v-dz*t)>=1)continue;
          pixels[(z+stoneSize/2)*stoneSize+x+stoneSize/2]=255;
        }
      }
    });
  }
  stoneMask.needsUpdate=true;
}
const stoneMap=stoneSamples();
const gridGroundMaterial=makeGridGroundMaterial();
// Anchor the artwork in world space even when the scale is fractional.
// The terrain geometry, movement and targeting cells stay unchanged.
gridGroundMaterial.onBeforeCompile=shader=>{
  shader.uniforms.stoneMask={value:stoneMask};
  shader.uniforms.stoneMap={value:stoneMap};
  const controls=new THREE.Vector4();
  shader.uniforms.stoneControls={get value(){
    return controls.set(blueprints.stoneMaster/100,blueprints.stoneWear/100,blueprints.stoneMoss/100,blueprints.gridSeed);
  }};
  shader.uniforms.stoneCells={get value(){return !blueprints.pavingStyle&&blueprints.showGridLines?ENVIRONMENT.gridCells:0}};
  shader.fragmentShader=`uniform sampler2D stoneMap, stoneMask;
    uniform vec4 stoneControls;
    uniform float stoneCells, gridPeriod;
    // Stable world-cell rolls for eligibility, wear, moss and orientation.
    vec4 stoneRolls(ivec2 tile){
      uint key=uint(tile.x)*73856093u ^ uint(tile.y)*19349663u ^ uint(stoneControls.w);
      uvec4 h=key+uvec4(0u,3581u,5987u,9973u);
      h=(h^(h>>16u))*0x45d9f3bu;
      h=(h^(h>>16u))*0x45d9f3bu;
      return vec4((h^(h>>16u))&65535u)/65536.;
    }
    vec3 sampleStone(vec2 uv,vec2 gx,vec2 gy,float variant){
      float turn=mod(floor(variant*.5),4.);
      if(turn>=2.)uv=1.-uv;
      if(mod(turn,2.)>0.){
        uv=vec2(1.-uv.y,uv.x);
        gx=vec2(-gx.y,gx.x);
        gy=vec2(-gy.y,gy.x);
      }
      vec2 atlas=vec2(.5,.25);
      uv+=vec2(mod(variant,2.),floor(variant/8.));
      return textureGrad(stoneMap,uv*atlas,gx*atlas,gy*atlas).rgb;
    }
  `+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 cell=vMapUv*vec2(1.,-1.)*stoneCells;
    vec2 uv=fract(cell),gx=dFdx(cell),gy=dFdy(cell);
    if(stoneCells>0.){
      vec2 maskUv=(floor(cell)+.5)/float(${stoneSize})+.5;
      float border=texture2D(stoneMask,maskUv).r;
      vec4 roll=stoneRolls(ivec2(floor(cell)));
      bool eligible=roll.x<stoneControls.x;
      // Two solid rows and a seeded fringe belong to the grate, independent of floor sliders.
      bool worn=border>0. ? roll.y<border : (eligible && roll.y<stoneControls.y);
      if(worn){
        float variant=floor(roll.w*8.)+(border==0. && mod(floor(roll.w*1024.),8.)==0.?8.:0.);
        diffuseColor.rgb*=sampleStone(uv,gx,gy,variant).r*(255./128.);
      }
      if(border==0. && eligible && roll.z<stoneControls.z){
        vec3 paint=sampleStone(uv,gx,gy,16.+mod(floor(roll.w*128.),16.));
        float coverage=clamp((paint.r*255.-128.)/127.,0.,1.);
        vec3 moss=mix(vec3(.13,.215,.075),vec3(.265,.375,.135),smoothstep(.53,1.,paint.g));
        diffuseColor.rgb=mix(diffuseColor.rgb,moss,coverage*.84);
      }
    }
  `);
  // Let the scene lights shade concrete bevels, without baking a sun direction.
  const bevelStrength=new THREE.Vector2();
  shader.uniforms.concreteNormals={get value(){return blueprints.pavingStyle===7?concreteNormals:null}};
  shader.uniforms.concreteStrength={get value(){
    return blueprints.pavingStyle===7
      ? bevelStrength.set(blueprints.gridShadow/15,blueprints.gridHighlight/10)
      : bevelStrength.set(0,0);
  }};
  shader.fragmentShader="uniform sampler2D concreteNormals; uniform vec2 concreteStrength;\n"+shader.fragmentShader.replace(
    "#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    if(max(concreteStrength.x,concreteStrength.y)>0.){
      vec2 slope=(texture2D(concreteNormals,vMapUv).rg*255.-128.)/128.;
      vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
      #if NUM_DIR_LIGHTS > 0
        float strength=mix(concreteStrength.x,concreteStrength.y,
          smoothstep(-.035,.035,dot(tilt,directionalLights[0].direction)));
        normal=normalize(normal+tilt*strength);
      #endif
    }
  `);
  // Retain light, fog and shadow values but limit colour casts on reference grey.
  shader.uniforms.referenceGrey={get value(){return blueprints.pavingStyle>=2&&blueprints.pavingStyle!==7&&blueprints.pavingGrey===gridDefaults.pavingGrey}};
  shader.fragmentShader="uniform bool referenceGrey;\n"+shader.fragmentShader.replace("#include <fog_fragment>",`#include <fog_fragment>
    if(referenceGrey){
      float value=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(value)+vec3(.011,.001,-.035),.92);
    }
  `);
  shader.uniforms.gridPeriod={get value(){return TILE_SIZE*blueprints.gridScale*(blueprints.pavingStyle===7?concreteSpan*2.45/ENVIRONMENT.gridCells:blueprints.pavingStyle===6?interlockingSpan*.73/ENVIRONMENT.gridCells:blueprints.pavingStyle===4?octagonSpan/ENVIRONMENT.gridCells:blueprints.pavingStyle===3?hexRows/ENVIRONMENT.gridCells:blueprints.pavingStyle===2?staggeredCells*.8/ENVIRONMENT.gridCells:blueprints.pavingStyle===1?1.5:1)}};
  shader.vertexShader="uniform float gridPeriod;\n"+shader.vertexShader.replace(
    "#include <uv_vertex>",
    "#include <uv_vertex>\n vMapUv=(modelMatrix*vec4(position,1.0)).xz*vec2(1.0,-1.0)/gridPeriod;"
  );
};
floorSurface=gridGroundMaterial;
applyLighting();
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
// A remote player is hostile for targeting, but uses the CH visual profile.
function usesPlayerVisuals(actor){
  return actor.userData.faction==="player"||!!actor.userData.matchSkin;
}
function showActorHealth(unit,previousHealth){
  const data=unit.userData.healthWidget?.userData;if(!data)return;
  if(data.heal)data.heal.fill=null;
  data.current=Math.max(0,unit.userData.hp);data.lagHealth=Math.max(data.lagHealth,previousHealth);
  data.hold=unit.userData.interactable?.12:.24;data.visibleTimer=data.alwaysVisible?Infinity:1.6;
  if(unit.userData.faction==="player"||unit.userData.horde)data.main.material.color.setHex(blueprints[usesPlayerVisuals(unit)?"chHealthColor":"enHealthColor"]);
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
    if(unit.userData.faction==="player"||unit.userData.horde){if(!healing)data.main.material.color.setHex(blueprints[usesPlayerVisuals(unit)?"chHealthColor":"enHealthColor"]);data.shieldMain.material.color.setHex(blueprints[usesPlayerVisuals(unit)?"chShieldColor":"enShieldColor"]);
      if(shield>0&&!reducedMotion)data.shieldMain.material.color.lerp(shieldFlashWhite,bodyEffectPulse(totalTime,unit.userData.shieldPickupAt,3)*.35)}
    const visual=unit.children.find(child=>child.userData.characterVisual);
    if(visual){
      const base=visual.userData.basePosition;
      widget.position.set(visual.position.x-(base?.x??0),(data.alwaysVisible?1.52:1.42)+visual.position.y-(base?.y??0)+(blueprints[usesPlayerVisuals(unit)?"chHealthBarOffset":"enHealthBarOffset"]??0),visual.position.z-(base?.z??0));
    }
    widget.quaternion.copy(unit.quaternion).invert().multiply(camera.quaternion);
  }
}


const importedModelUrls=[],importedModels=new Map(),placedModels=[];
let hoveredLoot=null,hoveredEnemy=null;
let lootModelsReady=false,missingPlacements=0;
const spawnStates=[
  {key:REFILL_KEY,setting:"refillCount",delay:"refill"},
  {key:SQUARE_KEY,setting:"squareCount"},
  {key:TALL_KEY,setting:"tallCount"},
  {key:CRATE_KEY,setting:"crateCount"},
  {key:HEALTH_KEY,setting:"healthCount",delay:"health"},
  {key:SHIELD_KEY,setting:"shieldCount",delay:"health"},
  {key:INVINCIBLE_KEY,setting:"invincibleCount",delay:"health"},
  {key:ENERGY_KEY,setting:"energyCount",delay:"energy"},
  {key:DYNAMITE_KEY,setting:"dynamiteCount",delay:"dynamite"},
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
    group=document.createElement("details");group.className="editor-subgroup";group.name=$("imported-model-groups").querySelector("details").name;group.dataset.modelName=modelName;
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
const blueprintLists=new Map([[DROP_GRATE_KEY,"grate-model-list"],[FIXED_GRATE_KEY,"grate-model-list"],[HINGED_KEY,"grate-model-list"],[GRATE_KEY,"grate-model-list"],[STRAIGHT_GRATE_KEY,"grate-model-list"],[REFILL_KEY,"refill-model-list"],[BOMB_KEY,"bomb-model-list"],[DYNAMITE_KEY,"dynamite-model-list"],[HEALTH_KEY,"health-model-list"],[SHIELD_KEY,"shield-model-list"],[INVINCIBLE_KEY,"invincible-model-list"],[ENERGY_KEY,"energy-model-list"],[SQUARE_KEY,"square-model-list"],[TALL_KEY,"tall-model-list"],[COIN_CRATE_KEY,"coin-crate-model-list"],[CRATE_KEY,"crate-model-list"],[COIN_KEY,"coin-model-list"]]);
for(const item of document.querySelectorAll("[data-model-key]")){
  const key=item.dataset.modelKey,url=(key===STRAIGHT_GRATE_KEY||key===DROP_GRATE_KEY||key===FIXED_GRATE_KEY)?"":item.querySelector("a[download]").getAttribute("href");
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
$("open-grate-bp").onclick=()=>{
  const bp=$("square-grate-bp");
  bp.closest(".editor-group").open=true;
  bp.open=true;
  bp.querySelector("summary").focus();
  bp.scrollIntoView({block:"start"});
};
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

const MODEL_SPECS = {
  playerServant: ["./Models/CH_Servant.glb", 1.22],
  enemyServant: ["./Models/Enemy_Servant.glb", 1.22]
};
const modelTemplates = {};
const gltfLoader = new GLTFLoader();
let gemGeometryPromise=null,gemEditorView=null,gemEditorLoading=false,gemEditorBorn=0,gemEditorRanges=null,gemEditorRetryAt=0,gemEditorBeam=null,gemPreviewActive=false,gemPreviewCharge=0;
const gemShaftBeams=new Set();
let soloGems=null,soloGemView=null,soloGemSource=null,soloGemLoading=false,soloGemRetryAt=0;
function clearSoloGems(){
  soloGems=null;soloGemSource=null;
  if(soloGemView){soloGemView.dispose();soloGemView=null}
  if(!coop){$("gem-rush-hud").hidden=true;$("gem-stat").hidden=true;}
}
function updateSoloGems(now,dt){
  if(coop||editingHome||mode==="title"||mode==="end"){if(soloGems||soloGemView)clearSoloGems();return}
  const source=placedModels.find(m=>m.userData.gemShaftHalf>0);
  if(!source){if(soloGems||soloGemView)clearSoloGems();return}
  if(source!==soloGemSource){clearSoloGems();soloGemSource=source;soloGems=createSoloGemControl(blueprints,rand)}
  if(!soloGemView&&!soloGemLoading&&now>=soloGemRetryAt){
    soloGemLoading=true;const owner=soloGems;
    loadGemGeometry().then(geometry=>{
      if(soloGems===owner)soloGemView=createGemPickupView(battle,geometry.clone(),64);
    }).catch(error=>{console.warn("Solo gem view unavailable",error);soloGemRetryAt=performance.now()+3000}).finally(()=>soloGemLoading=false);
  }
  if(!soloGemView)return;
  const editorPreview=mode==="editor"&&$("gem-pickup-bp").open&&$("gem-pickup-bp").offsetParent!==null;
  const active=mode==="playing"||mode==="editor"&&editorSimulation&&!editorDrag&&!editorPreview;
  if(active){
    const origin={x:Math.round(source.position.x*10),z:Math.round(source.position.z*10)};
    // Build obstacle data only when a throw is due, not for every frame.
    let blocked=null,bounds=null;
    const allowed=p=>{
      if(!blocked){blocked=liveGrates().map(g=>g.gemShaftHalf?{...g,hx:g.gemShaftHalf,hz:g.gemShaftHalf}:g);bounds=campaignBounds(.5)}
      const point={x:p.x/10,z:p.z/10};
      return insideMap(point,bounds)&&!onGrate(blocked,point,.45)&&!placedModels.some(m=>m.userData.alive&&m.userData.interactable&&Math.hypot(m.position.x-point.x,m.position.z-point.z)<2);
    };
    const soldiers=followers.filter(m=>m.userData.alive&&m.visible).map(m=>({x:m.position.x*10,z:m.position.z*10}));
    for(const m of enemyUnits)if(m.visible&&m.userData.alive&&m.userData.horde){
      soldiers.push({x:m.position.x*10,z:m.position.z*10,horde:m.userData.horde});
    }
    soloGems.update(dt,blueprints,origin,allowed,soldiers);
  }
  soloGemView.update(editorPreview?[]:soloGems.drops,soloGems.tick,blueprints,camera,GROUND_Y);
  $("gem-rush-hud").hidden=true;
  $("gem-stat").hidden=mode==="editor"||blueprints.gemMaxLoose===0;
  gameplayCounters.set($("gem-rush-count"),soloGems.collected,now/1000,{animate:active,decimals:0});
}
function loadGemGeometry(){
  return gemGeometryPromise??=gltfLoader.loadAsync(GEM_MODEL_URL).then(gltf=>gemGeometry(gltf.scene)).catch(error=>{gemGeometryPromise=null;throw error});
}
let previewThrow=null;
function updateGemEditorPreview(now){
  const detail=$("gem-pickup-bp");
  const visible=mode==="editor"&&!editingHome&&detail.open&&detail.offsetParent!==null;
  if(!visible){
    gemPreviewActive=false;gemPreviewCharge=0;
    if(gemEditorView){gemEditorView.dispose();gemEditorView=null}
    if(gemEditorBeam){gemEditorBeam.dispose();gemEditorBeam=null}
    if(gemEditorRanges){for(const m of gemEditorRanges){battle.remove(m);m.geometry.dispose();m.material.dispose()}gemEditorRanges=null}
    return;
  }
  if(!gemEditorView&&!gemEditorLoading&&now>=gemEditorRetryAt){
    gemEditorLoading=true;
    loadGemGeometry().then(geometry=>{
      if(mode==="editor"&&detail.open){gemEditorView=createGemPickupView(battle,geometry.clone(),1);gemEditorBorn=performance.now()/100-20}
    }).catch(error=>{console.warn("Gem preview unavailable",error);gemEditorRetryAt=performance.now()+5000}).finally(()=>gemEditorLoading=false);
  }
  if(!gemEditorView)return;
  const shaft=placedModels.find(model=>model.userData.gemShaftHalf>0);
  const flight=$("gem-landing-preview").open||$("gem-spawn-preview").open||$("gem-shaft-preview").open||$("gem-beam-preview").open||$("gem-charge-preview").open;
  const focus=flight&&shaft?shaft.position:editorCamera?.focus??playerCenter();
  const x=focus.x*10,z=focus.z*10,clock=now/100;
  if(flight!==gemPreviewActive){gemPreviewActive=flight;gemEditorBorn=clock}
  const chargeTicks=gemChargeTicks(blueprints),first=gemFirstSpawnTicks(blueprints);
  const interval=Math.max(gemSpawnCycleTicks(blueprints),first+(blueprints.gemFlightTime+gemStumbleDuration(blueprints)+1.6)*10);
  const age=Math.max(0,clock-gemEditorBorn)%interval;
  const previewState={nextSpawn:age<first?first:interval+first,lastSpawn:age>=first?first:null};
  gemPreviewCharge=flight?gemBeamProgress(previewState,age,blueprints):0;
  if(flight&&!shaft){
    gemEditorBeam??=createGemBeam(battle);
    gemEditorBeam.mesh.position.set(focus.x,GROUND_Y+.02,focus.z);
    gemEditorBeam.update(blueprints,1,now/1000,gemPreviewCharge);
  }else if(gemEditorBeam){gemEditorBeam.dispose();gemEditorBeam=null}
  let sample={id:0,born:gemEditorBorn,x,z,fromX:x,fromZ:z};
  if(flight){
    const cycle=Math.floor(Math.max(0,clock-gemEditorBorn)/interval);
    const radius=blueprints.gemSpawnRadius,half=shaft?.userData.gemShaftHalf??.5;
    if(!previewThrow||previewThrow.start!==gemEditorBorn||previewThrow.cycle!==cycle||
       previewThrow.radius!==radius||previewThrow.half!==half){
      const offset=gemLanding({x:0,z:0},radius,Math.random,p=>Math.max(Math.abs(p.x),Math.abs(p.z))>(half+.45)*10);
      previewThrow={start:gemEditorBorn,cycle,radius,half,offset};
    }
    const offset=previewThrow.offset;
    sample=offset?{...sample,id:cycle+1,born:clock-age+first,x:x+offset.x,z:z+offset.z,fromShaft:true}:null;
    if(!gemEditorRanges)gemEditorRanges=Array.from({length:2},()=>{
      const m=new THREE.Mesh(new THREE.RingGeometry(.984,1,72),new THREE.MeshBasicMaterial({color:blueprints.gemColor,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}));
      m.rotation.x=-Math.PI/2;battle.add(m);return m;
    });
    const [spawn,pickup]=gemEditorRanges;
    spawn.position.set(x/10,GROUND_Y+.035,z/10);spawn.scale.setScalar(blueprints.gemSpawnRadius);
    if(sample)pickup.position.set(sample.x/10,GROUND_Y+.035,sample.z/10);pickup.scale.setScalar(blueprints.gemPickupRadius);
    for(const m of gemEditorRanges){m.visible=m===spawn||!!sample;m.material.color.setHex(blueprints.gemColor)}
  }else if(gemEditorRanges)for(const m of gemEditorRanges)m.visible=false;
  gemEditorView.update(!sample||flight&&age<first?[]:[sample],clock,blueprints,camera,GROUND_Y);
}

let woodShaftMaterial, paintedShaftMaterial;
let arrowTemplate=new THREE.Mesh(arrowGeometry,arrowMaterial);
const arrowReady=loadCharacterModel(["./Models/Horde_Arrow_V13.glb",arrowBaseLength]).then(model=>{
  woodShaftMaterial=model.getObjectByName("Arrow_Shaft").material;
  paintedShaftMaterial=woodShaftMaterial.clone();
  paintedShaftMaterial.map=null;
  model.position.y-=arrowBaseLength/2;
  for(const name of ["Arrow_Head_Pivot","Arrow_Head_Binding","Arrow_Tail_Binding"]){
    const part=model.getObjectByName(name);
    part.userData.baseY=part.position.y;
  }
  for(const row of model.getObjectByName("Arrow_Feathers").children){
    row.userData.baseY=row.position.y;
    const material=row.children[0].material;
    material.color.setHex(0xffffff);material.map=featherMap;material.needsUpdate=true;
  }
  arrowTemplate=new THREE.Group().add(model);
}).catch(error=>console.warn("Arrow model fallback",error));
let daggerTemplate=makeDagger();
const daggerReady=startupAsset(async signal=>{
  const url="./Models/Horde_Dagger_V1.glb";
  const response=await fetch(url,{signal});if(!response.ok)throw new Error("Could not load dagger");
  const {scene:model}=await gltfLoader.parseAsync(await response.arrayBuffer(),new URL(".",new URL(url,document.baseURI)).href);
  const root=model.getObjectByName("Dagger");
  if(!root?.getObjectByName("Dagger_Blade")||!root.getObjectByName("Dagger_Grip"))throw new Error("Invalid dagger model");
  root.removeFromParent();root.userData.weapon="dagger";root.userData.fromBlender=true;daggerTemplate=root;
}).catch(error=>console.warn("Dagger model fallback",error));
function createArrow(weapon="arrow"){
  const mesh=weapon==="dagger"?daggerTemplate.clone():arrowTemplate.clone();
  sizeArrow(mesh);
  mesh.traverse(child=>{child.raycast=()=>{};child.castShadow=false});
  battle.add(mesh);
  return mesh;
}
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
await Promise.all([arrowReady,daggerReady,...Object.entries(MODEL_SPECS).map(async ([key, spec]) => {
  try { modelTemplates[key] = await loadCharacterModel(spec); }
  catch(error){
    console.warn("Model fallback active for "+key,error);
    const body=new THREE.Mesh(new THREE.BoxGeometry(.42,1.22,.38),mats.warrior);
    body.position.y=.61;
    body.castShadow=true;
    modelTemplates[key]=new THREE.Group().add(body);
  }
})]);
// Retain the source atlas and rebuild a single shared texture only on palette changes.
function loadWrap(url,id){
  const canvas=document.createElement("canvas");
  canvas.width=604;canvas.height=600;
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const prefix="wrap"+id;
  const primaryKey=prefix+"Primary",secondaryKey=prefix+"Secondary",brandKey=prefix+"Brand";
  let lastPatternFade;
  let source,top,bottom,brand,outline,shapeDistance;
  texture.refreshPalette=()=>{
    if(!source)return;
    const preview=colourSlotPreview?.horde===1?colourSlotPreview:null;
    const a=preview?.primary??blueprints[primaryKey],b=preview?.secondary??blueprints[secondaryKey],c=blueprints[brandKey],ink=blueprints.skinPatternOutline,fade=blueprints.skinPatternFade??0;
    if(a===top&&b===bottom&&c===brand&&ink===outline&&fade===lastPatternFade)return;
    top=a;bottom=b;brand=c;outline=ink;lastPatternFade=fade;
    const original=a===floorDefaults[prefix+"Primary"]&&b===floorDefaults[prefix+"Secondary"];
    const result=ctx.createImageData(canvas.width,600);
    paintWrap(source.data,result.data,a,b,c,original,c===floorDefaults[prefix+"Brand"],id===3,id===5,id===6,id===7);
    if(ink>0){shapeDistance??=skinOutlineDistance(source.data,canvas.width,canvas.height,id);applySkinOutline(result.data,shapeDistance,ink,fade)}
    ctx.putImageData(result,0,0);
    texture.needsUpdate=true;
  };
  const image=new Image();
  image.onload=()=>{
    ctx.drawImage(image,0,0);
    // Legacy wraps repeat their front on the rear. Four-column skins supply a separate rear.
    if(image.naturalWidth===453)ctx.drawImage(image,0,0,151,600,453,0,151,600);
    source=ctx.getImageData(0,0,canvas.width,600);
    texture.refreshPalette();
    if(blueprints.chWrap===id)refreshWrap();
  };
  image.src=url;
  return texture;
}
function paintWrap(src,out,top,bottom,brand,original,originalBrand,panel=false,serial=false,flux=false,rotor=false){
  const width=src.length/(600*4);
  if(original&&originalBrand){out.set(src);return}
  for(let y=0;y<600;y++){
    const t=Math.max(0,Math.min(1,(y-3)/593));
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4;
      // The source artwork is white on saturated blue or pink. Read its
      // coverage before tinting so even a white body can have dark markings.
      if(serial&&x<105&&y>=253&&y<266&&src[i+1]<80){out.set(src.subarray(i,i+4),i);continue}
      const mask=skinMarkCoverage(src[i],src[i+1],src[i+2],rotor?7:flux?6:0);
      for(let k=0;k<3;k++){
        const shift=16-8*k;
        const a=(top>>shift)&255,b=(bottom>>shift)&255;
        const blend=panel ? (src[i]>src[i+1]+60 ? .72+.28*t : .13*t) : t;
        const base=original?src[i+k]:a+(b-a)*(x>=302&&x<453?0:blend);
        out[i+k]=base+(((brand>>shift)&255)-base)*mask;
      }
      out[i+3]=src[i+3];
    }
  }
}
const skin58=loadWrap("./Models/Horde58-White.png",0);
const cobaltWrap=loadWrap("./Models/Horde-Cobalt.svg?v=5",1);
const switchbackWrap=loadWrap("./Models/Horde-Switchback.svg",2);
const redlineWrap=loadWrap("./Models/Horde-Redline.svg?v=2",3);
const stencilWrap=loadWrap("./Models/Horde-Stencil3.svg",4);
const aquaWrap=loadWrap("./Models/Horde-Aqua.svg",5);
const fluxWrap=loadWrap("./Models/Horde-Flux.svg",6);
const rotorWrap=loadWrap("./Models/Horde-Rotor.svg",7);
const foldWrap=loadWrap("./Models/Horde-Fold.svg",9);
const riptideWrap=loadWrap("./Models/Horde-Riptide.svg",8);
const wrappedBodies=new WeakMap();
function wrapMainHorde(actor,texture){
  const body=actor.children.find(child=>child.userData.characterVisual);
  body.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(!mesh.userData.skin58){
    const source=mesh.geometry;
    if(!wrappedBodies.has(source)){
      const geometry=source.clone();
      geometry.computeBoundingBox();
      const {position,normal,uv}=geometry.attributes;
      const p=new THREE.Vector3();
      for(let i=0;i<position.count;i++){
        geometry.boundingBox.getParameter(p.fromBufferAttribute(position,i),p);
        const cap=Math.abs(normal.getY(i))>.5;
        const side=Math.abs(normal.getX(i))>.5;
        const u=cap?p.x:side?(normal.getX(i)>0?1-p.z:p.z):(normal.getZ(i)>0?p.x:1-p.x);
        const col=cap?2:side?1:normal.getZ(i)>0?0:3;
        uv.setXY(i,(col*151+3+145*u)/604,cap?1-(3+145*p.z)/600:.005+.99*p.y);
      }
      wrappedBodies.set(source,geometry);
    }
    mesh.geometry=wrappedBodies.get(source);
    mesh.userData.skin58=true;
    }
    for(const mat of [mesh.material].flat()){
      mat.map=texture;
      mat.needsUpdate=true;
    }
  });
}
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
  prepareBodyGradient(visual,bodyGradientUniforms[usesPlayerVisuals(character)?"ch":"en"]);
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
  return key===COIN_CRATE_KEY?coinCrateHealth(lootBoxHealth,blueprints):key===TALL_KEY?blueprints.tallHealth:lootBoxHealth;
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
function gratePanel(model){
  const {visual,grateExtension:[dx,dz]=[0,0]}=model.userData;
  return {shaft:model.userData.adjustment?.gemShaft,drop:model.userData.placedModelKey===DROP_GRATE_KEY,moving:model.userData.openingCount>0,latticeSpacing:model.userData.preferredLatticePitch,latticeBar:model.userData.preferredLatticeBar,x:model.position.x,z:model.position.z,rotation:visual.rotation.y,
    hx:(GRATE_HALF+dx)*visual.scale.x,hz:(GRATE_HALF+dz)*visual.scale.z};
}
function panels(){return placedModels.filter(m=>m.userData.grateCornerMesh)}
function rejoinGrates(models,before){
  const positions=reflowGrateContacts(before,models.map(gratePanel));
  positions.forEach((p,i)=>{
    const model=models[i];
    if(!p||Math.hypot(model.position.x-p.x,model.position.z-p.z)<1e-8)return;
    Object.assign(model.position,p);
    model.userData.hinge?.align();
  });
  invalidateGrates();
  syncGrateJoints();
}
function snapNewGrate(model){
  if(!model.userData.grateCornerMesh)return;
  Object.assign(model.position,snapPlacement(gratePanel(model),panels().filter(m=>m!==model).map(gratePanel)));
  model.userData.hinge?.align();
  invalidateGrates();
}
let jointsDirty=true;
function invalidateGrates(){jointsDirty=true;grateCuts.invalidate()}
function syncGrateJoints(){
  if(!jointsDirty)return;
  jointsDirty=false;
  const models=panels(),rects=models.map(gratePanel);
  grateJoints(rects).forEach(({turns,sides,contacts,origin,spacing,bar,limits},i)=>{
    const data=models[i].userData,{hx,hz}=rects[i];
    data.joinedSides=sides;
    data.joinedContacts=sides.some(Boolean)?contacts:null;
    const seamless=blueprints.grateSeamless!==false,isolated=!sides.some(Boolean);
    data.seamlessGrate=seamless;
    const next=seamless?{contacts,origin,spacing,bar,limits,seamless,isolated}:isolated?null:{contacts,origin};
    const rendered=data.updateGrate?.setJoint?.(next);
    if(rendered){
      Object.assign(data,rendered);
      // setJoint can replace a partially exposed or empty frame. Align its
      // new top without translating the authored X/Z centre.
      const box=new THREE.Box3().setFromObject(data.hinge?.frame??data.visual,true);
      if(!box.isEmpty())data.visual.position.y+=models[i].getWorldPosition(new THREE.Vector3()).y-box.max.y;
      data.visual.updateWorldMatrix(true,true);
    }
    data.hinge?.align();
    const shaft=data.gemShaftOuter??0;
    const signature=[hx,hz,...turns,shaft].join(":");
    if(data.grateCornerSignature===signature)return;
    data.grateCornerSignature=signature;
    const marks=data.grateCornerMesh;
    marks.geometry.dispose();
    marks.geometry=grateHighlightGeometry(hx,hz,turns,shaft,blueprints);
  });
}
function applyBlueprintSettings(model){
  const data=model.userData;
  if(data.decalMesh&&data.adjustment?.decal)paintDecal(data.decalMesh,data.adjustment.decal);
  const changed=applyModelTransform(model,blueprints);
  if(data.crateBatches){repackCarton(data,blueprints);syncCrateCoins(data)}
  if(isGrate(data.placedModelKey)){
    if(changed)invalidateGrates();
    if(!data.grateCornerMesh){
      const marks=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide}));
      marks.name="GrateCornerMarks";marks.position.y=.012;marks.raycast=()=>{};marks.renderOrder=4;
      model.add(marks);data.grateCornerMesh=marks;
    }
    data.grateCornerMesh.rotation.y=data.visual.rotation.y;
    data.grateCornerMesh.visible=blueprints.grateCornerMarks!==false;
    const cornerColour=blueprints.grateCornerColor??GRATE_CORNER_COLOUR;
    const shaftColour=blueprints.gemShaftCornerColor??cornerColour;
    if(data.grateCornerColor!==cornerColour||data.gemShaftCornerColor!==shaftColour){
      tintGrateHighlights(data.grateCornerMesh.geometry,blueprints);
      data.grateCornerColor=cornerColour;
      data.gemShaftCornerColor=shaftColour;
    }
    if(data.gemShaftHalf>0){
      const yaw=data.visual.rotation.y;
      if(changed||!data.gemShaftObstacle){
        data.gemShaftObstacle=gemShaftNavigation(model.position,data.gemShaftHalf,Math.cos(yaw),Math.sin(yaw));
        obstacleRevision++;
      }
      data.gemShaftBeam??=createGemBeam(model);
      data.gemShaftBeam.mesh.rotation.y=data.visual.rotation.y;
      data.gemShaftBeam.update(blueprints,data.gemShaftHalf,performance.now()/1000);
      gemShaftBeams.add(model);
    }else if(data.gemShaftBeam){
      data.gemShaftBeam.dispose();delete data.gemShaftBeam;gemShaftBeams.delete(model);
      delete data.gemShaftObstacle;obstacleRevision++;
    }
  }
  if(changed&&data.hinge){data.hinge.align();obstacleRevision++}
  if(data.tintGrate){
    if(data.grateColor!==blueprints.grateColor||data.grateEdgeColor!==blueprints.grateEdgeColor||data.grateGapColor!==blueprints.grateGapColor||data.gemGridRingColor!==blueprints.gemGridRingColor||data.gemShaftEdgeColor!==blueprints.gemShaftEdgeColor||data.gemShaftInteriorColor!==blueprints.gemShaftInteriorColor){
      data.tintGrate(blueprints);
      data.grateColor=blueprints.grateColor;
      data.grateEdgeColor=blueprints.grateEdgeColor;
      data.grateGapColor=blueprints.grateGapColor;data.gemShaftEdgeColor=blueprints.gemShaftEdgeColor;data.gemGridRingColor=blueprints.gemGridRingColor;data.gemShaftInteriorColor=blueprints.gemShaftInteriorColor;
    }
  }else if(isGrate(data.placedModelKey)&&data.grateColor!==blueprints.grateColor){
    for(const material of data.grateMaterials)material.color.setHex(blueprints.grateColor);
    data.grateColor=blueprints.grateColor;
  }
  if(data.bombRing){
    syncBombDebugRings(data);
    if(data.bombSkin!==blueprints.bombDynamite)syncBombSkin(model);
  }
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
  const player=usesPlayerVisuals(actor),prefix=player?"ch":"en";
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
    const player=usesPlayerVisuals(actor);
    const swayTarget=moving&&!reducedMotion?(player?soldierSettings.chSway:soldierSettings.enSway):0;
    actor.userData.travelSway=(actor.userData.travelSway??0)+(swayTarget-(actor.userData.travelSway??0))*(1-Math.exp(-4*dt));
    const phase=totalTime*(1.4+(actor.id%5)*.13)+actor.id*2.17;
    visual.position.x+=(Math.sin(phase)+.35*Math.sin(phase*.57+actor.id))*.375*actor.userData.travelSway;
    const size=usesPlayerVisuals(actor)?soldierSettings.chSize:soldierSettings.enSize;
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
const grateCuts=floorCutouts(floorGeometry,floorTiles);
const mapOutline=editorBoundary();battle.add(mapOutline.mesh);
function syncEditorBoundary(){
  mapOutline.update(campaignBounds(),camera,viewHeight,GROUND_Y,mode==="editor"&&!editingHome&&editorCamera?.showBoundary===true);
}
function updateFloorTiles(){
  syncEditorBoundary();
  const floorCenter=mode==="editor"&&editorCamera?editorCamera.focus:playerCenter();
  const bounds=mapBounds(floorCenter,mapSize,0,mapDepth);
  const wideEditor=mode==="editor"&&editorCamera&&camera.position.distanceTo(editorCamera.focus)>110;
  let needed;
  if(wideEditor){
    // At overview scale preserve all playable ground and a buffer, without
    // constructing an unbounded sea of tiles outside the map.
    const corners=battlefieldCorners(campaignBounds());
    needed=bufferedFloorKeys({minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))});
  }else{
    needed=bufferedFloorKeys(bounds);
    addVisibleFloor(needed,renderCamera(camera,extraCamera,viewWidth,viewHeight,leftExtension,surfaceWidth));
  }
  // The buffer already covers the neighbors of every point inside the window.
  const retainGround=unit=>{
    if(!unit.userData.alive||insideMap(unit.position,bounds))return;
    for(const key of floorTileKeys(unit.position,TILE_SIZE,1))needed.add(key);
  };
  for(const soldier of followers)retainGround(soldier);
  for(const soldier of enemyUnits)retainGround(soldier);
  for(const model of placedModels)if(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.dynamitePickup||model.userData.refillPickup||model.userData.energyPickup||model.userData.placedModelKey===BOMB_KEY)retainGround(model);
  for(const [key,tile] of floorTiles)if(!needed.has(key)){battle.remove(tile);floorTiles.delete(key);grateCuts.release(tile);floorPool.push(tile)}
  for(const key of needed){
    if(floorTiles.has(key))continue;
    const [x,z]=key.split(",").map(Number),tile=floorPool.pop()??new THREE.Mesh(floorGeometry,mats.groundA);
    tile.material=gridGroundMaterial;tile.position.set((x+.5)*TILE_SIZE,.01,(z+.5)*TILE_SIZE);tile.receiveShadow=true;
    floorTiles.set(key,tile);battle.add(tile);grateCuts.invalidate();
  }
}

const commandGrid=new THREE.Group(),commandCellGeometry=new THREE.PlaneGeometry(COMMAND_CELL-.06,COMMAND_CELL-.06);
commandCellGeometry.rotateX(-Math.PI/2);commandGrid.visible=false;battle.add(commandGrid);
const destinationMarkers=new Map(),floorCellSize=TILE_SIZE/ENVIRONMENT.gridCells;
const destinationGeometry=new THREE.PlaneGeometry(1,1);
destinationGeometry.rotateX(-Math.PI/2);
const destinationCanvas=document.createElement("canvas");
destinationCanvas.width=destinationCanvas.height=256;
const destinationContext=destinationCanvas.getContext("2d");
destinationContext.lineCap="butt";destinationContext.lineJoin="miter";
destinationContext.strokeStyle="#fff";destinationContext.lineWidth=24;
destinationContext.beginPath();
destinationContext.moveTo(12,66);destinationContext.lineTo(12,12);destinationContext.lineTo(66,12);
destinationContext.moveTo(190,12);destinationContext.lineTo(244,12);destinationContext.lineTo(244,66);
destinationContext.moveTo(244,190);destinationContext.lineTo(244,244);destinationContext.lineTo(190,244);
destinationContext.moveTo(66,244);destinationContext.lineTo(12,244);destinationContext.lineTo(12,190);
destinationContext.stroke();
const destinationTexture=new THREE.CanvasTexture(destinationCanvas);
destinationTexture.colorSpace=THREE.SRGBColorSpace;
// Broad, uneven arms drawn in tile space so the cross foreshortens with the floor.
const crossCanvas=document.createElement("canvas");
crossCanvas.width=crossCanvas.height=256;
const crossContext=crossCanvas.getContext("2d");
crossContext.translate(48,48);
crossContext.scale(.625,.625);
crossContext.fillStyle="#fff";
crossContext.fill(new Path2D("M20 73 L76 18 L131 77 L183 23 L237 77 L182 129 L232 183 L179 237 L125 181 L70 233 L19 178 L74 126 Z"));
const crossTexture=new THREE.CanvasTexture(crossCanvas);
function clearDestinationMarker(id){
  const marker=destinationMarkers.get(id);
  if(marker){battle.remove(marker);marker.material.dispose();destinationMarkers.delete(id)}
}
function showDestinationMarker(id,point,cross=false,seconds=0){
  clearDestinationMarker(id);
  const material=new THREE.MeshBasicMaterial({map:cross?crossTexture:destinationTexture,color:blueprints.destinationMarkerColor,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
  const marker=new THREE.Mesh(destinationGeometry,material);
  snapTile(marker.position,point);marker.scale.setScalar(floorCellSize*(cross?Math.min(1,blueprints.destinationMarkerSize/1.4):blueprints.destinationMarkerSize/1.4));
  if(seconds)marker.userData.expiresAt=performance.now()+seconds*1000;
  marker.renderOrder=40;marker.raycast=()=>{};marker.userData.destination=point.clone();
  destinationMarkers.set(id,marker);battle.add(marker);
}
// Reuse a single translucent preview, separate from the committed shot.
const tileHover=new THREE.Mesh(destinationGeometry,new THREE.MeshBasicMaterial({
  map:crossTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide
}));
tileHover.visible=false;
tileHover.renderOrder=41;
tileHover.raycast=()=>{};
battle.add(tileHover);
// One transparent floor decal shows every blocked tile, even with grid lines off.
const boundaryRed=0xff423a;
const organicFadeCanvas=document.createElement("canvas");
organicFadeCanvas.width=organicFadeCanvas.height=512;
let organicFadeField,organicFadeImage,organicFadeLast;
function organicFadeMask(fade){
  const ctx=organicFadeCanvas.getContext("2d");
  if(!organicFadeField){
    organicFadeField=new Float32Array(512*512);
    organicFadeImage=ctx.createImageData(512,512);
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const i=y*512+x;
      organicFadeField[i]=organicCircleRadius((x+.5)/256-1,(y+.5)/256-1);
      organicFadeImage.data.fill(255,i*4,i*4+4);
    }
  }
  if(organicFadeLast!==fade){
    for(let i=0;i<organicFadeField.length;i++)organicFadeImage.data[i*4+3]=Math.round(255*circleFadeCoverage(organicFadeField[i],fade));
    ctx.putImageData(organicFadeImage,0,0);organicFadeLast=fade;
  }
  return organicFadeCanvas;
}
function paintVolleyBoundary(canvas,gridWidth,ringWidth,fade=0,gridSize=1){
  const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,512,512);
  ctx.save();
  ctx.beginPath();
  ctx.arc(256,256,256,0,Math.PI*2);
  ctx.fillStyle="rgba(255,255,255,.18)";
  ctx.fill();
  ctx.clip();
  if(gridWidth){
    ctx.fillStyle="rgba(255,255,255,.42)";
    for(const center of circleGridOffsets(gridSize,canvas.width)){
      const i=center-gridWidth/2;
      ctx.fillRect(i,0,gridWidth,canvas.height);
      ctx.fillRect(0,i,canvas.width,gridWidth);
    }
  }
  if(fade>0){
    // Fade only the fill and grid; the crisp outer ring is drawn afterwards.
    ctx.globalCompositeOperation="destination-in";
    ctx.drawImage(organicFadeMask(fade),0,0);
    ctx.globalCompositeOperation="source-over";
  }
  if(ringWidth){
    // The outer half is clipped so the visible edge stays at the firing radius.
    ctx.strokeStyle="rgba(255,255,255,.98)";
    ctx.lineWidth=2*ringWidth;
    ctx.stroke();
  }
  ctx.restore();
}
function createVolleyBoundary(size,ownedGeometry=false){
  // Floor projection compresses the far axis. Use screen derivatives so both
  // directions stay legible even when a texture line would be subpixel.
  const grid=new THREE.Mesh(ownedGeometry?destinationGeometry.clone():destinationGeometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{
      tint:{value:new THREE.Color(boundaryRed)},
      gridWidth:{value:1},gridSize:{value:1},ringWidth:{value:1},opacity:{value:1},centerFade:{value:0}
    },
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      uniform vec3 tint;
      uniform float gridWidth,gridSize,ringWidth,opacity,centerFade;
      ${circleGridGLSL}
      ${circleFadeGLSL}
      void main(){
        float d=length(vUv-.5);
        float aa=max(fwidth(d),.00001);
        float mask=1.-smoothstep(.5-aa*.5,.5+aa*.5,d);
        if(mask<=0.)discard;
        float ink=circleGrid(vUv,gridSize,gridWidth);
        float edge=ringWidth>0.?smoothstep(.5-max(.021484375*ringWidth,aa*1.5)-aa*.5,.5,d):0.;
        float alpha=mix(.18,.84,ink)*organicCircleFade(vUv,centerFade);
        gl_FragColor=vec4(tint,mix(alpha,.98,edge)*mask*opacity);
        #include <colorspace_fragment>
      }`
  }));
  grid.scale.setScalar(size*floorCellSize);
  grid.visible=false;grid.renderOrder=39;grid.raycast=()=>{};
  battle.add(grid);
  return grid;
}
const volleyBoundary=createVolleyBoundary(blueprints.arrowNoFireSize);
function syncVolleyBoundaryAppearance(mesh,b=blueprints){
  const uniforms=mesh.material.uniforms;
  uniforms.gridWidth.value=b.arrowGridVisible===false?0:(b.arrowGridWidth??1);
  uniforms.gridSize.value=b.arrowGridSize??1;
  uniforms.ringWidth.value=b.arrowRingVisible===false?0:(b.arrowRingWidth??1);
  uniforms.opacity.value=(b.arrowNoFireOpacity??100)/100;
  uniforms.centerFade.value=(b.arrowNoFireFade??65)/100;
}
// One shared mask and a reusable decal per distinct impact area.
const predictions=new Set();
const impactCircles=[];
const impactTextures=new Map();
function syncImpactTexture(weapon="arrow",b=weaponSettings(blueprints,weapon)){
  let entry=impactTextures.get(weapon);
  if(!entry){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    impactTextures.set(weapon,entry={canvas,texture,key:null});
  }
  const grid=b.arrowTargetGridVisible?4*b.arrowTargetGridWidth:0,ring=b.arrowTargetRingVisible?11*b.arrowTargetRingWidth:0;
  const fade=b.arrowTargetFade??65,gridSize=b.arrowTargetGridSize??1,key=[grid,ring,fade,gridSize].join(",");
  if(key!==entry.key){paintVolleyBoundary(entry.canvas,grid,ring,fade,gridSize);entry.texture.needsUpdate=true;entry.key=key}
  return entry.texture;
}
function createImpactCircle(){
  const circle=new THREE.Mesh(destinationGeometry,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));
  circle.visible=false;circle.renderOrder=40;circle.raycast=()=>{};battle.add(circle);return circle;
}
function paintImpactCircle(circle,{x,z,radius,weapon="arrow"},b=weaponSettings(blueprints,weapon)){
  const texture=syncImpactTexture(weapon,b);
  if(circle.material.map!==texture){circle.material.map=texture;circle.material.needsUpdate=true}
  circle.material.color.setHex(b.arrowTargetColor);
  circle.material.opacity=b.arrowTargetOpacity/100;
  circle.scale.setScalar(radius*2*b.arrowTargetSize/100);
  circle.position.set(x,.052,z);
  circle.visible=b.arrowTargetVisible&&b.arrowTargetOpacity>0;
}
function drawPredictions(){
  let i=0;
  for(const prediction of predictions){
    const circle=impactCircles[i]??(impactCircles[i]=createImpactCircle());
    paintImpactCircle(circle,prediction);i++;
  }
  for(;i<impactCircles.length;i++)impactCircles[i].visible=false;
}
const aimPreview=createAimPreview(battle);
const daggerRangeRing=new THREE.Mesh(new THREE.RingGeometry(.985,1,96),
  new THREE.MeshBasicMaterial({color:0xffe3bd,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
daggerRangeRing.rotation.x=-Math.PI/2;daggerRangeRing.visible=false;daggerRangeRing.raycast=()=>{};daggerRangeRing.renderOrder=39;battle.add(daggerRangeRing);
let aimPointer=null;
function updateTileHover(){
  tileHover.visible=false;daggerRangeRing.visible=false;
  if(aimPreview.holdFlash(totalTime,!arrowMode&&canUseArrowMode()))return;
  const b=activeWeaponSettings();
  const sizeInTiles=2*Math.round(b.arrowNoFireSize/2);
  if(arrowMode&&activeWeapon()==="dagger"&&canUseArrowMode()&&b.weaponRange>0&&volleysLeft("dagger")){const center=playerCenter();daggerRangeRing.position.set(center.x,.049,center.z);daggerRangeRing.scale.setScalar(b.weaponRange*floorCellSize);daggerRangeRing.visible=true}
  // CH companies share the firing centre. Draw one decal even when aiming
  // and the editor's no-fire preview are both active.
  const preview=showRings&&ringVisibility.showNoFireRing&&mode!=="title"&&
    [...companyAnchors.values()].some(a=>a.ringsActive!==false)&&followers.some(s=>s.userData.alive);
  volleyBoundary.visible=sizeInTiles>0&&(preview||(arrowMode&&canUseArrowMode()&&volleysLeft(activeWeapon())>0));
  if(volleyBoundary.visible){
    syncVolleyBoundaryAppearance(volleyBoundary,b);
    volleyBoundary.scale.setScalar(sizeInTiles*floorCellSize);
    const center=playerCenter();
    volleyBoundary.position.set(center.x,.045,center.z);
  }
  if(!aimPointer||!canUseArrowMode()||(!arrowMode&&(hoveredLoot||hoveredEnemy)))return;
  const point=editorGroundPoint(aimPointer);
  if(!point)return;
  snapTile(tileHover.position,point);
  if(arrowMode){
    if(!volleysLeft(activeWeapon()))return;
    const target=resolveArrowTarget(point,playerCenter(),sizeInTiles,b);
    if(!target){aimPreview.hide();return}
    tileHover.position.set(target.x,.06,target.z);
    drawAimGuide(target);
  }
  if(!arrowMode){
    if(isGemShaftDestination(point)||isGemShaftDestination(tileHover.position))return;
    for(const marker of destinationMarkers.values()){
      if(marker.position.equals(tileHover.position))return;
    }
  }
  tileHover.material.map=arrowMode?crossTexture:destinationTexture;
  tileHover.visible=true;
  tileHover.material.color.setHex(blueprints.destinationMarkerColor);
  tileHover.material.opacity=.5;
  const size=blueprints.destinationMarkerSize/1.4;
  tileHover.scale.setScalar(floorCellSize*(arrowMode?.82*Math.min(1,size):size));
}
function snapTile(out,p){
  const mid=value=>(Math.floor(value/floorCellSize)+.5)*floorCellSize;
  return out.set(mid(p.x),.06,mid(p.z));
}
function updateDestinationMarkers(){
  updateTileHover();
  for(const [id,marker] of destinationMarkers){
    if(marker.userData.expiresAt){
      if(performance.now()>=marker.userData.expiresAt)clearDestinationMarker(id);
      continue;
    }
    const members=livingCompanyMembers(id);
    if(!members.length||companyCenter(id).distanceToSquared(marker.userData.destination)<=floorCellSize*floorCellSize){clearDestinationMarker(id);continue}
    marker.scale.setScalar(floorCellSize*blueprints.destinationMarkerSize/1.4*(1+.045*Math.sin(totalTime*4)));
    marker.material.color.setHex(blueprints.destinationMarkerColor);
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
function isGemShaftDestination(point){
  return gemShaftBlocks(point,[...gemShaftBeams].map(model=>model.userData.gemShaftObstacle).filter(Boolean));
}
function isTacticalCellBlocked(cell,actors=tacticalActors(),excludedIds=livingSelectionMembers().map(actor=>actor.id)){
  return isGemShaftDestination(cell)||tacticalCellBlocked({cell,actors,excludedIds,cellSize:COMMAND_CELL,offset:COMMAND_GRID_OFFSET});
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
function campaignBounds(inset=0){return mapBounds(arenaOrigin,mapSize,inset,mapDepth)}
function issueCompanyOrder(point,pickup=false,direct=false){
  if(direct&&!pickup)point=clampBattlefield(point.clone(),campaignBounds());
  if(selectedCompanyId===null)return false;
  const lootOrder=!!companyAnchors.get(selectedCompanyId)?.lootTarget?.userData.alive;
  const cell=lootOrder||pickup||direct?{x:point.x,z:point.z}:snapTacticalCell(point,COMMAND_CELL,COMMAND_GRID_OFFSET);
  if(isGemShaftDestination(point)||isGemShaftDestination(cell)){synthTone(220,.1,"sine",.014);return false}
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
  orderCompany(anchor,members,cell,startCenter,pickup,point,lootOrder);
  clearTacticalSelection();playSound("move");return true;
}

function issueLootOrder(target){
  if(selectedCompanyId===null||!target?.userData.alive)return;
  const anchor=ensureCompanyAnchor(selectedCompanyId);
  clearDestinationMarker(selectedCompanyId);
  target.userData.clickEffectAt=totalTime;
  orderLoot(anchor,livingCompanyMembers(selectedCompanyId),target,companyCenter(selectedCompanyId));
  clearTacticalSelection();playSound("move");
}
function makeBanner(color) {
  const g=new THREE.Group(), pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.85,6),mat(0xf3ead1));
  pole.position.y=1.2; g.add(pole);
  const shape=new THREE.Shape(); shape.moveTo(0,0); shape.lineTo(.88,.08); shape.lineTo(.68,.34); shape.lineTo(.9,.62); shape.lineTo(0,.55);
  const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat(color)); flag.position.set(.03,1.55,0); flag.rotation.y=-.18; flag.userData.flag=true; flags.push(flag); g.add(flag); return g;
}
function makeUnit(faction="player",hordeColor=COLORS.amber,matchSkin=null) {
  const g=new THREE.Group(), key=matchSkin||faction==="player"?"playerServant":"enemyServant";
  setCharacterVisual(g,key,()=>{const body=roundedBox(.42,1.22,.38,mats.warrior,.1);body.position.y=.03;return body});
  const player=faction==="player",maxHp=player?soldierSettings.chHealth:soldierSettings.enHealth,attack=player?soldierSettings.chDamage:soldierSettings.enDamage;
  g.userData={faction,matchSkin,skin58:player,carriedCoins:0,hp:maxHp,maxHp,attack,alive:true,companyId:0,collisionHalf:actorCollisionProfile("soldier"),velocity:new THREE.Vector3(),hitPulse:0,attackAnim:0,damageAnim:0};
  if(!player){g.userData.hordeColor=hordeColor;if(!matchSkin)tintCharacter(g,hordeColor)}
  const half=g.userData.collisionHalf;
  const outline=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-half.x,0,-half.z),new THREE.Vector3(half.x,1.22,half.z)),0xffbd4a);
  outline.material.depthTest=false;outline.visible=false;outline.renderOrder=49;outline.raycast=()=>{};g.add(outline);g.userData.collisionDebug=outline;
  prepareDamageVisual(g);makeActorHealthWidget(g,false);g.userData.healthBarSizeKey=usesPlayerVisuals(g)?"chHealthBarSize":"enHealthBarSize";return g;
}
let armyGeneration=0;
resetPlayerArmyAfterDefeat();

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
  // EN uses the same floor decal as CH so the shared arrow controls affect both.
  anchor.noFireRing=enemy?createVolleyBoundary(blueprints.arrowNoFireSize,true):makeRing(1,.9);
  if(!enemy){anchor.noFireRing.material.color.setHex(0xff423a);anchor.noFireRing.material.toneMapped=false;anchor.noFireRing.raycast=()=>{};}
  if(enemy){anchor.volleys=blueprints.enStartingArrows;anchor.daggers=blueprints.daggerEnStartingArrows;anchor.evadeRing=makeRing(range*enDisengagePercent/100,.72);anchor.evadeRing.material.color.setHex(0xffffff)}
  return anchor;
}
function removeHordeRings(anchor){
  for(const ring of [anchor.roamRing,anchor.rangeRing,anchor.noFireRing,anchor.evadeRing].filter(Boolean)){battle.remove(ring);ring.geometry.dispose();ring.material.dispose()}
}
function updateHordeRings(anchor,center,visible=true){
  anchor.ringsActive=visible;
  visible=visible&&mode!=="title";
  anchor.roamRing.visible=visible&&showRings&&(anchor.evadeRing?ringVisibility.showEnRoamRing:ringVisibility.showChRoamRing);anchor.rangeRing.visible=visible&&showRings&&(anchor.evadeRing?ringVisibility.showDetectionRing:ringVisibility.showAttackRing);
  anchor.roamRing.position.set(anchor.position.x,GROUND_Y+.025,anchor.position.z);
  anchor.rangeRing.position.set(center.x,GROUND_Y+.025,center.z);
  if(anchor.evadeRing){anchor.evadeRing.visible=visible&&showRings&&ringVisibility.showEvadeRing;anchor.evadeRing.position.set(center.x,GROUND_Y+.027,center.z)}
}
function playerCenter(){
  if(homePreview||spectating)return gameplayCameraFocus.clone();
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
  const center=playerCenter(),bounds=campaignBounds(Math.max(ITEM_MARGIN,EN_ROAM_RADIUS));
  const minimumDistance=homePreview?10:Math.max(28,EN_DETECTION_RADIUS+CH_ROAM_RADIUS+EN_ROAM_RADIUS+4,CH_ATTACK_RADIUS+CH_ROAM_RADIUS+EN_ROAM_RADIUS+4);
  const minGap=homePreview?EN_DETECTION_RADIUS:Math.max(spawnSeparation,EN_DETECTION_RADIUS+2*EN_ROAM_RADIUS+4);
  // Leave usable spawn arcs on compact maps even with large detection radii.
  const distance=Math.min(mapSize,mapDepth)<5?Math.min(minimumDistance,Math.min(bounds.maxX,bounds.maxZ)*1.15):minimumDistance;
  return chooseHordeSpawn({center,bounds,baseAngle,avoid,minimumDistance:distance,minGap,isVisible:waveSpawnIsVisible});
}
function enemySpawnColour(slot){
  const preferred=blueprints["enHorde"+slot+"Color"];
  return homePreview?homeHordeColour(preferred,enemyHordes):preferred;
}
function spawnPendingHordes(initial=[]){
  const count=homePreview?blueprints.homeWaveSize:blueprints.enHordeMax;
  pendingHordes=Math.max(0,count-enemyHordes.length);
  if(!pendingHordes||activeEncounter.done||totalTime<hordeRetryAt)return;
  const positions=enemyHordes.map(horde=>hordeCenter(horde.soldiers.filter(soldier=>soldier.userData.alive),horde.position));
  const opening=homePreview&&initial.length>0;
  while(pendingHordes>0){
    const spawn=initial.shift()??offscreenWaveSpawn(rand()*Math.PI*2,positions);
    if(!spawn){hordeRetryAt=totalTime+.5;break}
    positions.push(spawn);
    const center=new THREE.Vector3(spawn.x,GROUND_Y,spawn.z);
    const faction=++waveNumber%2?FACTION.CORAL:FACTION.AMBER;
    const usedSlots=new Set(enemyHordes.map(horde=>horde.colourSlot));
    const freeSlots=Array.from({length:8},(_,i)=>i+1).filter(i=>!usedSlots.has(i));
    const colourSlot=freeSlots[homePreview?Math.floor(rand()*freeSlots.length):0]??((waveNumber-1)%8+1);
    const hordeColor=enemySpawnColour(colourSlot);
    const soldierCount=soldierSettings.enSoldierMin+Math.floor(rand()*(soldierSettings.enSoldierMax-soldierSettings.enSoldierMin+1));
    if(soldierCount===0){hordeRetryAt=totalTime+1;break}
    const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,hordeColor,true);horde.color=hordeColor;
    horde.colourSlot=colourSlot;horde.debugId=waveNumber;horde.soldiers=[];horde.roamTimer=homePreview?0:enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
    const forward=new THREE.Vector3(0,0,-1);
    for(let i=0;i<soldierCount;i++){
      const soldier=makeUnit(faction,hordeColor);
      soldier.userData.horde=horde;
      soldier.position.copy(formationSlot(i,soldierCount,center,forward));
      horde.soldiers.push(soldier);enemyUnits.push(soldier);battle.add(soldier);
    }
    pendingHordes--;
    if(homePreview&&pendingHordes&&!initial.length){
      hordeRetryAt=totalTime+(opening?1+rand()*2:.4+rand()*1.2);
      break;
    }
  }
}
const volleyQueue=createVolleyQueue();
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
function dealDamage(attacker,victim){
  if(!attacker.userData.alive||!victim.userData.alive||!opposingSoldiers(attacker,victim))return false;
  const hit=damageSoldier(attacker,victim,attacker.userData.attack);
  if(hit&&!reducedMotion)shake=victim.userData.alive ? .07 : .09;
  return hit;
}
function damageSoldier(attacker,victim,amount,pushback=2.25){
  if(isInvincible(victim,playerPickupEffects,totalTime))return false;
  // A missed blast or an invincible horde should leave Home still.
  if(homePreview&&attacker.userData.placedModelKey===BOMB_KEY&&blueprints.homeBombShake>0&&!reducedMotion&&
     (waveSpawnIsVisible(attacker.position)||waveSpawnIsVisible(victim.position)))bombShakeStarted=totalTime;
  const previousHealth=victim.userData.hp;
  applySoldierHit(attacker,victim,amount,pushback);
  showActorHealth(victim,previousHealth);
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
    if(victim.userData.faction==="player"||attacker.userData.faction==="player")updateStats();
  }
  return true;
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
const fallingBodies=[];
function fallThroughGrate(unit){
  const data=unit.userData;
  if(!data.alive)return;
  const visual=unit.children.find(child=>child.userData.characterVisual);
  if(visual){
    const body=new THREE.Group();
    body.position.copy(unit.position);
    body.quaternion.copy(unit.quaternion);
    body.scale.copy(unit.scale);
    body.add(visual.clone());
    battle.add(body);
    fallingBodies.push({body,age:0});
  }
  data.hp=0;
  data.alive=false;
  data.charge=null;
  data.velocity?.set(0,0,0);
  data.carriedCoins=0;
  unit.visible=false;
  clearSoldierFeedback(unit);
  playSound("death");
  if(data.faction==="player")updateStats();
}
function updateParticles(dt){
  for(let i=fallingBodies.length-1;i>=0;i--){
    const item=fallingBodies[i];
    item.age+=dt;
    if(item.age>=.45){
      battle.remove(item.body);
      fallingBodies.splice(i,1);
      continue;
    }
    item.body.position.y=GROUND_Y-12*item.age**2;
    item.body.rotation.x+=dt*1.8;
  }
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
  armyGeneration++;
  playerPickupEffects.energyUntil=0;playerPickupEffects.invincibleUntil=0;
  companyCount=1;emptyArmyByChoice=false;
  for(const anchor of companyAnchors.values())removeHordeRings(anchor);
  arrowMode=false;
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

function removeEnemyUnit(unit){
  battle.remove(unit);
  if(!homePreview)return;
  // Home can run indefinitely. Only release the preview unit's own resources.
  clearSoldierFeedback(unit);
  for(const {material} of unit.userData.damageMaterials??[])material.dispose();
  unit.userData.healthWidget?.traverse(child=>child.material?.dispose());
  unit.userData.collisionDebug?.dispose();
}
function clearEnemyHordes(){
  volleyQueue.clear();
  for(const shot of embeddedArrows)battle.remove(shot.mesh);
  embeddedArrows.length=0;
  for(const shot of arrowProjectiles)battle.remove(shot.mesh);
  arrowProjectiles.length=0;
  for(const horde of enemyHordes)removeHordeRings(horde);
  enemyUnits.forEach(removeEnemyUnit);
  enemyHordes=[];enemyUnits=[];
  for(const soldier of followers)resetDuel(soldier);
}
function resolveBattle(){
  if(!activeEncounter)return;
  let removedHorde=false;
  for(let index=enemyHordes.length-1;index>=0;index--){
    const horde=enemyHordes[index];
    if(horde.soldiers.some(soldier=>soldier.userData.alive))continue;
    removeHordeRings(horde);
    for(const soldier of horde.soldiers)removeEnemyUnit(soldier);
    enemyUnits=enemyUnits.filter(soldier=>!horde.soldiers.includes(soldier));
    enemyHordes.splice(index,1);
    removedHorde=true;
  }
  if(removedHorde){
    const left=enemyHordes.filter(horde=>horde.soldiers.some(soldier=>soldier.userData.alive)).length;
    if(homePreview){
      // An additional defeat must never postpone an incoming reinforcement.
      const due=totalTime+(left>1?blueprints.homeWaveDelay:0);
      hordeRetryAt=hordeRetryAt>totalTime&&left>1?Math.min(hordeRetryAt,due):due;
    }else hordeRetryAt=totalTime+(left<=1||left<blueprints.enHordeMin?5+rand()*5:blueprints.homeWait);
  }
  if(mode==="playing"&&!homePreview&&!emptyArmyByChoice&&!spectating&&!followers.some(unit=>unit.userData.alive)){
    beginSpectating();
  }
}
function spawnBoxHitDebris(target,attacker){
  if(target.userData.crateBatches)target.userData.boxDamageAt=totalTime;
  if(!coop&&target.userData.placedModelKey===COIN_CRATE_KEY)spawnSoldierCoins(target.position,0,target.userData.obstacle.height);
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
function spawnLootEnemies(position,count,opener){
  if(enemyHordes.length>=(homePreview?blueprints.homeWaveSize:blueprints.enHordeMax))return;
  const opposingColor=opener?.color;
  if(!count)return;
  const center=position.clone();center.y=GROUND_Y;
  const id=++waveNumber,faction=id%2?FACTION.CORAL:FACTION.AMBER;
  const usedSlots=new Set(enemyHordes.map(horde=>horde.colourSlot));
  const available=Array.from({length:8},(_,i)=>i+1);
  const colourSlot=available.find(i=>!usedSlots.has(i)&&blueprints["enHorde"+i+"Color"]!==opposingColor)??available.find(i=>!usedSlots.has(i))??available[(id-1)%8];
  const color=enemySpawnColour(colourSlot);
  const horde=makeHordeAnchor(center,EN_ROAM_RADIUS,EN_DETECTION_RADIUS,color,true);
  horde.color=color;horde.colourSlot=colourSlot;horde.debugId=id;horde.soldiers=[];horde.roamTimer=enRoamInterval;horde.roamDestination=null;enemyHordes.push(horde);
  horde.lootRival=opener??null;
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
function spawnLootAllies(position,count,companyId){
  if(spectating)return;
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

  if(target.userData.placedModelKey===COIN_CRATE_KEY)return;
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
  else if(reward.faction==="enemy")spawnLootEnemies(target.position,reward.count,horde);
  else if(reward.faction==="player"&&!horde)spawnLootAllies(target.position,reward.count,opener.userData.companyId);
}
const boxEffectColor=new THREE.Color(),boxDamageColor=new THREE.Color(0xff302b);
function updateBlueprintAnimations(dt,simulate=false){
  for(const model of placedModels){
    if(!model.userData.gemSpawner&&model.userData.openingCount!==0&&model.userData.hinge?.step(dt,followers,enemyUnits,!coop,simulate?fallThroughGrate:null,blueprints.grateOpeningSpeed,blueprints.grateTriggerDistance,blueprints))obstacleRevision++;
    animateBlueprint(model.userData,blueprints,dt);
    updateLiquidAura(model);
    const data=model.userData;
    syncCrateCoins(data);
    if(!data.clickEffectMaterials)continue;
    if(data.crateBatches){
      const click=blueprints.cartonClickEnabled?bodyEffectPulse(totalTime,data.clickEffectAt,blueprints.cartonClickDuration):0;
      const hit=blueprints.cartonDamageEnabled?bodyEffectPulse(totalTime,data.boxDamageAt,blueprints.cartonDamageDuration):0;
      for(const {material,color,emissive,intensity} of data.clickEffectMaterials){
        material.color.copy(color);
        material.emissive.copy(emissive);
        material.emissiveIntensity=intensity;
        for(const kind of ["Click","Damage"]){
          const amount=kind==="Click"?click:hit;
          if(!amount)continue;
          const key="carton"+kind;
          boxEffectColor.setHex(blueprints[key+"Color"]);
          material.color.lerp(boxEffectColor,Math.min(1,.6*amount*blueprints[key+"Intensity"]));
          material.emissive.add(boxEffectColor.multiplyScalar(amount*blueprints[key+"Glow"]));
          material.emissiveIntensity=1;
        }
      }
      continue;
    }
    const prefix=data.clickEffectPrefix,color=boxEffectColor.setHex(blueprints[prefix+"ClickBodyColor"]);
    const strength=editorEffectPreview===prefix+"Click"?previewEffectStrength(editorEffectPreview):bodyEffectPulse(totalTime,data.clickEffectAt,blueprints[prefix+"ClickBodyDuration"]);
    // Restart a short red fade on each hit, independently of a long selection pulse.
    const flash=Math.max(0,1-(totalTime-(data.boxDamageAt??-Infinity))/.24);
    for(const {material,color:baseColor,emissive,intensity} of data.clickEffectMaterials){
      if(baseColor)material.color.copy(baseColor).lerp(color,Math.min(1,strength*.35*blueprints[prefix+"ClickBodyIntensity"]));
      if(emissive){material.emissive.copy(emissive).lerp(color,Math.min(1,strength*.35*blueprints[prefix+"ClickBodyGlow"]));material.emissiveIntensity=intensity+strength*blueprints[prefix+"ClickBodyGlow"];}
      if(flash&&baseColor)material.color.lerp(boxDamageColor,.65*flash);
      if(flash&&emissive){
        material.emissive.lerp(boxDamageColor,.65*flash);
        material.emissiveIntensity+=.4*flash;
      }
    }
  }
}
function updateEnemyCharges(dt,allies,enemies){
  const boxes=placedObstacleBounds();
  for(const horde of enemyHordes){
    if(horde.lootRival)continue;
    horde.chargeCooldown=Math.max(0,(horde.chargeCooldown??0)-dt);
    let charger=horde.soldiers.find(unit=>unit.userData.alive&&unit.userData.charge);
    if(!charger&&!horde.gemTarget&&horde.chargeCooldown===0){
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
function updateBattle(dt){
  beginShaftStep();
  const approaching=homePreview?.approachLeft>0;
  if(approaching)homePreview.approachLeft-=dt;
  updateArrows(dt);
  updateBlueprintAnimations(dt,true);
  if(homePreview)updateHomeItems(homePreview);
  else if(lootModelsReady){
    recycleDistantItems();
    const waiting=[];
    for(const state of spawnStates)updateItemSpawns(state,waiting);
    for(const {slot} of waiting)if(!slot.busy&&totalTime>=slot.retryAt)spawnItem(slot);
  }
  spawnPendingHordes();
  const companies=ensureCompanyLayout(),idleSoldiers=new Map();
  supportActiveBattles(companies);
  const livingAllies=followers.filter(soldier=>soldier.userData.alive);
  for(const s of livingAllies)observeMovement(s,s.position,totalTime);
  const livingEnemies=enemyUnits.filter(soldier=>soldier.userData.alive);
  const moveIdle=idleMotion(dt,idleSoldiers);
  prepareCompanies(companies);
  reserveLoot(companies);
  const signals=approaching?[]:placedModels.filter(m=>m.userData.alive&&(m.userData.healthPickup||m.userData.shieldPickup||m.userData.energyPickup||m.userData.invinciblePickup||m.userData.coinPickup||m.userData.interactable))
    .map(source=>({source,position:source.position}));
  for(const horde of enemyHordes){
    const living=horde.soldiers.filter(s=>s.userData.alive);
    horde.peakSize=Math.max(horde.peakSize??0,living.length);
    const center=living.length?hordeCenter(living,horde.position):horde.position;
    if(approaching)continue;
    if(living.length&&!activeEncounter.done)recoverStalledHorde(horde,living,center,totalTime);
    const foes=[...livingAllies,...livingEnemies.filter(s=>s.userData.horde!==horde)].filter(s=>s.position.distanceToSquared(center)<=EN_DETECTION_RADIUS**2);
    const groups=new Map();
    for(const foe of foes){const key=foe.userData.faction==="player"?"player:"+foe.userData.companyId:foe.userData.horde;groups.set(key,(groups.get(key)??0)+1)}
    horde.gemTarget=null;
    if(horde.recovering&&!horde.objective?.source?.userData?.alive)horde.recovering=false;
    if(horde.lootRival){
      if(horde.lootRival.soldiers.some(s=>s.userData.alive)){
        horde.fleeing=false;
        horde.targetCompany=null;
        horde.targetHorde=horde.lootRival;
        continue;
      }
      horde.lootRival=null;
    }
    horde.fleeing=shouldFleeHorde(living,horde.peakSize,Math.max(0,...groups.values()))||!!horde.recovering;
    horde.fleeThreat=horde.fleeing?foes.reduce((a,b)=>!a||b.position.distanceToSquared(center)<a.position.distanceToSquared(center)?b:a,null):null;
    if(horde.fleeing)for(const unit of living){
      const foe=unit.userData.lockedTarget;if(foe?.userData.lockedTarget===unit)resetDuel(foe);
      if(foe)resetDuel(unit);unit.userData.charge=null;
    }
    const committed=needsHealth(living)&&horde.objective?.kind==="health"&&horde.objective.source?.userData.alive?horde.objective:null;
    // Keep gem seekers eligible for duels, unlike ordinary pickup runners.
    if(soloGems&&living.length&&!homePreview&&!activeEncounter.done&&!horde.fleeing&&!committed){
      horde.gemTarget=nearestLandedGem(soloGems.drops,soloGems.tick,blueprints,
        {x:center.x*10,z:center.z*10},EN_DETECTION_RADIUS*10,g=>!(horde.lootRetryAt?.get(g)>totalTime));
    }
    for(const soldier of living){
      const opponents=[...livingAllies,...livingEnemies.filter(other=>other.userData.horde!==horde)];
      soldier.userData.pickupPriority=(activeEncounter.done||horde.gemTarget)?null:selectPickupPriority(soldier,signals,opponents,EN_DETECTION_RADIUS,committed,totalTime);
      if(soldier.userData.lockedTarget&&!committed)soldier.userData.pickupPriority=null;
      if(soldier.userData.pickupPriority&&soldier.userData.lockedTarget){
        const foe=soldier.userData.lockedTarget;if(foe?.userData.lockedTarget===soldier)resetDuel(foe);resetDuel(soldier);
      }
      if(soldier.userData.pickupPriority&&soldier.userData.charge){soldier.userData.charge=null;soldier.userData.velocity.set(0,0,0);horde.chargeCooldown=enChargeDelay}
    }
    if(!activeEncounter.done&&living.length&&totalTime>=(horde.checkVolleyAt??0)){
      horde.checkVolleyAt=totalTime+.2;
      const busy=living.some(s=>s.userData.lockedTarget&&s.position.distanceToSquared(s.userData.lockedTarget.position)<4);
      const weapon=activeWeapon(),cfg=activeWeaponSettings(),stock=weaponStock(weapon);
      const archeryRange=EN_DETECTION_RADIUS*(1+cfg.enArrowRangeBonus/100);
      const archeryFoes=busy||!horde[stock]?[]:livingAllies.concat(livingEnemies.filter(s=>s.userData.horde!==horde&&s.position.distanceToSquared(center)<=archeryRange**2));
      const targets=archeryFoes.filter(s=>s.visible&&!isInvincible(s,playerPickupEffects,totalTime)).map(s=>({unit:s,enemyHorde:!!s.userData.horde,group:s.userData.faction==="player"?"player:"+s.userData.companyId:s.userData.horde,x:s.position.x,z:s.position.z}));
      const d=cfg;
      const close=weapon==="dagger"&&horde.daggers&&totalTime>=(horde.nextDagger??0)?targets.filter(f=>weaponTargetAllowed(center,f,d,floorCellSize)).sort((a,b)=>Math.hypot(a.x-center.x,a.z-center.z)-Math.hypot(b.x-center.x,b.z-center.z))[0]:null;
      if(close&&startArrowWaves(living,{x:close.x,z:close.z,y:GROUND_Y},horde,"dagger"))horde.nextDagger=totalTime+3.5;
      const currentAim=weapon==="dagger"?null:planEnemyVolley(horde,totalTime,center,targets,EN_DETECTION_RADIUS,floorCellSize,blueprints.arrowNoFireSize,blueprints.enArrowRangeBonus);
      const aim=leadVolley(currentAim,targets,center,blueprints,floorCellSize,EN_DETECTION_RADIUS,campaignBounds());
      if(aim){
        if(startArrowWaves(living,{x:aim.x,z:aim.z,y:GROUND_Y},horde)){
          recordEnemyVolley(horde,aim,totalTime);
        }
      }
    }
    if(!committed&&needsHealth(living)){
      const health=living.find(s=>s.userData.pickupPriority?.kind==="health")?.userData.pickupPriority;
      if(health)horde.objective=health;
    }
  }
  if(!approaching&&!activeEncounter.done){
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
      if(horde.lootRival)continue;
      const injured=needsHealth(horde.soldiers);
      let closest=null,best=EN_DETECTION_RADIUS**2;
      for(const [other,position] of centers){
        if(other===horde||pursuitCoolingDown(horde,other,totalTime))continue;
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
    assignEngagements(livingAllies,livingEnemies.filter(s=>!s.userData.horde?.lootRival));
    assignEnemyEngagements(livingEnemies);
  }
  moveCompanies(companies,livingAllies,dt,moveIdle);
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
  const roamCenter=arenaOrigin,roamBounds=mapBounds(roamCenter,mapSize,0,mapDepth);
  const searchBounds=mapBounds(roamCenter,mapSize,0,mapDepth);
  const searchSignals=signals.filter(signal=>insideMap(signal.position,searchBounds));
  for(const horde of [...enemyHordes]){
    if(horde.fleeing||horde.recovering){
      const runners=horde.soldiers.filter(s=>s.userData.alive);
      if(!runners.length){horde.recovering=false;continue}
      const center=hordeCenter(runners,horde.position);
      horde.position.copy(center);
      const previous=horde.objective?.source;
      const objective=chooseRecoveryObjective(horde,searchSignals,totalTime);
      horde.recovering=!!objective;
      if(previous!==objective?.source){
        resetEnemyLoot(horde);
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
      const destination=clampBattlefield(center.clone().addScaledVector(away,6),roamBounds,EN_ROAM_RADIUS);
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
    const nearEdge=clampBattlefield(horde.position.clone(),roamBounds,EN_ROAM_RADIUS).distanceToSquared(horde.position)>.001;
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
    // Combat moves the formation independently of its previous roaming anchor.
    // Detection must follow living soldiers, not an abandoned waypoint.
    const detectionCenter=center;
    if(horde.evadedCompany!=null){
      const evaders=companies[horde.evadedCompany]?.soldiers??[];
      if(!evaders.some(ally=>ally.userData.alive&&ally.position.distanceToSquared(detectionCenter)<=EN_DETECTION_RADIUS**2))horde.evadedCompany=null;
    }
    let detected=null,distance=EN_DETECTION_RADIUS**2;
    if(!activeEncounter.done&&!horde.lootRival&&horde.targetCompany==null)for(const ally of livingAllies){
      const distanceSquared=ally.position.distanceToSquared(detectionCenter);
      if(ally.userData.alive&&ally.userData.companyId!==horde.evadedCompany&&!pursuitCoolingDown(horde,ally.userData.companyId,totalTime)&&distanceSquared<=distance){detected=ally;distance=distanceSquared}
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
    const inside=prey?.some(ally=>ally.position.distanceToSquared(center)<=(EN_DETECTION_RADIUS*enDisengagePercent/100)**2)??false;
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
    if(activeEncounter.done||!target||(!inside&&center.distanceToSquared(target)>(EN_DETECTION_RADIUS+EN_ROAM_RADIUS)**2)){
      horde.targetCompany=null;horde.enteredEvadeRing=false;target=null;prey=null;
    }
    if(!target&&horde.targetHorde){
      const rivals=horde.targetHorde.soldiers.filter(s=>s.userData.alive);
      if(rivals.length){target=hordeCenter(rivals,horde.targetHorde.position);}
    }
    const pursuit=target?(prey?.length?horde.targetCompany:horde.targetHorde):null;
    // Loot-spawn rivals are intentionally committed to each other. Keep that
    // rule, but give ordinary blocked pursuits a short opportunity to regroup.
    if(!horde.lootRival&&!horde.gemTarget&&recoverStalledPursuit(horde,soldiers,center,pursuit,totalTime)){
      horde.targetCompany=null;horde.targetHorde=null;horde.enteredEvadeRing=false;
      target=null;prey=null;
    }
    const interrupted=!!target||soldiers.some(s=>s.userData.lockedTarget?.userData.alive||s.userData.charge);
    const committed=horde.objective?.kind==="health"&&horde.objective.source?.userData.alive&&needsHealth(horde.soldiers)&&horde.soldiers.some(s=>s.userData.pickupPriority?.kind==="health");
    const busy=interrupted||nearEdge||activeEncounter.done;
    const gem=horde.gemTarget;
    let objective=committed?horde.objective:gem?
      {kind:"gem",source:gem,position:new THREE.Vector3(gem.x/10,GROUND_Y,gem.z/10)}:
      chooseObjective(horde,searchSignals,EN_DETECTION_RADIUS,busy,totalTime);
    if(!busy&&!objective&&activeWeaponSettings().enStartingArrows>0&&horde[weaponStock(activeWeapon())]===0){
      let closest=EN_DETECTION_RADIUS**2;
      for(const source of placedModels){
        if(!source.userData.alive||!source.userData.refillPickup||horde.lootRetryAt?.get(source)>totalTime||!insideMap(source.position,searchBounds))continue;
        const distance=center.distanceToSquared(source.position);
        if(distance>closest)continue;
        closest=distance;
        objective={kind:"refill",source,position:source.position};
      }
    }
    if(horde.objective?.source!==objective?.source){
      resetEnemyLoot(horde);
      for(const soldier of soldiers){soldier.userData.roamTarget=null;}
    }
    horde.objective=objective;
    if(objective){
      // Keep the original destination and countdown suspended during the detour.
      clampBattlefield(horde.position.copy(center),roamBounds,EN_ROAM_RADIUS);
      if(objective.kind==="loot"){
        attackLootBox(objective.source,horde,soldiers,livingEnemies,dt);
      }else{
        let collector=objective.kind==="health"?nearestInjured(soldiers,objective.position):objective.kind==="investigate"?null:soldiers[0];
        if(objective.kind==="gem"){
          collector=null;
          for(const s of soldiers){
            if(s.userData.charge||s.userData.lockedTarget)continue;
            if(!collector||s.position.distanceToSquared(objective.position)<collector.position.distanceToSquared(objective.position))collector=s;
          }
        }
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
      clampBattlefield(horde.roamDestination,roamBounds,EN_ROAM_RADIUS);
    }else if(nearEdge){
      // Aim inside the edge so small changes in the CH center do not keep restarting travel.
      beginTravel(clampBattlefield(horde.position.clone(),roamBounds,EN_ROAM_RADIUS+2));
    }else if(!interrupted){
      horde.roamTimer-=dt;
      if(horde.roamTimer<=0){
        const angle=rand()*Math.PI*2,distance=enRoamDistanceMin+rand()*(enRoamDistance-enRoamDistanceMin);
        const destination=new THREE.Vector3(horde.position.x+Math.sin(angle)*distance,GROUND_Y,horde.position.z+Math.cos(angle)*distance);
        if(homePreview){
          const point=approaching?gameplayCameraFocus:homeWaypoint(gameplayCameraFocus,rand);
          destination.set(point.x,GROUND_Y,point.z);
        }
        beginTravel(clampBattlefield(destination,roamBounds,EN_ROAM_RADIUS));
      }
    }
    const travelling=!!horde.roamDestination&&!interrupted;
    if(travelling){
      const delta=horde.roamDestination.clone().sub(horde.position),distance=delta.length();
      const speed=1.8*soldierSettings.enRoamSpeed*Math.max(totalTime<(horde.energyUntil??0)?blueprints.energyBoost:1,totalTime<(horde.invincibleUntil??0)?blueprints.invincibleSpeed:1);
      if(distance<=speed*dt)horde.position.copy(horde.roamDestination);
      else horde.position.addScaledVector(delta,speed*dt/distance);
      if(horde.position.distanceToSquared(horde.roamDestination)<.0001&&soldiers.every(s=>s.position.distanceToSquared(horde.position)<=(EN_ROAM_RADIUS+.2)**2)){
        horde.roamDestination=null;horde.roamTimer=homePreview?Math.min(2,enRoamInterval):enRoamInterval;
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
        // Pursue a real, unpaired opponent rather than the midpoint of a
        // dispersed formation. The midpoint may be empty indefinitely.
        const freeOpponent=opponents.reduce((best,ally)=>{
          if(ally.userData.lockedTarget?.userData.alive||ally.userData.charge||ally.userData.pickupPriority||ally.userData.horde?.fleeing)return best;
          if(soldier.userData.avoidOpponent===ally&&totalTime<soldier.userData.avoidUntil)return best;
          return !best||soldier.position.distanceToSquared(ally.position)<soldier.position.distanceToSquared(best.position)?ally:best;
        },null);
        let destination=freeOpponent?freeOpponent.position.clone():target.clone();
        if(!freeOpponent&&opponents.some(ally=>ally.userData.horde?.fleeing||ally.userData.pickupPriority||ally.userData.orderPending)){
          const nearest=opponents.reduce((best,ally)=>!best||soldier.position.distanceToSquared(ally.position)<soldier.position.distanceToSquared(best.position)?ally:best,null);
          if(nearest)destination=nearest.position.clone();
        }else if(!freeOpponent){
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
  collide(idleSoldiers);
  for(const soldier of livingAllies)clampBattlefield(soldier.position,searchBounds);
  for(const soldier of livingEnemies)clampBattlefield(soldier.position,searchBounds);
  updateBombs(livingAllies,livingEnemies,dt);
  for(const model of placedModels){
    if(!model.userData.refillPickup||!model.userData.alive)continue;
    const inRange=s=>s.visible&&s.userData.alive&&s.position.distanceToSquared(model.position)<=blueprints.refillRadius**2;
    const weapon=activeWeapon(),cfg=activeWeaponSettings(),stock=weaponStock(weapon);
    if(volleysLeft(weapon)<cfg.startingArrows&&livingAllies.some(inRange)){
      const next=Math.min(cfg.startingArrows,volleysLeft(weapon)+cfg.arrowsPerPickup);
      if(weapon==="dagger"){if(mode==="editor")previewDaggers=next;else campaignDaggers=next}
      else{if(mode==="editor")previewVolleys=next;else campaignVolleys=next}
    }else{
      const owner=livingEnemies.find(s=>s.userData.horde?.[stock]<cfg.enStartingArrows&&inRange(s))?.userData.horde;
      if(!owner)continue;
      owner[stock]=Math.min(cfg.enStartingArrows,owner[stock]+cfg.arrowsPerPickup);
    }
    removePickup(model);
    if(!model.userData.automaticLoot)savePlacedModels();
    break;
  }
  updateHealthPickups(livingAllies,livingEnemies);
  updateShieldPickups(livingAllies.concat(livingEnemies));
  updateEnergyPickups(livingAllies.concat(livingEnemies));
  updateInvincibilityPickups(livingAllies.concat(livingEnemies));
  if(!coop&&!homePreview&&(mode==="playing"||mode==="editor"&&editorSimulation)){
    for(let i=placedModels.length-1;i>=0;i--){
      const m=placedModels[i];
      if(!m.userData.dynamitePickup||!m.userData.alive)continue;
      if(!livingAllies.some(s=>s.visible&&s.userData.alive&&s.userData.hp>0&&s.position.distanceToSquared(m.position)<=blueprints.dynamiteRadius**2))continue;
      setStock("dynamite",supplies.get("dynamite").count+1);
      removePickup(m);
    }
  }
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
function openMap(){if(spectating)return;clearTacticalSelection();mode="map";applyCameraOffset();battle.visible=false;overview.visible=true;buildOverview();$("map-panel").classList.remove("hidden");synthTone(330,.5,"sine",.025);}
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
  if(spectating)return;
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
  // Direct soldier hits win. Also accept clicks in the gaps around a group's centre.
  if(closest)return closest;
  const groups=new Map();
  for(const actor of enemyUnits){
    const h=actor.userData.horde;
    if(!h||!actor.visible||!actor.userData.alive)continue;
    projected.copy(actor.position);projected.y+=.6*soldierSettings.enSize;projected.project(camera);
    if(Math.abs(projected.z)>1)continue;
    const g=groups.get(h)??{x:0,y:0,n:0,actor};
    g.x+=projected.x;g.y+=projected.y;g.n++;groups.set(h,g);
  }
  best=(tapRadius+10)**2;
  for(const g of groups.values()){
    const d=((g.x/g.n-pointer.x)*rect.width/2)**2+((g.y/g.n-pointer.y)*rect.height/2)**2;
    if(d<best){best=d;closest=g.actor}
  }
  return closest;
}
function pickInteractiveLoot(rect=null,pointerType="mouse",directOnly=false){
  const models=placedModels.filter(model=>(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.dynamitePickup||model.userData.refillPickup||model.userData.energyPickup)&&model.userData.alive);
  const hit=raycaster.intersectObjects(models,true)[0];
  if(hit){
    let model=hit.object;while(model.parent&&model.parent!==battle)model=model.parent;
    if((model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.dynamitePickup||model.userData.refillPickup||model.userData.energyPickup)&&model.userData.alive)return model;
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
function canUseArrowMode(){
  return (mode==="playing"||mode==="editor"&&editorSimulation)&&
    (!coop||coop.game.units[coop.session.me]?.hp)&&followers.some(s=>s.userData.alive&&s.visible);
}
const inventory=$("attack-choice"),chInventory=$("ch-attack-choice");
const inventorySlots=[...chInventory.children,...inventory.children];
const inventorySampleCounts=[24,3,2,5,8,1];
for(const [row,preview] of [[inventory,$("inventory-preview")],[chInventory,$("inventory-overhead-preview")]]){
  for(const source of row.children){
    const sample=source.cloneNode(true);
    sample.removeAttribute("id");
    const count=sample.querySelector("b");count.removeAttribute("id");count.textContent=inventorySampleCounts[Number(source.dataset.slot)-1];
    sample.disabled=false;
    sample.setAttribute("tabindex","-1");
    preview.append(sample);
  }
}
let inventoryVisible=false,inventoryEditorSpace=null;
const chInventoryPoint=new THREE.Vector3();
function paintInventory(){
  const b=blueprints;
  const colour=n=>"#"+Math.round(n).toString(16).padStart(6,"0");
  const rgba=(n,opacity)=>"rgba("+[n>>16&255,n>>8&255,n&255,opacity/100].join(",")+")";
  for(const row of [$("attack-choice"),$("ch-attack-choice"),$("inventory-preview"),$("inventory-overhead-preview")]){
    const overhead=row.classList.contains("inventory-overhead");
    const pane=suffix=>b[(overhead?"inventoryOverhead":"inventory")+suffix];
    for(const [key,value] of Object.entries({diameter:b.inventorySize,spacing:pane("Spacing"),offset:b.inventoryOffset,depth:b.inventoryShadow,
      "pane-border-width":pane("PaneBorderWidth"),"pane-radius":pane("PaneRadius"),"pane-padding":pane("PanePadding"),"slot-radius":pane("SlotRadius"),"slot-border-width":overhead?0:b.inventorySlotBorderWidth}))
      row.style.setProperty("--"+key,value+"px");
    row.style.setProperty("--glyph",pane("Icon")/100);
    row.style.setProperty("--face",colour(b.inventoryColour));
    row.style.setProperty("--shade",colour(pane("Shade")));
    row.style.setProperty("--pane-bg",rgba(pane("PaneColour"),pane("PaneOpacity")));
    row.style.setProperty("--pane-blur",pane("PaneBlur")+"px");
    row.style.setProperty("--overhead-scale",b.inventoryOverheadSize/100);
    row.style.setProperty("--pane-border",rgba(pane("PaneBorderColour"),pane("PaneBorderOpacity")));
    for(const [key,value] of Object.entries({"slot-ratio":pane("SlotRatio"),"slot-height-ratio":pane("SlotHeightRatio"),"icon-gap":pane("IconGap")/100,"icon-stroke":pane("IconStroke"),
      "count-size":pane("CountSize")/100,"marker-width":b.inventoryMarkerWidth+"%","icon-colour":colour(pane("IconColour")),
      "count-colour":colour(pane("CountColour"))}))row.style.setProperty("--"+key,value);
    // The bomb glyph uses its own presentation multiplier, without changing
    // the slot, count, or the separately sized arrow glyph.
    const bomb=overhead?row.querySelector('[data-item="invincible"]'):null;
    if(bomb)bomb.querySelector("span").style.setProperty("--glyph",THREE.MathUtils.clamp(pane("Icon")*(b.inventoryOverheadBombScale??1),25,85)/100);
    const weapon=row.querySelector("[data-weapon]");
    if(weapon){
      weapon.dataset.weapon=activeWeapon();
      weapon.querySelector("small").textContent=activeWeapon()==="arrow"?"Arrows":"Daggers";
      const size=THREE.MathUtils.clamp(pane("Icon")*activeWeaponSettings().arrowHudSize,25,85)/100;
      weapon.querySelector("span").style.setProperty("--glyph",size);
    }
  }
  for(const key of Object.keys(inventoryDefaults)){
    const isColour=inventoryColourKeys.has(key),output=$("editor-"+key+"-value");
    if(isColour){output.textContent=colour(b[key]);continue}
    const input=$("editor-"+key);
    input.value=b[key];
    output.textContent=input.value+(inventoryPercentKeys.has(key)?"%":/Slot(?:Height)?Ratio$|BombScale$/.test(key)?"×":/IconStroke$/.test(key)?"":" px");
  }
  const iconSize=$("editor-floating-weapon-icon-size");
  iconSize.value=activeWeaponSettings().arrowHudSize;
  $("editor-floating-weapon-icon-size-value").textContent=iconSize.value+"×";
  $("editor-floating-weapon-option").textContent=activeWeapon()==="dagger"?"Dagger":"Arrow";
}
for(const key of Object.keys(inventoryDefaults)){
  if(inventoryColourKeys.has(key))continue;
  const input=$("editor-"+key);
  input.oninput=()=>{
    blueprints[key]=input.valueAsNumber;
    paintInventory();
  };
}
const floatingIconTarget=$("editor-floating-icon-target");
function syncFloatingIconTarget(){
  for(const group of document.querySelectorAll("[data-floating-icon-size]"))group.hidden=group.dataset.floatingIconSize!==floatingIconTarget.value;
  paintInventory();
}
floatingIconTarget.onchange=syncFloatingIconTarget;
$("editor-floating-weapon-icon-size").oninput=event=>{
  const value=event.target.valueAsNumber;
  blueprints[editWeaponKey("arrowHudSize")]=value;
  // Mirror the existing weapon appearance slider so both paths agree.
  $("editor-arrow-hud-size").value=value;
  $("editor-arrow-hud-size-value").textContent=value+"×";
  paintInventory();
};
syncFloatingIconTarget();
const supplies=new Map(inventorySlots.filter(button=>button.dataset.item).map(button=>{
  const key=button.dataset.item;
  button.onclick=()=>useSupply(key);
  return [key,{button,count:0}];
}));
function selectInventorySlot(button){
  if(button.dataset.selected==="true")return;
  for(const slot of inventorySlots)slot.dataset.selected=String(slot===button);
}
function setStock(key,count){
  const slot=supplies.get(key),button=slot.button;
  slot.count=count;
  if(key==="dynamite"){
    button.hidden=count===0;
    inventory.classList.toggle("has-dynamite",count>0);
  }
  button.querySelector("b").textContent=count;
  button.disabled=!count;
  button.setAttribute("aria-label",button.querySelector("small").textContent+", "+count+" available");
}
function storeSupply(key,unit){
  if(mode!=="playing"||coop||unit?.userData.faction!=="player")return false;
  setStock(key,supplies.get(key).count+1);
  return true;
}
async function placeDynamite(leader,slot){
  if(slot.busy)return;
  const encounter=activeEncounter;
  slot.busy=true;
  try{
    const model=await createPlacedModel(DYNAMITE_KEY,leader.position.clone());
    if(activeEncounter!==encounter||!slot.count||coop||!canUseArrowMode()||!armDynamite(model.userData,blueprints)){
      removePickup(model);return;
    }
    setStock("dynamite",slot.count-1);
  }catch(error){console.warn("Could not place dynamite",error)}
  finally{slot.busy=false}
}
function useSupply(key){
  const slot=supplies.get(key);
  if(!slot.count||(mode!=="playing"&&key!=="dynamite")||coop||!canUseArrowMode())return;
  const leader=followers.find(s=>s.visible&&s.userData.alive&&s.userData.hp>0);
  if(!leader)return;
  if(key==="dynamite")return placeDynamite(leader,slot);
  // Reuse the same group caps and feedback as a pickup at the horde's feet.
  const item={position:leader.position,userData:{alive:true}};
  if(key==="health"){
    if(!collectHealth(item,followers,blueprints,onHealthRestored))return;
  }else if(key==="shield"){
    if(!collectShield(item,followers,blueprints,onShieldRestored))return;
  }else if(key==="speed"){
    if(totalTime<playerPickupEffects.energyUntil||!applySpeedPickup(leader,playerPickupEffects,totalTime,blueprints.energyDuration))return;
  }else{
    if(totalTime<playerPickupEffects.invincibleUntil)return;
    playerPickupEffects.invincibleUntil=totalTime+blueprints.invincibleDuration;
  }
  setStock(key,slot.count-1);
  selectInventorySlot(slot.button);
}
function onHealthRestored(soldier,previousHp){
  markHealed(soldier,totalTime,previousHp,blueprints);
  soldier.userData.bodyHealAt=totalTime;
}
function onShieldRestored(soldier){soldier.userData.shieldPickupAt=totalTime}
function bankNearby(model,key,units){
  if(mode!=="playing"||coop||!model.userData.alive)return false;
  let closest=null,best=blueprints.pickupRadius**2;
  for(const unit of units){
    if(!unit.visible||!unit.userData.alive||unit.userData.hp<=0)continue;
    const d=(unit.position.x-model.position.x)**2+(unit.position.z-model.position.z)**2;
    if(d<=best){closest=unit;best=d}
  }
  return storeSupply(key,closest);
}
const arrowButton=$("attack-choice-arrow");
arrowButton.addEventListener("pointerdown",event=>{
  if(event.isPrimary&&event.button===0)arrowButton.setPointerCapture(event.pointerId);
});
function updateAttackChoice(){
  const weapon=activeWeapon(),b=activeWeaponSettings(),dagger=weapon==="dagger";
  const editing=mode==="editor"&&!editingHome,usable=canUseArrowMode()&&!editingHome;
  inventoryVisible=editing||usable;
  inventory.hidden=!inventoryVisible||Boolean(coop);
  for(const row of [inventory,chInventory]){
    row.inert=editing&&!usable;
    row.classList.toggle("editor-inventory",editing);
  }
  chInventory.classList.toggle("weapon-only",Boolean(coop));
  if(!inventoryVisible){chInventory.hidden=true;return}
  if(arrowButton.dataset.weapon!==weapon){
    arrowButton.dataset.weapon=weapon;
    arrowButton.querySelector("small").textContent=dagger?"Daggers":"Arrows";
  }
  const size=String(THREE.MathUtils.clamp(blueprints.inventoryOverheadIcon*b.arrowHudSize,25,85)/100);
  const glyph=arrowButton.querySelector("span");
  if(glyph.style.getPropertyValue("--glyph")!==size)glyph.style.setProperty("--glyph",size);
  if(arrowMode||coop)selectInventorySlot(arrowButton);
  const left=volleysLeft(weapon);
  if(!left)arrowMode=false;
  const refunds=coop?(dagger?coop.game.units[coop.session.me]?.daggerRefundTotal:coop.game.units[coop.session.me]?.perfectRefundTotal)??0:(dagger?daggerRefundTotal:perfectRefundTotal);
  const counter=dagger?countDaggers:countArrows;
  const shown=counter(left,performance.now()/1000,b.arrowCountdown,refunds);
  $("volley-count").classList.toggle("perfect-refund",counter.refunding);
  paintCounterFeedback($("volley-count"),counter.direction);
  if($("volley-count").textContent!==String(shown))$("volley-count").textContent=String(shown);
  const disabled=!left||!usable;
  if(arrowButton.disabled!==disabled)arrowButton.disabled=disabled;
  const action=dagger?"Throw dagger":"Shoot arrows";
  const label=action+", "+left+(dagger?" daggers left":" arrows left");
  if(arrowButton.getAttribute("aria-label")!==label)arrowButton.setAttribute("aria-label",label);
  if(arrowButton.title!==action)arrowButton.title=action;
  const pressed=String(arrowMode);
  if(arrowButton.getAttribute("aria-pressed")!==pressed)arrowButton.setAttribute("aria-pressed",pressed);
}
// One shared attack inventory follows the selected CH company (or the
// main company). It has real stock/action buttons, not duplicated counters.
function updateCHInventoryPosition(){
  if(!inventoryVisible){chInventory.hidden=true;return}
  const company=selectedCompanyId??0,area=inventoryEditorSpace;
  const right=area?.width??viewWidth,bottom=area?.height??viewHeight;
  let visible=0,x=0,top=Infinity;
  function sample(onlyCompany){
    for(const soldier of followers){
      const stats=soldier.userData;
      if(!stats.alive||!soldier.visible||onlyCompany&&stats.companyId!==company)continue;
      chInventoryPoint.copy(soldier.position);
      chInventoryPoint.y+=1.75*soldierSettings.chSize;
      chInventoryPoint.project(camera);
      if(Math.abs(chInventoryPoint.x)>1||Math.abs(chInventoryPoint.y)>1||Math.abs(chInventoryPoint.z)>1)continue;
      const px=(chInventoryPoint.x+1)*viewWidth/2,py=(1-chInventoryPoint.y)*viewHeight/2;
      if(px>right||py>bottom)continue;
      x+=px;top=Math.min(top,py);visible++;
    }
  }
  sample(true);
  if(!visible&&selectedCompanyId===null)sample(false);
  chInventory.hidden=!visible;
  if(!visible)return;
  const scale=blueprints.inventoryOverheadSize/100,n=coop?1:2;
  const gap=Math.min(blueprints.inventoryOverheadSpacing,viewWidth*.03);
  const inset=blueprints.inventoryOverheadPanePadding+blueprints.inventoryOverheadPaneBorderWidth;
  const available=Math.max(0,Math.min(viewWidth*.96,right-8));
  const room=Math.max(0,available-(n-1)*gap-2*inset);
  const slot=Math.min(64*scale,room/(n*blueprints.inventoryOverheadSlotRatio));
  const width=n*slot*blueprints.inventoryOverheadSlotRatio+(n-1)*gap+2*inset;
  const height=slot*blueprints.inventoryOverheadSlotHeightRatio+2*inset;
  // Keep generous pane settings in view without reading the DOM every frame.
  if(slot<=0||height+4>bottom){chInventory.hidden=true;return}
  const half=Math.min(right/2,width/2+4);
  const px=Math.max(half,Math.min(right-half,x/visible));
  const py=Math.min(bottom,Math.max(height+4,top-blueprints.inventoryOverheadOffset));
  const transform="translate("+Math.round(px)+"px,"+Math.round(py)+"px) translate(-50%,-100%)";
  if(chInventory.style.transform!==transform)chInventory.style.transform=transform;
}
function sendNetworkOrder(point,kind,index=0){
  const move=[point.x,point.z].map(n=>Math.max(-1890,Math.min(1890,Math.round(n*10))));
  if(kind)move.push(kind,index);
  if(coop.solo||coop.session.players.length===1)coop.moves.push([coop.game.tick+1,coop.session.me,...move]);
  else coop.pending=move;
}
function directAttack(horde,chosen){
  const target=horde.soldiers.find(s=>s.userData.alive&&s.visible);
  if(!target)return;
  if(coop){
    clearDestinationMarker(0);clearTacticalSelection();
    return sendNetworkOrder(target.position,3,horde.matchUnitIndex);
  }
  commandEnemyHorde(horde,chosen);
}
function moveToGround(point){
  clearDestinationMarker("aim");
  const destination=clampBattlefield(point.clone(),coop?coop.game.bounds:campaignBounds());
  if(isGemShaftDestination(destination)){synthTone(220,.1,"sine",.014);return}
  const chosen=selectedCompanyId;
  if(coop){
    showDestinationMarker(0,destination);
    return sendNetworkOrder(destination,4);
  }
  for(const company of ensureCompanyLayout()){
    if(!company.soldiers.length||chosen!==null&&chosen!==company.groupIndex)continue;
    selectedCompanyId=company.groupIndex;
    issueCompanyOrder(destination,false,true);
  }
}
arrowButton.onclick=()=>{
  if(!canUseArrowMode()||!volleysLeft(activeWeapon()))return;
  arrowMode=!arrowMode;
  selectInventorySlot(arrowButton);
  aimPointer=null;
  clearDestinationMarker("aim");
  updateAttackChoice();
};
function resolveArrowTarget(point,origin,diameter,b=blueprints){
  if(!weaponTargetAllowed(origin,point,b,floorCellSize))return null;
  const tapped=pickInteractiveLoot(null,"mouse",true);
  const box=tapped?.userData.interactable?tapped:null;
  if(box&&!weaponTargetAllowed(origin,box.position,b,floorCellSize))return null;
  const center=box?box.position.clone():b.weapon==="dagger"?point.clone():snapTile(point.clone(),point);
  center.y=point.y;
  return clampBattlefield(center,coop?coop.game.bounds:campaignBounds());
}
function firingCompany(center){
  return selectedCompanyId??chooseCompanyForAttack(ensureCompanyLayout().filter(c=>c.soldiers.length).map(c=>companyCombatState(c,center)));
}
function drawAimGuide(point,weapon=activeWeapon()){
  const b=weaponSettings(blueprints,weapon);
  if(!b.arrowAimRing&&!b.arrowAimTrail)return;
  const target=point.clone();
  const company=coop?null:firingCompany(target);
  const shooters=coop?followers:livingCompanyMembers(company);
  const center=mainBodyCenter(shooters,playerCenter());
  if(coop)target.set(Math.round(target.x*10)/10,.45,Math.round(target.z*10)/10);
  const preview=previewVolley(shooters,center,target,b,coop?1.8:floorCellSize);
  if(preview)aimPreview.draw(preview,camera,b);else aimPreview.hide();
}
function confirmAim(point,weapon=activeWeapon()){
  drawAimGuide(point,weapon);
  aimPreview.confirm(totalTime);
}
function shootTile(point){
  if(!point||!canUseArrowMode()||!volleysLeft(activeWeapon()))return;
  const weapon=activeWeapon(),b=weaponSettings(blueprints,weapon);
  // A tap inside the red area cancels aiming without issuing an order.
  arrowMode=false;aimPointer=null;
  volleyBoundary.visible=false;
  tileHover.visible=false;
  updateAttackChoice();
  clearDestinationMarker("aim");
  aimPreview.hide();
  const center=resolveArrowTarget(point,playerCenter(),2*Math.round(b.arrowNoFireSize/2),b);
  if(!center)return;
  clearDestinationMarker(0);
  showDestinationMarker("aim",point,true,1.2);
  if(coop){confirmAim(center);clearTacticalSelection();return sendNetworkOrder(center,2,weapon==="dagger"?1:0)}
  const company=firingCompany(center);
  if(company===null)return;
  clearDestinationMarker(company);
  const anchor=ensureCompanyAnchor(company),shooters=livingCompanyMembers(company);
  if(!shooters.length)return;
  if(!startArrowWaves(shooters,center,null,weapon)){clearDestinationMarker("aim");return}

  confirmAim(center);
  clearLootAssignment(anchor,shooters);anchor.moving=false;anchor.commandTargetHorde=null;
  clearTacticalSelection();
}
function startArrowWaves(original,target,sourceHorde,weapon=activeWeapon()){
  if(weapon!==activeWeapon())return false;
  const b=weaponSettings(blueprints,weapon),stock=weapon==="dagger"?"daggers":"volleys";
  const generation=armyGeneration,aims=[{x:target.x,y:target.y,z:target.z}];
  const arrowSpread=b.arrowSpread;
  const prediction=Object.assign(landingDisk(aims,arrowSpread,floorCellSize),{weapon});
  return volleyQueue.fire(b,!!sourceHorde,damage=>{
    if(weapon!==activeWeapon()||(!sourceHorde&&generation!==armyGeneration))return false;
    const shooters=original.filter(s=>s.userData.alive&&s.parent===battle);
    const origins=shooters.map(s=>s.position.clone().add(new THREE.Vector3(0,.7,0)));
    const volley=planVolley(origins,aims,{...b,arrowSpread},rand,floorCellSize,!!sourceHorde);
    if(sourceHorde)sourceHorde[stock]=spendArrows(volley,sourceHorde[stock]);
    else if(weapon==="dagger"){
      if(mode==="editor")previewDaggers=spendArrows(volley,previewDaggers);else campaignDaggers=spendArrows(volley,campaignDaggers);
    }else{
      if(mode==="editor")previewVolleys=spendArrows(volley,previewVolleys);
      else campaignVolleys=spendArrows(volley,campaignVolleys);
    }
    const reward=!sourceHorde&&volley.length&&mode!=="title"?{
      tracker:createPerfectVolley(volley.length,enemyHordes.map(h=>h.soldiers.filter(s=>s.userData.alive))),
      generation,editor:mode==="editor",weapon
    }:null;
    for(const {shot} of volley){
      shot.damage=damage;
      if(reward)perfectArrowWaves.set(shot,reward);
    }
    fireGroundVolley(shooters,volley,sourceHorde,prediction);
    return volley.length>0;
  },prediction);
}
function fireGroundVolley(shooters,volley,sourceHorde,prediction){
  for(const {index,shot} of volley){
    const mesh=createArrow(shot.weapon);mesh.visible=false;
    arrowProjectiles.push(Object.assign(shot,{mesh,shooter:shooters[index],sourceHorde,prediction,elapsed:0}));
  }
}
// Soft ground references for descending arrows, batched across both game modes.
const arrowShadowGeometry=new THREE.CircleGeometry(1,16);
const shadowColors=new Float32Array(arrowShadowGeometry.attributes.position.count*4);
shadowColors[3]=.38;
arrowShadowGeometry.setAttribute("color",new THREE.BufferAttribute(shadowColors,4));
arrowShadowGeometry.rotateX(-Math.PI/2);
const arrowShadows=new THREE.InstancedMesh(arrowShadowGeometry,
  new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}),256);
arrowShadows.count=0;
arrowShadows.frustumCulled=false;
arrowShadows.raycast=()=>{};
battle.add(arrowShadows);
const arrowTrails=createArrowTrails(),daggerTrails=createArrowTrails();
battle.add(arrowTrails.mesh,daggerTrails.mesh);
const shadowPose=new THREE.Object3D();
function applyArrowScale(mesh,focus){
  const b=weaponSettings(blueprints,mesh.userData.weapon);
  const factor=b.consistentArrowSize?arrowSizeFactor(mesh.userData.impact?.contact??mesh.position,focus,camera):1;
  const scale=(mesh.userData.weapon==="dagger"?b.arrowScale:currentArrowScale())*factor;
  mesh.scale.set(scale,scale*b.arrowLength,scale);
}
function placeFlyingArrow(mesh,point){
  mesh.visible=point.visible;
  mesh.position.set(point.x,point.y,point.z);
  if(point.pull)mesh.position.lerp(camera.position,point.pull);
  mesh.userData.shadowSize=point.shadowSize;
  const axis=mesh.userData.shaftAxis??=new THREE.Vector3();
  axis.set(point.dx,point.dy,point.dz).normalize();
  mesh.userData.shadowX=point.shadowX;
  mesh.userData.shadowZ=point.shadowZ;
}
function drawArrow(mesh,focus){
  if(!mesh.visible||!mesh.userData.shaftAxis)return;
  applyArrowScale(mesh,focus);
  if(mesh.userData.impact)return faceArrowTail(mesh);
  faceArrowTail(mesh);
  (mesh.userData.weapon==="dagger"?daggerTrails:arrowTrails).add(mesh,arrowBaseLength/2);
  const {shadowX,shadowZ,shaftAxis}=mesh.userData;
  if(shadowX===undefined||arrowShadows.count>=arrowShadows.instanceMatrix.count)return;
  shadowPose.position.set(shadowX,GROUND_Y+.025,shadowZ);
  shadowPose.rotation.y=Math.atan2(shaftAxis.x,shaftAxis.z);
  shadowPose.scale.set(.17*mesh.scale.x,1,.56*mesh.scale.y).multiplyScalar(mesh.userData.shadowSize);
  shadowPose.updateMatrix();
  arrowShadows.setMatrixAt(arrowShadows.count++,shadowPose.matrix);
}
// Project the tangent onto the screen while preserving the full feather profile.
const arrowView=new THREE.Vector3(),arrowRight=new THREE.Vector3(),arrowUp=new THREE.Vector3();
const arrowSight=new THREE.Vector3(),arrowDisplay=new THREE.Vector3(),arrowFrame=new THREE.Matrix4();
function faceArrowTail(mesh){
  const {shaftAxis,impact}=mesh.userData;
  const pivot=impact?.contact??mesh.position;
  arrowSight.subVectors(pivot,camera.position);
  const depth=arrowSight.dot(arrowView);
  if(Math.abs(depth)<1e-6)return;
  arrowDisplay.copy(shaftAxis).addScaledVector(arrowSight,-shaftAxis.dot(arrowView)/depth);
  const x=arrowDisplay.dot(arrowRight);
  let y=arrowDisplay.dot(arrowUp);
  // Keep embedded feathers above the floor even for shallow shots.
  if(impact)y=Math.min(y,-.65*Math.abs(x),-.001);
  if(x*x+y*y<1e-10)return;
  arrowDisplay.copy(arrowRight).multiplyScalar(x).addScaledVector(arrowUp,y).normalize();
  arrowSight.crossVectors(arrowDisplay,arrowView);
  mesh.quaternion.setFromRotationMatrix(arrowFrame.makeBasis(arrowSight,arrowDisplay,arrowView));
  if(impact){
    const base=mesh.userData.headBaseY??(arrowBaseLength/2-.21);
    const tip=mesh.userData.headTipY??arrowBaseLength/2;
    const depth=blueprints.weaponLandingDepth??100,buried=depth>=100;
    if(impact.buried!==buried){setArrowBuried(mesh,buried);impact.buried=buried}
    const anchor=weaponLandingAnchor(base,tip,depth);
    mesh.position.copy(pivot).addScaledVector(arrowDisplay,-anchor*mesh.scale.y);
  }
}
function embedArrow(mesh,shot){
  const point=visibleArrowPoint(shot,Infinity,camera,coop?GROUND_Y:0);
  const dir=new THREE.Vector3(point.dx,point.dy,point.dz);
  // Keep shallow shots pitched down enough for the feathers to clear the floor.
  dir.y=Math.min(dir.y,-.6*Math.hypot(dir.x,dir.z),-.01);
  dir.normalize();
  mesh.visible=true;
  const contact=new THREE.Vector3(point.x,.01,point.z); // Floor surface, below the actor offset.
  mesh.position.copy(contact);

  const side=new THREE.Vector3().crossVectors(dir,camera.position.clone().sub(contact));
  if(side.lengthSq()<1e-8)side.set(-dir.y,dir.x,0);
  const buried=(blueprints.weaponLandingDepth??100)>=100;
  setArrowBuried(mesh,buried);
  mesh.userData.impact={rest:dir,side:side.normalize(),contact,buried,variation:Math.sin(point.x*41+point.z*73)};
  mesh.userData.shaftAxis=dir.clone();
  poseImpact(mesh,0);
}
function poseImpact(mesh,age){
  const {impact,shaftAxis}=mesh.userData;
  const angle=reducedMotion?0:impactWobble(age,impact.variation,weaponSettings(blueprints,mesh.userData.weapon));
  if(impact.angle===angle)return;
  impact.angle=angle;
  shaftAxis.copy(impact.rest).multiplyScalar(Math.cos(angle)).addScaledVector(impact.side,Math.sin(angle));
}
function updateArrows(dt){
  volleyQueue.advance(dt);
  for(const shot of embeddedArrows){shot.remaining-=dt;shot.age+=dt;poseImpact(shot.mesh,shot.age)}
  while(embeddedArrows[0]?.remaining<=0)battle.remove(embeddedArrows.shift().mesh);
  for(let i=arrowProjectiles.length-1;i>=0;i--){
    const a=arrowProjectiles[i];a.elapsed+=dt;
    if(a.elapsed<a.delay)continue;
    // Resolve damage only on simulation ticks. Render flight after camera movement.
    const landed=a.elapsed-a.delay>=a.duration;
    if(updateBombs(followers,enemyUnits,dt,landed?a.to:null,a)||(landed&&hitLootWithArrow(a,a.shooter))){
      battle.remove(a.mesh);
      arrowProjectiles.splice(i,1);
      continue;
    }
    if(landed){
      const candidates=(a.sourceHorde?followers.concat(enemyUnits):enemyUnits).filter(s=>s.userData.alive&&s.visible&&(!a.sourceHorde||s.userData.horde!==a.sourceHorde));
      const landingDistanceSq=s=>(s.position.x-a.to.x)**2+(s.position.z-a.to.z)**2;
      const victim=candidates.reduce((best,s)=>!best||landingDistanceSq(s)<landingDistanceSq(best)?s:best,null);
      if(victim&&landingDistanceSq(victim)<2.25){
        damageSoldier(a.shooter,victim,a.damage,0);
        const reward=perfectArrowWaves.get(a);
        if(reward&&!victim.userData.alive&&reward.generation===armyGeneration&&reward.editor===(mode==="editor")){
          const horde=victim.userData.horde;
          const refund=reward.tracker.recordKill(victim,!!horde&&!horde.soldiers.some(s=>s.userData.alive));
          if(refund){
            const before=volleysLeft(reward.weapon),after=Math.max(before,Math.min(weaponSettings(blueprints,reward.weapon).startingArrows,before+refund));
            if(reward.weapon==="dagger"){if(mode==="editor")previewDaggers=after;else campaignDaggers=after;daggerRefundTotal+=after-before}
            else{if(mode==="editor")previewVolleys=after;else campaignVolleys=after;perfectRefundTotal+=after-before}
          }
        }
        battle.remove(a.mesh);
      }else{
        embedArrow(a.mesh,a);
        embeddedArrows.push({mesh:a.mesh,remaining:embeddedSeconds,age:0});
      }
      arrowProjectiles.splice(i,1);
    }
  }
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
  if(spectating)return;
  if(mode!=="map"&&!tacticalInputEnabled(mode))return;
  const rect=viewport.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
  if(mode==="map"){const hit=raycaster.intersectObjects(hoverable,false)[0];if(hit)chooseRegion(hit.object.userData.region);return}
  if(arrowMode)return shootTile(editorGroundPoint(e));
  const directLoot=pickInteractiveLoot(rect,e.pointerType,true);
  const clickedActor=directLoot?null:pickSoldierAtPointer(rect,e.pointerType);
  if(coop){
    if(!coop.game.units[coop.session.me]?.hp)return;
    if(clickedActor&&clickedActor.userData.faction!=="player"){directAttack(clickedActor.userData.horde,selectedCompanyId);return}
    if(clickedActor?.userData.faction==="player"){selectCompany(0);return}
    clearTacticalSelection();
    const target=directLoot??clickedActor??pickInteractiveLoot(rect,e.pointerType);
    if(target){clearDestinationMarker(0);sendNetworkOrder(target.position)}
    else{const point=editorGroundPoint(e);if(point)moveToGround(point)}
    return;
  }
  if(clickedActor?.userData.faction==="player"){selectCompany(clickedActor.userData.companyId);return}
  const nearestCompany=point=>ensureCompanyLayout().filter(group=>group.soldiers.length).reduce((best,group)=>{const distance=companyCenter(group.groupIndex).distanceToSquared(point);return !best||distance<best.distance?{id:group.groupIndex,distance}:best},null)?.id??null;
  if(clickedActor){directAttack(clickedActor.userData.horde,selectedCompanyId);return}
  const loot=directLoot??pickInteractiveLoot(rect,e.pointerType);
  if(loot){if(selectedCompanyId===null){const id=nearestCompany(loot.position);if(id===null)return;selectCompany(id)}if(loot.userData.healthPickup||loot.userData.shieldPickup||loot.userData.invinciblePickup||loot.userData.dynamitePickup||loot.userData.refillPickup||loot.userData.energyPickup)issueCompanyOrder(loot.position,true);else issueLootOrder(loot);return}
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-GROUND_Y),p=new THREE.Vector3();if(!raycaster.ray.intersectPlane(plane,p))return;
  moveToGround(p);
}
function hoverTacticalGrid(e){
  if(spectating)return;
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
    horde.objective=null;resetEnemyLoot(horde);
  }
  if(isGrate(model.userData.placedModelKey))invalidateGrates();
  if(selectedPlacement===model)selectPlacement(null);
  model.userData.alive=false;
  if(hoveredLoot===model)setHoveredLoot(null);
  model.userData.decalMesh?.material.map.dispose();
  battle.remove(model);
  const index=placedModels.indexOf(model);
  if(index>=0)placedModels.splice(index,1);
  if(model.userData.obstacle||model.userData.hinge)obstacleRevision++;
  // Cached geometry and the drop material live for the session.
  disposePlacedVisual(model);
}
function disposePlacedVisual(model){
  if(model.userData.gemShaftBeam){model.userData.gemShaftBeam.dispose();delete model.userData.gemShaftBeam;gemShaftBeams.delete(model)}
  model.traverse(child=>{
    if(child.userData.crateCoins)child.dispose();
    if((coinMaterials.has(child.material)||child.material===coinShadowMaterial)&&child.isMesh)return;
    if(!sharedGeometry.has(child.geometry)&&!child.isSprite&&child.geometry!==soldierBarGeometry)child.geometry?.dispose();
    const materials=Array.isArray(child.material)?child.material:[child.material];
    for(const material of materials)material?.dispose();
  });
}
function showBlast(position){
  if(!homePreview&&!reducedMotion&&blueprints.bombShake>0&&waveSpawnIsVisible(position))bombShakeStarted=totalTime;
  burst(position,"amber");
  spawnBombEffects(position);
}
function updateBombs(allies,enemies,dt,impact,shot){
  let soldiers,changed=false,detonated=false;
  for(let i=placedModels.length-1;i>=0;i--){
    const bomb=placedModels[i];
    const charge=bomb.userData.armedDynamite;
    if(bomb.userData.placedModelKey!==BOMB_KEY&&!charge)continue;
    const direct=shot&&crossesBombShell(bomb,blueprints,shot,shot.elapsed,dt);
    if(shot&&!direct&&!impact)continue;
    soldiers??=allies.concat(enemies);
    if(!triggerBomb(bomb,soldiers,charge||blueprints,damageSoldier,shot?0:dt,direct?bomb.position:impact))continue;
    detonated=true;
    showBlast(bomb.position);
    synthTone(65,.24,"triangle",.06);
    if(!bomb.userData.automaticLoot)changed=true;
    removePickup(bomb);
    if(direct)break;
  }
  if(changed)savePlacedModels();
  return detonated;
}
function spawnSoldierCoins(position,carried=0,crateHeight=0){
  const count=crateHeight?blueprints.coinCrateDrops:rollCoinDropCount(blueprints.coinDropMin,blueprints.coinDropMax,rand);
  const values=coinDropValues(count,blueprints.coinValue,carried);
  const scatter=coinScatterScale(blueprints.coinDropSpacing,values.length)*(crateHeight?blueprints.coinCrateSpread/100:1);
  for(let i=0;i<values.length;i++){
    const angle=rand()*Math.PI*2,distance=Math.sqrt(rand())*.7*scatter;
    const point=new THREE.Vector3(position.x+Math.cos(angle)*distance,GROUND_Y,position.z+Math.sin(angle)*distance);
    createPlacedModel(COIN_KEY,point,true).then(coin=>{
      coin.userData.automaticLoot=true;coin.userData.coinAge=0;coin.userData.coinValue=values[i];
      coin.position.y+=crateHeight;
      coin.userData.coinFlight=coinLaunch(blueprints,angle,scatter,rand);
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

function updateCoinShadow(coin){
  const data=coin.userData;
    if(data.coinShadow){
      const altitude=Math.max(0,coin.position.y-GROUND_Y);
      const size=Math.max(.015,Math.max(blueprints.coinSizeX,blueprints.coinSizeZ)/6*1.6);
      data.coinShadow.position.set(size*.35,GROUND_Y-coin.position.y+.04,size*.25);
      data.coinShadow.scale.setScalar(size*(1+Math.min(altitude,2)*.14));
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
    updateCoinShadow(coin);
    const flight=data.coinFlight;
    if(flight){
      data.coinFlight=advanceCoin(coin.position,flight,GROUND_Y,blueprints.coinBounceCount,dt);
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
          target.userData.carriedCoins+=value;
          if(target.userData.faction==="player"&&mode==="playing"&&!coop){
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
    if(!bankNearby(model,"health",candidates)&&!collectHealth(model,candidates,blueprints,onHealthRestored))continue;
    if(!model.userData.automaticLoot)save=true;
    removePickup(model);
  }
  if(save)savePlacedModels();
}
function updateShieldPickups(soldiers){
 let save=false;
 for(const model of [...placedModels]){
   if(!model.userData.shieldPickup||totalTime<(model.userData.collectAt??0))continue;
   if(!bankNearby(model,"shield",soldiers)&&!collectShield(model,soldiers,blueprints,onShieldRestored))continue;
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
  if(!storeSupply("invincible",collector))owner.invincibleUntil=totalTime+blueprints.invincibleDuration;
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
    if(!storeSupply("speed",collector)&&!applySpeedPickup(collector,playerPickupEffects,totalTime,blueprints.energyDuration))continue;
    if(!model.userData.automaticLoot)save=true;
    removePickup(model);
  }
  if(save)savePlacedModels();
}
const gratePickups=new Set([DYNAMITE_KEY,HEALTH_KEY,SHIELD_KEY,ENERGY_KEY,INVINCIBLE_KEY]);
function pickupPositions(pending){
  const positions=placedModels.filter(m=>m.userData.alive&&gratePickups.has(m.userData.placedModelKey)).map(m=>m.position);
  for(const p of pending)if(p)positions.push(p);
  return positions;
}
function occupiedGrate(point,ignore){
  const panels=liveGrates().filter(g=>onGrate([g],point));
  return !panels.length||placedModels.some(m=>m!==ignore&&m.userData.alive&&
    gratePickups.has(m.userData.placedModelKey)&&onGrate(panels,m.position));
}
function liveGrates(){
  return pickupGrates(placedModels.filter(m=>m.userData.placedModelKey===DROP_GRATE_KEY)
    .map(m=>({key:DROP_GRATE_KEY,x:m.position.x,z:m.position.z,adjustment:m.userData.adjustment})),blueprints);
}
function hasSpawnClearance(point,key,spacing,ignore,grate=false){
  const bomb=key===BOMB_KEY,health=key===HEALTH_KEY;
  const clearance=bomb?Math.max(4,blueprints.bombRadius+1):health?Math.max(4,blueprints.pickupRadius+1):4;
  const tooClose=unit=>unit.userData.alive&&unit.position.distanceToSquared(point)<clearance**2;
  if(followers.some(tooClose)||enemyUnits.some(tooClose))return false;
  if(grate&&spawnStates.some(s=>s.pendingPoint&&s.pendingPoint!==point&&s.pendingPoint.distanceToSquared(point)<(gratePickups.has(s.key)?2:8)**2))return false;
  return !placedModels.some(model=>{
    if(model===ignore||model.userData.decalMesh)return false;
    if(isGrate(model.userData.placedModelKey))return grate&&model.userData.hinge?.openingAt(point);
    if(grate&&gratePickups.has(model.userData.placedModelKey))return model.position.distanceToSquared(point)<2**2;
    const data=model.userData,otherBomb=data.placedModelKey===BOMB_KEY;
    const sameKind=bomb?otherBomb:health?data.healthPickup:data.interactable;
    const gap=Math.max(sameKind?spacing:8,bomb||otherBomb?blueprints.bombRadius+1:0);
    return model.position.distanceToSquared(point)<gap**2;
  });
}
function recycleDistantItems(){
  const bounds=campaignBounds();
  for(let i=placedModels.length-1;i>=0;i--){
    const model=placedModels[i],data=model.userData;
    if(data.fuseLeft!=null||!data.ambientSpawn||insideMap(model.position,bounds)||waveSpawnIsVisible(model.position))continue;
    if(enemyHordes.some(h=>h.objective?.source===model)||
       [...companyAnchors.values()].some(anchor=>anchor.lootTarget===model))continue;
    removePickup(model);
  }
}
function overlapsGrate(grates,point,model){
  const size=model.userData.visualSize;
  return onGrate(grates,point,size.x/2,size.z/2);
}
function findItemSpawnPoint(key,spacing,grates){
  const center=playerCenter(),bounds=campaignBounds(ITEM_MARGIN);
  const occupied=placedModels.filter(m=>m.userData.ambientSpawn).map(m=>m.position);
  for(const state of spawnStates)if(state.pendingPoint)occupied.push(state.pendingPoint);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  return chooseItemSpawn({x:center.x,y:GROUND_Y,z:center.z},bounds,Math.atan2(right.z,right.x),occupied,rand,
    point=>!waveSpawnIsVisible(point)&&!onGrate(grates,point,.8)&&hasSpawnClearance(point,key,spacing));
}
function updateItemSpawns(state,waiting){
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
  const min=key===DYNAMITE_KEY?blueprints.dynamiteDelay:delay?blueprints[delay+"DelayMin"]:lootDelayMin;
  const max=key===DYNAMITE_KEY?min:delay?blueprints[delay+"DelayMax"]:lootDelayMax;
  if(!scheduleSpawns(state,Math.max(0,count-existing),totalTime,min,max,rand)||(!gratePickups.has(key)&&totalTime<state.retryAt))return;
  if(gratePickups.has(key)){
    for(const due of state.queue){
      if(due>totalTime)break;
      queueGratePickup(waiting,state,due);
    }
    return;
  }
  return spawnItem(state);
}
function spawnItem(state){
  const {key,setting,delay}=state,count=blueprints[setting];
  const spacing=lootSpawnSpacing(Math.sqrt(mapSize*mapDepth)*TILE_SIZE,delay?count:blueprints.squareCount+blueprints.tallCount+blueprints.crateCount);
  const grates=liveGrates(),bounds=campaignBounds(ITEM_MARGIN);
  const panels=gratePickups.has(key)?reachableGrates(grates,bounds):[];
  // Retry occupied panels on the next spawn tick instead of spilling onto the floor.
  const target=panels.length&&gratePoint(panels,rand,p=>insideMap(p,bounds)&&
    hasSpawnClearance(new THREE.Vector3(p.x,GROUND_Y,p.z),key,spacing,null,true),
    pickupPositions(spawnStates.filter(s=>gratePickups.has(s.key)).map(s=>s.pendingPoint)));
  const point=target?new THREE.Vector3(target.x,GROUND_Y,target.z):panels.length?null:findItemSpawnPoint(key,spacing,grates);
  if(!point){state.retryAt=totalTime+1;return}
  state.pendingPoint=point;
  state.busy=true;
  return createPlacedModel(key,point).then(model=>{
    // Recheck positions and the requested count after the model finishes loading.
    const center=playerCenter();
    const current=placedModels.filter(other=>spawnCategory(other.userData)===key).length;
    if(current>blueprints[setting]||!insideMap(point,campaignBounds(ITEM_MARGIN))||
       (target?occupiedGrate(point,model):overlapsGrate(liveGrates(),point,model))||
       (!target&&(waveSpawnIsVisible(point)||point.distanceToSquared(center)<itemDistance(campaignBounds(ITEM_MARGIN))**2))||
       !hasSpawnClearance(point,key,spacing,model,!!target)){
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
const prepareCoinShading=coinShading(blueprints);
const coinMaterials=new WeakSet();
let coinShadowGeometry,coinShadowMaterial,loadingModels=0,completedModels=0;
function builtinTemplate(url){
  if(!builtinTemplates.has(url)){
    loadingModels++;
    builtinTemplates.set(url,gltfLoader.loadAsync(url).then(({scene})=>{
      if(url===builtinModels.get(COIN_CRATE_KEY)?.url)prepareCarton(scene);
      scene.traverse(m=>{if(m.isMesh)sharedGeometry.add(m.geometry)});
      completedModels++;
      return scene;
    }).catch(error=>{builtinTemplates.delete(url);throw error}).finally(()=>loadingModels--));
  }
  return builtinTemplates.get(url);
}
// Warm the authored coin once. Each drop gets independent transforms while
// sharing V3 geometry and materials, including the outline.
builtinTemplate(builtinModels.get(COIN_KEY).url).catch(error=>console.warn("Coin preload",error));
async function builtinInstance(url,shareCoin=false){
  const instance=(await builtinTemplate(url)).clone();
  if(shareCoin){
    instance.traverse(m=>{if(m.isMesh)coinMaterials.add(m.material)});
    return instance;
  }
  instance.traverse(m=>{
    if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(mat=>mat.clone()):m.material.clone();
  });
  return instance;
}
const bombURL=dynamite=>dynamite?"./Models/Bombs/Horde_Dynamite_V2.glb":builtinModels.get(BOMB_KEY).url;
async function syncBombSkin(model){
  const data=model.userData,skin=blueprints.bombDynamite;
  if(data.loadingSkin===skin)return;
  data.loadingSkin=skin;
  try{
    const next=await builtinInstance(bombURL(skin));
    if(!data.alive||skin!==blueprints.bombDynamite){disposePlacedVisual(next);return}
    next.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
    const previous=data.visual.children[0];
    data.visual.remove(previous);
    disposePlacedVisual(previous);
    data.visual.add(next);
    data.bombSkin=skin;
    data.fuseVisual=null;
    data.transformSignature=null;
    applyBlueprintSettings(model);
    updateFuse(data,blueprints,reducedMotion);
  }catch(error){console.warn("Bomb appearance could not load",error)}
  finally{delete data.loadingSkin}
}
async function createPlacedModel(modelKey,point,drop=false){
  const preview=homePreview;
  let result;
  const builtin=builtinModels.get(modelKey),bombSkin=blueprints.bombDynamite;
  if(modelKey===DECAL)result={scene:decalMesh()};
  else if(modelKey===STRAIGHT_GRATE_KEY||modelKey===DROP_GRATE_KEY||modelKey===FIXED_GRATE_KEY)result=straightGrate(blueprints,modelKey===DROP_GRATE_KEY,modelKey===FIXED_GRATE_KEY);
  else if(builtin)result={scene:await builtinInstance(modelKey===BOMB_KEY?bombURL(bombSkin):builtin.url,drop&&modelKey===COIN_KEY)};
  else if(modelKey.startsWith("imported:")){
    const model=importedModels.get(modelKey.slice(9));
    if(!model)throw new Error("The imported model is no longer in the library.");
    result=await gltfLoader.parseAsync(await model.file.arrayBuffer(),"");
  }else throw new Error("Model not found.");
  if(preview!==homePreview)throw new DOMException("Preview ended","AbortError");
  const content=result.scene,group=new THREE.Group();
  if(modelKey===COIN_KEY||modelKey===COIN_CRATE_KEY)prepareCoinShading(content);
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
  content.traverse(child=>{if(child.isMesh){child.castShadow=!drop;child.receiveShadow=true}});
  const visual=new THREE.Group(),bounceGroup=new THREE.Group();
  visual.add(content);bounceGroup.add(visual);group.add(bounceGroup);
  group.position.set(point.x,GROUND_Y,point.z);
  Object.assign(group.userData,{placedModelKey:modelKey,visual,bounceGroup,visualSize:bounds.getSize(new THREE.Vector3())});
  if(modelKey===DECAL){
    content.castShadow=content.receiveShadow=false;
    group.userData.decalMesh=content;
    group.userData.adjustment={decal:{kind:"number",text:"01",size:2,color:"#fff5da"}};
    applyBlueprintSettings(group);
  }
  if(isGrate(modelKey)){
    if(modelKey===HINGED_KEY||modelKey===DROP_GRATE_KEY||modelKey===FIXED_GRATE_KEY)group.userData.hinge=hingedGrate(group,content,modelKey!==HINGED_KEY);
    if(modelKey!==HINGED_KEY)group.userData.updateGrate=result.updateGrate??squareGrateParts(content);
    group.userData.tintGrate=result.tintGrate;
    group.userData.grateMaterials=[];
    content.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.castShadow=false;
      const material=mesh.material;
      if(material.name.startsWith("Ochre"))return;
      material.metalness=GRATE_METALNESS;material.roughness=GRATE_ROUGHNESS;
      group.userData.grateMaterials.push(material);
    });
    applyBlueprintSettings(group);
  }
  if(modelKey===COIN_KEY){const node=content.children[0];if(node){group.userData.coinThicknessNode=node;group.userData.coinThicknessBase=node.scale.y}}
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
    Object.assign(group.userData,{bombSkin,bombRing:ring,blastRing:blast,detectionPulse,alive:true});
    applyBlueprintSettings(group);
  }
  if(modelKey===COIN_KEY){
    Object.assign(group.userData,{coinPickup:true,alive:true,coinAge:0});
    applyBlueprintSettings(group);
    if(drop){
      if(!coinShadowGeometry){
        const points=[0,0,0],colors=[0,0,0,.54];
        for(let i=0;i<=20;i++){const a=i*Math.PI*2/20;points.push(Math.cos(a),0,Math.sin(a));colors.push(0,0,0,0)}
        const indices=[];for(let i=1;i<=20;i++)indices.push(0,i,i+1);
        coinShadowGeometry=new THREE.BufferGeometry();
        coinShadowGeometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
        coinShadowGeometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,4));
        coinShadowGeometry.setIndex(indices);sharedGeometry.add(coinShadowGeometry);
        coinShadowMaterial=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
      }
      const shadow=new THREE.Mesh(coinShadowGeometry,coinShadowMaterial);
      shadow.position.set(blueprints.coinSizeX/6*.4,.04,blueprints.coinSizeZ/6*.3);
      shadow.scale.setScalar(Math.max(.015,Math.max(blueprints.coinSizeX,blueprints.coinSizeZ)/6*.85));
      shadow.raycast=()=>{};shadow.renderOrder=1;group.add(shadow);group.userData.coinShadow=shadow;
    }
  }
  if(modelKey===REFILL_KEY){
    const feather=content.getObjectByName("Pickup_Feathers_Left").material;
    feather.emissive.setHex(0xff2435);
    content.getObjectByName("Pickup_Feathers_Right").material.emissive.setHex(0xff2435);
    const daggerPickup=daggerTemplate.clone();
    styleDaggerGripColours(daggerPickup,weaponSettings(blueprints,"dagger"));
    // The refill uses the same decorative prop as the selected weapon.
    daggerPickup.scale.setScalar(.85);daggerPickup.position.y=.25;
    daggerPickup.visible=false;daggerPickup.traverse(child=>child.raycast=()=>{});
    content.parent.add(daggerPickup);
    Object.assign(group.userData,{alive:true,refillPickup:true,refillArrow:content,refillDagger:daggerPickup,feathers:[feather,content.getObjectByName("Pickup_Feathers_Right").material]});
  }
  if(modelKey===DYNAMITE_KEY){Object.assign(group.userData,{alive:true,dynamitePickup:true});applyBlueprintSettings(group)}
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
      if(mesh.userData.crateCoins)return;
      if(!mesh.isMesh)return;
      const source=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      const cloned=source.map(material=>material.clone());
      mesh.material=Array.isArray(mesh.material)?cloned:cloned[0];
      for(const material of cloned)entries.push({material,color:material.color?.clone(),emissive:material.emissive?.clone(),intensity:material.emissiveIntensity??1});
    });
    group.userData.clickEffectMaterials=entries;
    group.userData.clickEffectPrefix=modelKey===SQUARE_KEY?"square":modelKey===TALL_KEY?"tall":modelKey===CRATE_KEY?"crate":"original";
    if(modelKey!==COIN_CRATE_KEY)prepareBodyGradient(content,bodyGradientUniforms[group.userData.clickEffectPrefix],null);
    const size=bounds.getSize(new THREE.Vector3());
    group.userData.obstacle={halfX:size.x/2,halfZ:size.z/2,height:size.y};
    group.userData.interactable=true;group.userData.alive=true;group.userData.faction="loot";group.userData.hordeColor=0xd5a14a;group.userData.hp=group.userData.maxHp=boxHealth(modelKey);
    makeActorHealthWidget(group,false);
    if(modelKey===COIN_CRATE_KEY){
      group.remove(group.userData.healthWidget);
      group.userData.cartonBody=content.getObjectByName("Cardboard_Body");
      group.userData.crateBatches=content.children.filter(m=>m.userData.crateCoins);
    }
    group.userData.healthWidget.position.y=size.y+.2;group.userData.healthBarSizeKey=modelKey===TALL_KEY?"tallHealthBarSize":"squareHealthBarSize";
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
  return placedModels.filter(model=>!model.userData.automaticLoot).map(model=>({key:model.userData.placedModelKey,jointEdited:model.userData.placedModelKey===FIXED_GRATE_KEY?true:undefined,adjustment:model.userData.adjustment,x:model.position.x,z:model.position.z,hp:model.userData.interactable?model.userData.hp:undefined,maxHp:model.userData.interactable?model.userData.maxHp:undefined})).map(record=>({...record,file:importedModels.get(record.key.slice(9))?.name}));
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
  if(homePreview||careerTwo||(careerOne&&mode!=="editor"))return;
  // Pickup and destruction events in a public game must not edit a private draft.
  if((release.version||source==="published") && mode!=="editor")return;
  if(!lootModelsReady||missingPlacements)return;
  try{localStorage.setItem("crownwake.placedModels",JSON.stringify(placedRecords()))}
  catch{$("model-import-status").textContent="The model was placed, but its position could not be saved."}
}
async function restorePlacedModels(){
  const preview=homePreview;
  let records;try{records=localLevel.models?JSON.parse(localLevel.models):(bundledLevel?.models??[])}catch{return}
  if(!Array.isArray(records))return;
  // Local drafts can bypass the Career layout loader. Repair tiny saved
  // seams on a working copy without overwriting the source or snapping islands.
  if(!careerTwo&&!preview){
    const models=records.filter(record=>record&&isGrate(record.key)).map(record=>({...record,jointEdited:true}));
    closeWalkwayGaps({models,settings:blueprints});
    let i=0;
    records=records.map(record=>record&&isGrate(record.key)?models[i++]:record);
  }
  for(const record of records){
    if(obsoleteGrate(record?.key))continue;
    if(typeof record?.key!=="string"||!Number.isFinite(record.x)||!Number.isFinite(record.z))continue;
    if(Number.isFinite(record.hp)&&record.hp<=0)continue;
    try{
      await resolveCustomModels([record]);
      if(preview!==homePreview)return;
      const model=await createPlacedModel(record.key,record);
      if(record.adjustment){model.userData.adjustment=readAdjustment(record.adjustment);applyBlueprintSettings(model)}
      if(mode!=="title"&&(model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.dynamitePickup||model.userData.refillPickup||model.userData.energyPickup))queueLootIndicator(model);
      if(model.userData.interactable&&Number.isFinite(record.hp)){
        const previousMax=Number.isFinite(record.maxHp)&&record.maxHp>0?record.maxHp:BOX_MAX_HEALTH;
        model.userData.hp=Math.min(model.userData.maxHp,record.hp/previousMax*model.userData.maxHp);
        const widget=model.userData.healthWidget;widget.userData.current=model.userData.hp;widget.userData.lagHealth=model.userData.hp;widget.visible=widget.userData.alwaysVisible||model.userData.hp<model.userData.maxHp;
      }
    }catch(error){if(preview!==homePreview)return;if(!preview)missingPlacements++;console.warn("Could not restore placed model",error)}
  }
}
canvas.addEventListener("dragover",event=>{if(mode==="editor"){event.preventDefault();event.dataTransfer.dropEffect="copy"}});
canvas.addEventListener("drop",async event=>{
  if(mode!=="editor")return;
  event.preventDefault();const key=event.dataTransfer.getData("text/plain"),point=editorGroundPoint(event);
  if(!point||!(builtinModels.has(key)||key.startsWith("imported:")))return;
  try{const model=await createPlacedModel(key,point);
    if(key===DROP_GRATE_KEY){
      model.userData.adjustment={boxSnap:true,openings:2,openingSeed:1+Math.floor(Math.random()*0x7fffffff)};
      applyBlueprintSettings(model);
    }else if(key===FIXED_GRATE_KEY){model.userData.adjustment={boxSnap:true};applyBlueprintSettings(model)}
    snapNewGrate(model);
    if(model.userData.interactable||model.userData.healthPickup)queueLootIndicator(model);savePlacedModels()}
  catch(error){$("model-import-status").textContent=error.message||"Could not place this model."}
});
const removePlacement=$("remove-placement");
function captureGrateStretch(model){
  const models=panels(),before=models.map(gratePanel),index=models.indexOf(model);
  if(index<0||!grateJoints(before)[index].sides.some(Boolean))return;
  return ()=>{
    if(models.some(m=>!placedModels.includes(m)))return;
    // Stretch moves the centre to pin one end. Rebuild from the original
    // contact graph so the far end keeps its neighbours, too.
    if(before[index].shaft)Object.assign(model.position,{x:before[index].x,z:before[index].z});
    rejoinGrates(models,before);
  };
}
const gizmo=createPlacementGizmo($("placement-gizmo"),canvas,camera,applyBlueprintSettings,savePlacedModels,scaleLocked,captureGrateStretch);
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
const grateDialog=$("grate-instance"),autoGrate=$("grate-auto"),grateCount=$("grate-count");
const grateDimensions=[$("grate-columns"),$("grate-rows")];
function syncGrateProperties(){
  const d=selectedPlacement.userData,walkway=d.placedModelKey===FIXED_GRATE_KEY;
  const shaft=!!d.adjustment?.gemShaft;
  $("grate-heading").textContent=shaft?"Main gem grate":walkway?"Walkway grate":"Square drop grate";
  grateDimensions.forEach((input,i)=>{
    input.min=Math.ceil(grateCells.min/d.grateBoxUnits);
    input.max=Math.floor(grateCells.max/d.grateBoxUnits);
    input.value=i?d.boxRows:d.boxColumns;
    $(input.id+"-value").textContent=input.value;
  });
  $("grate-auto-row").hidden=walkway||shaft;
  $("grate-protected").hidden=!shaft;
  autoGrate.checked=!walkway&&!shaft&&d.adjustment?.openings===undefined;
  grateCount.min=walkway||shaft?0:1;
  grateCount.max=d.maxOpenings;
  grateCount.value=d.openingCount;
  grateCount.disabled=autoGrate.checked||!d.maxOpenings;
  $("grate-number").textContent=d.openingCount+" / "+d.maxOpenings;
  $("grate-randomise").disabled=!d.openingCount||d.openingCount===d.maxOpenings;
  $("grate-inherited").textContent=d.boxColumns+" × "+d.boxRows+" boxes · Edges "+blueprints.grateBoxEdgeThickness+"× · Frame "+blueprints.grateFrameWidth+" · Grid "+blueprints.grateCellSize+"×";
}
$("grate-properties").onclick=()=>{
  if(!isGrate(selectedPlacement?.userData.placedModelKey))return;
  syncGrateProperties();
  grateDialog.showModal();
};
for(const input of grateDimensions)input.oninput=()=>{
  const models=panels(),before=models.map(gratePanel);
  const d=selectedPlacement.userData;
  const cells=grateDimensions.map(field=>field.valueAsNumber*d.grateBoxUnits);
  d.adjustment={...d.adjustment,cells,boxSnap:true,scale:[1,d.adjustment?.scale?.[1]??1,1]};
  clearGrateLayoutReference(d.adjustment);
  if(d.placedModelKey===DROP_GRATE_KEY)d.adjustment.cellReferenceSize=blueprints.grateSize;
  applyBlueprintSettings(selectedPlacement);
  rejoinGrates(models,before);
  syncGrateProperties();
};
autoGrate.onchange=grateCount.oninput=()=>{
  const d=selectedPlacement.userData;
  d.adjustment??={};
  if(autoGrate.checked){
    delete d.adjustment.openings;
    if(!Object.keys(d.adjustment).length)delete d.adjustment;
  }
  else d.adjustment.openings=Number(grateCount.value);
  applyBlueprintSettings(selectedPlacement);
  syncGrateProperties();
};
$("grate-randomise").onclick=()=>{
  const d=selectedPlacement.userData,previous=d.openingLayout;
  d.adjustment??={};
  for(let attempt=0;attempt<12&&d.openingLayout===previous;attempt++){
    d.adjustment.openingSeed=1+Math.floor(Math.random()*0x7fffffff);
    applyBlueprintSettings(selectedPlacement);
  }
  syncGrateProperties();
};
grateDialog.onkeydown=event=>event.stopPropagation();
grateDialog.onclose=()=>savePlacedModels();
function selectPlacement(model){
  if(grateDialog.open)grateDialog.close();
  $("grate-properties").hidden=!isGrate(model?.userData.placedModelKey);
  selectedPlacement=model?.userData.automaticLoot?null:model;

  if(selectedPlacement){
    // Edit the saved pose, independent of playback.
    const pivot=selectedPlacement.userData.bounceGroup;
    pivot.rotation.y=0;pivot.scale.y=1;pivot.position.y=0;selectedPlacement.userData.bobPhase=0;
  }
  syncScaleLocks();
  $("placement-lock").hidden=!!selectedPlacement?.userData.updateGrate;
  gizmo.select(selectedPlacement);
}
function snapFloor(p){snapDecal(p,floorCellSize*blueprints.gridScale)}
const duplicatePlacement=$("duplicate-placement");
function duplicatePoint(model){
  const {visualSize:size}=model.userData;
  const panel=$("editor-panel").getBoundingClientRect();
  const bounds=campaignBounds();
  let best,score=-Infinity;
  for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const point=model.position.clone();
    point.x+=x*Math.max(floorCellSize,size.x+.15);
    point.z+=z*Math.max(floorCellSize,size.z+.15);
    const screen=point.clone().project(camera);
    const covered=panel.left<(screen.x+1)*viewWidth/2&&panel.top<(1-screen.y)*viewHeight/2;
    const occupied=placedModels.some(other=>other!==model&&
      Math.abs(other.position.x-point.x)<(size.x+other.userData.visualSize.x)/2&&
      Math.abs(other.position.z-point.z)<(size.z+other.userData.visualSize.z)/2);
    const value=(insideMap(point,bounds)?8:0)+(Math.abs(screen.x)<.95&&Math.abs(screen.y)<.93&&!covered?4:0)
      +(occupied?0:2)-Math.hypot(screen.x,screen.y)*.1;
    if(value>score){best=point;score=value}
  }
  return best;
}
duplicatePlacement.onclick=async()=>{
  if(mode!=="editor"||!selectedPlacement||editorDrag||gizmo.dragging||duplicatePlacement.disabled)return;
  const original=selectedPlacement;
  const {placedModelKey,adjustment}=original.userData;
  duplicatePlacement.disabled=true;
  try{
    // Recreate independent materials and gameplay state, copying only the saved pose.
    const copy=await createPlacedModel(placedModelKey,duplicatePoint(original));
    if(mode!=="editor"||!placedModels.includes(original)){removePickup(copy);return}
    if(adjustment)copy.userData.adjustment=structuredClone(adjustment);
    if(copy.userData.decalMesh)snapFloor(copy.position);
    applyBlueprintSettings(copy);
    snapNewGrate(copy);
    if(copy.userData.interactable||copy.userData.healthPickup)queueLootIndicator(copy);
    if(selectedPlacement===original)selectPlacement(copy);
    savePlacedModels();
    updateFloorTiles();
  }catch(error){
    $("model-import-status").textContent=error.message||"Could not duplicate this item.";
  }finally{duplicatePlacement.disabled=false}
};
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
function updateEditorCameraRange(){
  if(mode!=="editor"||!editorCamera)return;
  camera.far=Math.max(editorCamera.farAtOpen,camera.position.distanceTo(editorCamera.focus)*2.5);
  camera.updateProjectionMatrix();
  syncEditorZoomControl();
}
function syncEditorZoomControl(){
  if(mode!=="editor"||!editorCamera)return;
  const input=$("editor-overview-zoom"),distance=camera.position.distanceTo(editorCamera.focus);
  const value=editorSliderValue(distance,editorZoomLimit(campaignBounds(),camera));
  input.value=String(Math.round(value*10)/10);
  const percent=Math.round(editorCamera.distanceAtOpen/distance*100)+"%";
  $("editor-overview-zoom-value").textContent=percent;
  input.setAttribute("aria-valuetext",percent+(value<=.05?", full map":value>=99.95?", close-up":""));
}
function setEditorZoomDistance(distance,centerMap=false){
  if(mode!=="editor"||!editorCamera||gizmo.dragging||editorDrag)return;
  const offset=camera.position.clone().sub(editorCamera.focus);
  offset.setLength(THREE.MathUtils.clamp(distance,EDITOR_MIN_DISTANCE,editorZoomLimit(campaignBounds(),camera)));
  if(centerMap)editorCamera.focus.set(arenaOrigin.x,GROUND_Y,arenaOrigin.z);
  camera.position.copy(editorCamera.focus).add(offset);
  updateEditorCameraRange();
  camera.updateMatrixWorld(true);
  updateFloorTiles();
}
$("editor-overview-zoom").oninput=event=>{
  const value=event.target.valueAsNumber;
  // At the full-map end, replace Frame map's centering behavior.
  setEditorZoomDistance(editorSliderDistance(value,editorZoomLimit(campaignBounds(),camera)),value===0);
};
function zoomBattlefield(factor){
  if(mode==="editor"){
    if(gizmo.dragging || editorDrag)return;
    setEditorZoomDistance(camera.position.distanceTo(editorCamera.focus)/factor);
    return;
  }else if(mode==="playing" || mode==="paused"){
    const orientation=cameraOrientation();
    playMagnification[orientation]=THREE.MathUtils.clamp(playMagnification[orientation]*factor,.75,2.75);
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
  // Allow selection through open cells in the editor, without a backing mesh.
  const placedHit=raycaster.intersectObjects(placedModels,true)[0]??placedModels.findLast(model=>{
    if(!isGrate(model.userData.placedModelKey))return false;
    const local=model.userData.visual.worldToLocal(point.clone());
    const [dx,dz]=model.userData.grateExtension??[0,0];
    return Math.abs(local.x)<=GRATE_HALF+dx&&Math.abs(local.z)<=GRATE_HALF+dz;
  });
  if(placedHit){
    let placed=placedHit.object??placedHit;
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
    if(isGrate(editorDrag.placed.userData.placedModelKey))invalidateGrates();
    if(editorDrag.placed.userData.hinge){editorDrag.placed.userData.hinge.align();obstacleRevision++}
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
    const enemy=pickSoldierAtPointer(viewport.getBoundingClientRect(),event.pointerType);
    if(arrowMode)shootTile(destination);
    else if(enemy&&enemy.userData.faction!=="player")directAttack(enemy.userData.horde,selectedCompanyId);
    else if(destination)moveToGround(destination);
  }
  if(editorDrag.placed){
    if(editorDrag.moved){
      if(editorDrag.placed.userData.decalMesh)snapFloor(editorDrag.placed.position);
      if(event.type==="pointerup")snapNewGrate(editorDrag.placed);
      savePlacedModels();
    }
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
  // Trackpad pinch generates Ctrl+wheel. Only consume it on the editor canvas.
  if((event.ctrlKey&&mode!=="editor") || event.metaKey || !["playing","paused","editor"].includes(mode))return;
  event.preventDefault();
  const units=event.deltaMode===1?16:event.deltaMode===2?viewHeight:1;
  zoomBattlefield(Math.exp(-event.deltaY*units*.001));
},{passive:false});
canvas.addEventListener("pointermove",event=>{
  if(event.pointerType==="touch"){aimPointer=null;return}
  aimPointer={clientX:event.clientX,clientY:event.clientY};
  if(arrowMode){
    setHoveredLoot(null);setHoveredEnemy(null);
  }else hoverTacticalGrid(event);
});
canvas.addEventListener("pointerleave",()=>{aimPointer=null;setHoveredLoot(null);setHoveredEnemy(null)});
const actionIcons={
  showHud:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  hideHud:'<path d="M3 3l18 18M9 5a10 10 0 0 1 3-.5Q18 4.5 22 12l-3 4M6 6.5Q3.5 8.5 2 12q5 10 14 6.5M10 10a3 3 0 0 0 4 4"/>',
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
function showHudIcons(visible){
  $("hud").classList.toggle("icons-hidden",!visible);
  $("hud-toggle").setAttribute("aria-expanded",String(visible));
  setActionIcon("hud-toggle",visible?"hideHud":"showHud",visible?"Hide HUD icons":"Show HUD icons");
}
$("hud-toggle").onclick=()=>showHudIcons($("hud").classList.contains("icons-hidden"));
showHudIcons(true);
if(window.ResizeObserver){
  new ResizeObserver(([entry])=>{
    $("hud").classList.toggle("actions-wrapped",entry.contentRect.height>70);
    $("hud").style.setProperty("--hud-actions-width",entry.contentRect.width+"px");
  }).observe($("game-actions"));
}
setActionIcon("game-home","home","Back to Home");
setActionIcon("restart","restart","Restart game");
setActionIcon("editor-open","editor","Open editor");
setActionIcon("home-editor","editor","Open editor");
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
addEventListener("keydown",e=>{if(editingHome&&e.code==="Escape"&&mode==="title"){closeEditor();return}if(mode==="title"||coop)return;if(e.code==="Space"&&mode!=="editor"){e.preventDefault();mode==="map"?closeMap():mode==="playing"&&openMap()}if(e.code==="Escape"){if(gizmo.dragging)gizmo.cancel();else if(mode==="editor")closeEditor();else if(mode==="paused")togglePause(false);else if(selectedCompanyId!==null)clearTacticalSelection();else if(mode==="map")closeMap();else if(mode==="companies")closeCompanies()}});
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
  $("editor-multiplayer-horde-count").value=blueprints.multiplayerHordeCount;
  $("editor-multiplayer-horde-count-value").textContent=blueprints.multiplayerHordeCount;
  $("editor-round-seconds").value=blueprints.roundSeconds;
  $("editor-round-seconds-value").textContent=formatTime(blueprints.roundSeconds);
}
heroSelect.onchange=refreshHeroControls;
$("editor-multiplayer-horde-count").oninput=event=>{blueprints.multiplayerHordeCount=event.target.valueAsNumber;refreshEditor()};
$("editor-round-seconds").oninput=event=>{
  blueprints.roundSeconds=event.target.valueAsNumber;
  refreshHeroControls();
};
const backdropInputs=document.querySelectorAll("#editor-backdrop [data-home], #editor-homeWait");
function refreshBackdrop(){
  for(const input of backdropInputs){
    input.value=blueprints[input.dataset.home];
    $(input.id+"-value").textContent=input.value+input.dataset.unit;
  }
  const style=$("title-screen").style;
  style.setProperty("--header-brush",blueprints.homeHeader/100);
  style.setProperty("--side-brush",blueprints.homeSide/100);
}
for(const input of backdropInputs)input.oninput=()=>{
  const key=input.dataset.home;
  blueprints[key]=input.valueAsNumber;
  if(key==="homeDelayMin")blueprints.homeDelayMax=Math.max(blueprints.homeDelayMin,blueprints.homeDelayMax);
  if(key==="homeDelayMax")blueprints.homeDelayMin=Math.min(blueprints.homeDelayMin,blueprints.homeDelayMax);
  refreshBackdrop();
  if(editingHome&&homePreview&&key==="homeZoom"){
    camera.position.copy(homePreview.cameraPosition).sub(gameplayCameraFocus)
      .multiplyScalar(100/blueprints.homeZoom).add(gameplayCameraFocus);
    camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
    camera.updateMatrixWorld(true);
    updateFloorTiles();
  }
};
for(const input of backdropInputs)input.onchange=()=>{
  if(editingHome&&homePreview&&["homeWaveSize","homePickups","homeBoxes","homeRadius"].includes(input.dataset.home))endHomePreview();
};
const paletteCache=new WeakMap();
const savedColours=savedColourLibrary();
function refreshEditor(preserveGrateLayout=false){
  paintInventory();
  syncEditorZoomControl();
  refreshWrap();
  $("editor-dust-enabled").checked=blueprints.dustEnabled;
  $("editor-grate-corner-marks").checked=blueprints.grateCornerMarks!==false;
  $("editor-grate-seamless").checked=blueprints.grateSeamless!==false;
  applyLighting();
  refreshBackdrop();
  const daggerAppearance=weaponSettings(blueprints,"dagger");
  styleDaggerGripColours(daggerTemplate,daggerAppearance);
  for(const model of placedModels)if(model.userData.refillDagger)styleDaggerGripColours(model.userData.refillDagger,daggerAppearance);
  for(const {mesh} of arrowProjectiles)sizeArrow(mesh);
  for(const {mesh,age} of embeddedArrows){sizeArrow(mesh);poseImpact(mesh,age)}
  refreshHeroControls();
  // Preserve existing saved levels until the user explicitly changes the floor.
  const styles=$("floor-style");
  const legacy=styles.querySelector("[disabled]");
  if(blueprints.pavingStyle>=2)legacy?.remove();
  else if(!legacy){
    const saved=new Option("Saved legacy floor","legacy");
    saved.disabled=true;
    styles.prepend(saved);
  }
  styles.value=blueprints.pavingStyle>=2?String(blueprints.pavingStyle):"legacy";
  $("hex-composition").hidden=blueprints.pavingStyle<3;
  $("octagon-composition").hidden=blueprints.pavingStyle!==4;
  const concrete=blueprints.pavingStyle===7;
  $("slab-composition").hidden=!concrete&&blueprints.pavingStyle!==2;
  $("editor-paving-mix").max=concrete?"200":"100";
  $("mix-title").textContent=concrete?"Shade mix":"Slab mix";
  $("slab-direction").hidden=concrete;
  $("concrete-help").hidden=!concrete;
  $("concrete-palette").hidden=!concrete;
  if(concrete){
    const current=blueprints.pavingGrey===gridDefaults.pavingGrey?concreteFinish.pavingGrey:blueprints.pavingGrey;
    $("concrete-shade-name").textContent="Custom";
    for(const button of $("concrete-shades").children){
      const selected=Number(button.dataset.color)===current;
      button.setAttribute("aria-pressed",String(selected));
      if(selected)$("concrete-shade-name").textContent=button.dataset.name;
    }
  }
  $("editor-grid-lines").checked=blueprints.showGridLines;
  const texture=gridGroundMaterial.map;
  if(texture.image.dataset.palette!==gridPalette()){
    if(texture.image.width!==(blueprints.pavingStyle?1024:512))texture.dispose();
    paintGrid(texture.image);
    texture.needsUpdate=true;
  }
  for(const group of document.querySelectorAll("[data-floor-key],[data-feather-key]")){
    const current=blueprints[paletteKey(group)];
    syncColourSelection(group,current);
    group.previousElementSibling.querySelector("output").textContent=group.dataset.featherKey==="shaftTint"&&!group.hasAttribute("data-dagger-palette")&&current===arrowDefaults.shaftTint?"Original":colourHex(current);
  }
  for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
    const preview=enColourSlotPreview?.horde===i?enColourSlotPreview:null;
    const value=preview?(part==="primary"?preview.primary:preview.secondary):blueprints["enHorde"+i+(part==="primary"?"Color":"SecondaryColor")];
    const current=$("en-horde-"+part+"-current-"+i),hex="#"+value.toString(16).padStart(6,"0").toUpperCase();
    current.querySelector(".current-colour-swatch").style.backgroundColor=hex;current.querySelector("output").textContent=hex;
    syncColourSelection($("en-horde-"+part+"-colors-"+i),value);
  }
  for(const sync of trailControls)sync();
  for(const sync of visionControls)sync();
  for(const side of ["ch","en"])$("editor-"+side+"-permanent-outline").checked=blueprints[side+"PermanentOutline"];
  for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
    const key="chHorde"+i+(part==="primary"?"Color":"SecondaryColor");
    const preview=colourSlotPreview?.horde===i?colourSlotPreview:null;
    const value=preview?(part==="primary"?preview.primary:preview.secondary):blueprints[key];
    const current=$("ch-horde-"+part+"-current-"+i),hex="#"+value.toString(16).padStart(6,"0").toUpperCase();
    current.querySelector(".current-colour-swatch").style.backgroundColor=hex;
    current.querySelector("output").textContent=hex;
    syncColourSelection($("ch-horde-"+part+"-colors-"+i),value);
  }
  for(const side of ["health","shield"])syncColourSelection($("editor-"+side+"-liquid-colors"),blueprints[side+"LiquidColor"]);
  for(const side of ["ch","en"])for(const kind of ["Health","Shield"]){
    syncColourSelection($("editor-"+side+"-"+kind.toLowerCase()+"-colors"),blueprints[side+kind+"Color"]);
  }
  for(const side of Object.keys(bodyGradientUniforms)){const value=blueprints[side+"BodyGradient"];$("editor-"+side+"-body-gradient").value=value;$("editor-"+side+"-body-gradient-value").textContent=value+"%";}
  for(const group of document.querySelectorAll("[data-body-effect]")){
    const prefix=group.dataset.bodyEffect;
    for(const property of ["Intensity","Glow","Duration"]){const key=prefix+"Body"+property;const input=group.querySelector("input[data-body-property="+property+"]");if(input){input.value=blueprints[key];input.previousElementSibling.querySelector("output").textContent=blueprints[key].toFixed(2)}}
    syncColourSelection(group.querySelector(".body-color-slots"),blueprints[prefix+"BodyColor"]);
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
  for(const [id,key] of [["ch-roam","showChRoamRing"],["en-roam","showEnRoamRing"],["attack","showAttackRing"],["detection","showDetectionRing"],["no-fire","showNoFireRing"],["evade","showEvadeRing"]])$("editor-show-"+id+"-ring").checked=ringVisibility[key];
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
  for(const orientation of ["landscape","portrait"]){
    const id="editor-camera-offset-"+orientation;
    $(id).value=levelOffset[orientation];
    $(id+"-value").textContent=Math.round(levelOffset[orientation]*100)+"%";
  }
  for(const [field,value] of [["distance",chChargeDistance],["delay",chChargeDelay],["speed",chChargeSpeed]]){$("editor-ch-charge-"+field).value=value;$("editor-ch-charge-"+field+"-value").textContent=value}
  $("editor-en-disengage").value=enDisengagePercent;
  $("editor-en-disengage-value").textContent=enDisengagePercent+"%";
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
  const skin=blueprints.bombDynamite?"dynamite":"round";
  if($("editor-bomb-model").dataset.skin!==skin){
    $("editor-bomb-model").dataset.skin=skin;
    $("editor-bomb-model").value=skin;
    for(const card of document.querySelectorAll('[data-model-key="builtin:bomb"]')){
      card.querySelector("strong").textContent=blueprints.bombDynamite?"Horde Dynamite V2":"Horde Bomb V5";
      card.querySelector("a[download]").setAttribute("href",bombURL(blueprints.bombDynamite));
    }
  }
  $("editor-bomb-fuse-enabled").checked=blueprints.bombFuseEnabled;
  $("editor-bomb-debug-rings").checked=blueprints.bombDebugRings;
  $("editor-coin-animation").checked=blueprints.coinAnimation;
  $("editor-coin-animation-fields").disabled=!blueprints.coinAnimation;
  $("editor-bomb-blast-radius").min=blueprints.bombRadius;
  $("editor-feather-rows").value=blueprints.featherRows;
  const weaponEditor=editWeaponSettings();
  $("editor-weapon-library").value=activeWeapon();
  $("editor-dagger-range-row").hidden=activeWeapon()!=="dagger";
  $("editor-arrow-no-fire-size").min=activeWeapon()==="dagger"?"0":"2";
  $("editor-arrows-refill-amount").value=weaponEditor.arrowsPerPickup;
  $("editor-arrows-refill-amount-value").textContent=weaponEditor.arrowsPerPickup;
  updateWeaponEditorLabels(activeWeapon());
  for(const [id,key] of targetSwitches)$("editor-arrow-target-"+id).checked=blueprints[editWeaponKey(key)];
  $("editor-arrow-target-grid-width").disabled=!weaponEditor.arrowTargetGridVisible;
  $("editor-arrow-target-grid-size").disabled=!weaponEditor.arrowTargetGridVisible;
  $("editor-arrow-aim-grid-size").disabled=$("editor-arrow-aim-grid-width").disabled=!weaponEditor.arrowAimGridVisible;
  $("editor-arrow-target-ring-width").disabled=!weaponEditor.arrowTargetRingVisible;
  $("editor-arrow-trail-visible").checked=weaponEditor.arrowTrailVisible;
  $("editor-arrow-grid-visible").checked=weaponEditor.arrowGridVisible;
  $("editor-arrow-grid-width").disabled=!weaponEditor.arrowGridVisible;
  $("editor-arrow-grid-size").disabled=!weaponEditor.arrowGridVisible;
  $("editor-arrow-ring-visible").checked=weaponEditor.arrowRingVisible;
  $("editor-arrow-ring-width").disabled=!weaponEditor.arrowRingVisible;
  $("editor-arrow-size-lock").checked=weaponEditor.consistentArrowSize;
  $("editor-arrow-curve").value=weaponEditor.arrowCurve;
  $("editor-arrow-strength").disabled=weaponEditor.arrowCurve===0;
  $("editor-cartonLeaning").checked=!!blueprints.cartonLeaning;
  $("editor-cartonClickEnabled").checked=!!blueprints.cartonClickEnabled;
  $("editor-cartonClickColor").value="#"+blueprints.cartonClickColor.toString(16).padStart(6,"0");
  $("editor-cartonDamageEnabled").checked=!!blueprints.cartonDamageEnabled;
  $("editor-cartonDamageColor").value="#"+blueprints.cartonDamageColor.toString(16).padStart(6,"0");
  for(const [id,key,suffix] of blueprintFields){
    const value=blueprints[id==="refill-amount"?key:editWeaponKey(key)];
    $("editor-"+id).value=value;
    $("editor-"+id+"-value").textContent=key==="arrowNoFireSize"?value+" tiles":Number(value.toFixed(key.startsWith("arrowAim")||key.endsWith("GridWidth")?3:2))+suffix;
  }
  $("editor-arrows-refill-amount").value=weaponEditor.arrowsPerPickup;
  $("editor-arrows-refill-amount-value").textContent=weaponEditor.arrowsPerPickup;
  for(const type of ["health","bomb","energy","refill"]){
    const min=blueprints[type+"DelayMin"],max=blueprints[type+"DelayMax"],id="editor-"+type+"-delay-";
    $(id+"min").value=min;$(id+"max").value=max;
    $(id+"value").textContent=min+"–"+max+" s";
    $(id+"range").style.setProperty("--from",min/60*100+"%");
    $(id+"range").style.setProperty("--to",max/60*100+"%");
  }
  const connectedGrates=panels(),previousPanels=connectedGrates.map(gratePanel);
  for(const model of placedModels){applyBlueprintSettings(model);if(model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup)applyLiquidSettings(model)}
  const newPanels=connectedGrates.map(gratePanel);
  if(preserveGrateLayout===true){invalidateGrates();syncGrateJoints()}else if(newPanels.some((p,i)=>Math.abs(p.hx-previousPanels[i].hx)+Math.abs(p.hz-previousPanels[i].hz)>1e-8)){
    rejoinGrates(connectedGrates,previousPanels);
  }
  updateBlueprintAnimations(0);
  $("editor-map-size").value=mapSize;$("editor-map-depth").value=mapDepth;
  $("editor-show-map-boundary").checked=editorCamera?.showBoundary===true;
  $("editor-show-map-boundary").disabled=editingHome;
  $("editor-map-size-value").textContent=mapSize+" × "+mapDepth;
  for(const [name,value] of [["horde-count",hordeCount],["spawn-separation",spawnSeparation],["en-roam-interval",enRoamInterval],["ch-roam",CH_ROAM_RADIUS],["en-roam",EN_ROAM_RADIUS],["attack",CH_ATTACK_RADIUS],["detection",EN_DETECTION_RADIUS],["thickness",ringThickness],["zoom-landscape",levelZoom.landscape],["zoom-portrait",levelZoom.portrait],["fog",scene.fog.density],["indicator-length",indicatorLength],["indicator-thickness",indicatorThickness],["indicator-glow",indicatorGlow],["blob-length",blobLength],["indicator-extent",indicatorExtent],["indicator-timing",indicatorTiming],["en-sway",soldierSettings.enSway],["ch-sway",soldierSettings.chSway],["en-roam-speed",soldierSettings.enRoamSpeed],["en-seek-speed",soldierSettings.enSeekSpeed],["en-damage",soldierSettings.enDamage],["en-size",soldierSettings.enSize],["en-health",soldierSettings.enHealth],["ch-health",soldierSettings.chHealth],["ch-soldier-count",soldierSettings.chSoldierCount],["ch-roam-speed",soldierSettings.chRoamSpeed],["ch-seek-speed",soldierSettings.chSeekSpeed],["ch-damage",soldierSettings.chDamage],["ch-size",soldierSettings.chSize]]){
    $("editor-"+name).value=value;
    $("editor-"+name+"-value").textContent=value.toFixed(name==="fog"?3:(name.includes("damage")||name==="horde-count"||name==="ch-soldier-count"||name==="en-soldier-min"||name==="en-soldier-max"||name==="spawn-separation"||name==="en-roam-interval"||name==="en-roam-distance"||(name==="indicator-thickness"||name==="indicator-length"||name==="blob-length"))?0:name==="thickness"||name.startsWith("zoom-")||name==="indicator-glow"||name.includes("speed")||name.includes("sway")||name.includes("size")?2:1);
  }
  $("editor-en-soldier-min").value=soldierSettings.enSoldierMin;$("editor-en-soldier-max").value=soldierSettings.enSoldierMax;
  $("editor-en-soldier-value").textContent=soldierSettings.enSoldierMin+"–"+soldierSettings.enSoldierMax;
  $("editor-en-soldier-range").style.setProperty("--from",(soldierSettings.enSoldierMin/20*100)+"%");$("editor-en-soldier-range").style.setProperty("--to",(soldierSettings.enSoldierMax/20*100)+"%");
  $("editor-counts-en-min").value=soldierSettings.enSoldierMin;$("editor-counts-en-max").value=soldierSettings.enSoldierMax;
  $("editor-counts-en-value").textContent=soldierSettings.enSoldierMin+"–"+soldierSettings.enSoldierMax;
  $("editor-counts-en-range").style.setProperty("--from",soldierSettings.enSoldierMin/20*100+"%");$("editor-counts-en-range").style.setProperty("--to",soldierSettings.enSoldierMax/20*100+"%");
  for(const field of ["health-count","shield-count","invincible-count","energy-count","refill-count","bomb-count","dynamite-count","square-count","tall-count","crate-count","ch-soldier-count"]){
    $("editor-counts-"+field).value=$("editor-"+field).value;
    $("editor-counts-"+field+"-value").textContent=$("editor-"+field+"-value").textContent;
  }
  for(const section of ["counts","arrows"]){
    const id="editor-"+section+"-refill-amount";
    $(id).value=blueprints.arrowsPerPickup;
    $(id+"-value").textContent=blueprints.arrowsPerPickup;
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
    updateRing(horde.roamRing,EN_ROAM_RADIUS);updateRing(horde.rangeRing,EN_DETECTION_RADIUS);updateRing(horde.evadeRing,EN_DETECTION_RADIUS*enDisengagePercent/100);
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
// Independent editor-only samples: no shot, pickup, actor or simulation state
// is created. Use the same materials/settings as the live indicators.
const editorCircleSections=[
  ["aim","arrow-aim-size"],["aim","arrow-arc"],["landing","arrow-target-size"],["no-fire","arrow-no-fire-size"],
  ["spread","arrow-spread"],["ch-roam","ch-roam"],["en-roam","en-roam"],
  ["attack","attack"],["detection","detection"],["evade","en-disengage"],
  ["thickness","thickness"],["bomb","bomb-radius"],["coin","coin-magnet-range"],
  ["health","pickup-radius"],["energy","energy-radius"],["invincible","invincible-radius"],
  ["refill","refill-radius"],["destination","destination-marker-size"]
].map(([kind,id])=>({kind,control:$("editor-"+id)})).filter(entry=>entry.control);
let activeCircleSection=null,editorAimSample=null,editorLandingSample=null,editorNoFireSample=null,editorDestinationSample=null;
const editorRadiusSamples=[];
const editorCirclePanel=$("editor-panel");
function visibleCircleSection(entry){
  const control=entry.control,section=control.closest("details");
  return section?.open&&!control.closest("details:not([open]),[hidden],.hidden");
}
function chooseCircleSection(target){
  const section=target?.closest("details");
  const entry=editorCircleSections.find(e=>e.control===target)
    ??editorCircleSections.find(e=>e.control.closest("details")===section);
  if(entry&&visibleCircleSection(entry))activeCircleSection=entry;
  else if(section&&(!activeCircleSection||section!==activeCircleSection.control.closest("details")))activeCircleSection=null;
}
for(const event of ["pointerdown","focusin","input","change","click"]){
  editorCirclePanel.addEventListener(event,e=>chooseCircleSection(e.target));
}
editorCirclePanel.addEventListener("toggle",e=>{
  if(!e.target.open)return;
  const entry=editorCircleSections.find(e2=>e2.control.closest("details")===e.target);
  if(entry&&visibleCircleSection(entry))activeCircleSection=entry;
  else if(activeCircleSection&&e.target!==activeCircleSection.control.closest("details")&&
    !e.target.contains(activeCircleSection.control))activeCircleSection=null;
},true);
function clearEditorCircleSamples(){
  editorAimSample?.hide();
  for(const mesh of [editorLandingSample,editorNoFireSample,editorDestinationSample,...editorRadiusSamples])if(mesh)mesh.visible=false;
}
function editorSamplePoint(){
  // Place the sample in the exposed part of the battlefield, not beneath the
  // right-hand editor (or bottom sheet on narrow screens).
  const view=viewport.getBoundingClientRect(),pane=editorCirclePanel.getBoundingClientRect();
  const rightPane=pane.left>view.left+view.width*.3&&pane.height>view.height*.5;
  const x=rightPane?(view.left+Math.min(view.right,pane.left))/2:view.left+view.width/2;
  const y=rightPane?view.top+view.height/2:(view.top+Math.max(view.top,Math.min(view.bottom,pane.top)))/2;
  return editorGroundPoint({clientX:x,clientY:y})??editorCamera.focus.clone();
}
function editorRadiusSample(i,point,radius,color,thickness,opacity=.85){
  if(radius<=0)return;
  let mesh=editorRadiusSamples[i];
  if(!mesh){
    mesh=new THREE.Mesh(new THREE.RingGeometry(.97,1,96),new THREE.MeshBasicMaterial({
      color,transparent:true,opacity,depthWrite:false,depthTest:false,toneMapped:false,side:THREE.DoubleSide
    }));
    mesh.rotation.x=-Math.PI/2;mesh.raycast=()=>{};mesh.renderOrder=42;
    mesh.visible=false;battle.add(mesh);editorRadiusSamples[i]=mesh;
  }
  const inner=Math.max(0,1-thickness/radius);
  if(mesh.userData.inner!==inner){mesh.geometry.dispose();mesh.geometry=new THREE.RingGeometry(inner,1,96);mesh.userData.inner=inner}
  mesh.material.color.setHex(color);mesh.material.opacity=opacity;
  mesh.scale.setScalar(radius);mesh.position.set(point.x,GROUND_Y+.07+i*.005,point.z);mesh.visible=true;
}
function updateEditorCirclePreview(){
  clearEditorCircleSamples();
  if(mode!=="editor"||!editorCamera||editingHome||editorCirclePanel.classList.contains("hidden")){
    activeCircleSection=null;return;
  }
  // Accordion navigation alone is sufficient to show the relevant sample.
  if(!activeCircleSection||!visibleCircleSection(activeCircleSection)){
    activeCircleSection=editorCircleSections.find(entry=>visibleCircleSection(entry)&&
      ![...entry.control.closest("details").querySelectorAll("details[open]")].some(d=>!d.contains(entry.control)&&!d.closest("details:not([open]),[hidden],.hidden")))??null;
  }
  if(!activeCircleSection)return;
  const {kind}=activeCircleSection,point=editorSamplePoint(),b=editWeaponSettings();
  const disk=landingDisk([point],b.arrowSpread,floorCellSize);
  if(kind==="aim"||kind==="spread"){
    editorAimSample??=createAimPreview(battle);
    // A deterministic presentation-only example; do not advance a volley or
    // require living soldiers, arrow stock or Preview battle.
    const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion).setY(0).normalize();
    const origin=point.clone().addScaledVector(right,-Math.min(b.weaponRange?b.weaponRange*floorCellSize*.85:Infinity,Math.max(5,(b.arrowNoFireSize+2)*floorCellSize)));
    const example=previewVolley([{position:origin,userData:{alive:true}}],origin,point,b,floorCellSize);
    if(example)editorAimSample.draw(example,camera,kind==="spread"?{...b,arrowAimTrail:false}:b);
  }else if(kind==="landing"){
    editorLandingSample??=createImpactCircle();
    paintImpactCircle(editorLandingSample,{...disk,weapon:activeWeapon()},b);
  }else if(kind==="no-fire"){
    editorNoFireSample??=createVolleyBoundary(b.arrowNoFireSize);
    syncVolleyBoundaryAppearance(editorNoFireSample,b);
    editorNoFireSample.scale.setScalar(2*Math.round(b.arrowNoFireSize/2)*floorCellSize);
    editorNoFireSample.position.set(point.x,.045,point.z);editorNoFireSample.visible=b.arrowNoFireOpacity>0;
  }else if(kind==="destination"){
    if(!editorDestinationSample){
      editorDestinationSample=new THREE.Mesh(destinationGeometry,new THREE.MeshBasicMaterial({map:destinationTexture,transparent:true,depthWrite:false,toneMapped:false}));
      editorDestinationSample.raycast=()=>{};editorDestinationSample.renderOrder=42;battle.add(editorDestinationSample);
    }
    editorDestinationSample.material.color.setHex(blueprints.destinationMarkerColor);
    editorDestinationSample.scale.setScalar(floorCellSize*blueprints.destinationMarkerSize/1.4);
    editorDestinationSample.position.set(point.x,.06,point.z);editorDestinationSample.visible=true;
  }else{
    const enColor=enemyHordes.find(h=>h.color!=null)?.color??COLORS.amber;
    const ranges={
      "ch-roam":[[CH_ROAM_RADIUS,COLORS.player,ringThickness,.38]],
      "en-roam":[[EN_ROAM_RADIUS,enColor,ringThickness,.38]],
      attack:[[CH_ATTACK_RADIUS,COLORS.player,ringThickness,.64]],
      detection:[[EN_DETECTION_RADIUS,enColor,ringThickness,.64]],
      evade:[[EN_DETECTION_RADIUS*enDisengagePercent/100,0xffffff,ringThickness,.72]],
      thickness:[[CH_ATTACK_RADIUS,COLORS.player,ringThickness,.64]],
      bomb:[[blueprints.bombRadius,0xff643a,blueprints.bombRingThickness],[blueprints.bombBlastRadius,0xffba49,blueprints.bombRingThickness]],
      coin:[[blueprints.coinMagnetRange,0xe9bf55,blueprints.coinMagnetRange*.03,.7],[blueprints.coinPickupRange,0x67d59a,blueprints.coinPickupRange*.03,.7]],
      health:[[blueprints.pickupRadius,0x67d59a,.08]],
      energy:[[blueprints.energyRadius,0x35c9c2,.08]],
      invincible:[[blueprints.invincibleRadius,0xff643a,.08]],
      refill:[[blueprints.refillRadius,0xfff5da,.08]]
    };
    ranges[kind]?.forEach(([radius,color,thickness,opacity],i)=>editorRadiusSample(i,point,radius,color,thickness,opacity));
  }
}
let editingHome=false,homePublished=false;
function leaveBackdropEditor(){
  if(!editingHome||mode!=="title")return;
  endHomePreview();
  mode="editor";
  $("title-screen").classList.add("hidden");
  refreshEditor();
}
function syncBackdropEditor(){
  if(!editingHome)return;
  if(!$("editor-backdrop").open)return leaveBackdropEditor();
  if(mode!=="editor")return;
  if(editorSimulation)$("editor-live-preview").click();
  selectPlacement(null);
  mode="title";
  camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
  refreshEditor();
  $("title-screen").classList.remove("hidden");
}
$("editor-backdrop").addEventListener("toggle",syncBackdropEditor);
$("home-editor").onclick=()=>{
  if(mode!=="title"||editingHome||coop)return;
  $("menu-panel").close();
  endHomePreview();
  editingHome=true;
  $("title-screen").inert=true;
  $("hud").classList.remove("hidden");
  $("hud").classList.add("home-editing");
  openEditor();
  $("editor-backdrop").open=true;
  syncBackdropEditor();
};
// Keep the real inventory in the exposed part of the level while the
// editor is open. Recompute only on layout changes, never each frame.
function syncInventoryEditorPlacement(){
  const row=$("attack-choice"),overhead=$("ch-attack-choice"),panel=$("editor-panel");
  if(mode!=="editor"||editingHome||panel.classList.contains("hidden")){
    for(const key of ["--inventory-available","--inventory-editor-left","--inventory-editor-bottom"])row.style.removeProperty(key);
    overhead.style.removeProperty("--inventory-available");
    inventoryEditorSpace=null;
    return;
  }
  const view=$("hud").getBoundingClientRect(),pane=panel.getBoundingClientRect();
  const side=pane.left>view.left+view.width*.3&&pane.height>view.height*.5;
  const exposedWidth=side?pane.left-view.left:view.width;
  const space=Math.max(0,exposedWidth-16);
  inventoryEditorSpace={width:exposedWidth,height:side?view.height:Math.max(0,pane.top-view.top)};
  row.style.setProperty("--inventory-available",space+"px");
  overhead.style.setProperty("--inventory-available",Math.max(0,Math.min(view.width*.96,exposedWidth-8))+"px");
  row.style.setProperty("--inventory-editor-left",exposedWidth/2+"px");
  row.style.setProperty("--inventory-editor-bottom",(side?0:Math.max(0,view.bottom-pane.top))+"px");
}
if(typeof ResizeObserver==="function")new ResizeObserver(syncInventoryEditorPlacement).observe($("editor-panel"));
addEventListener("resize",syncInventoryEditorPlacement);
function showEditorPane(visible){
  if(!visible)closeShadePopup();
  $("editor-panel").classList.toggle("hidden",!visible);
  syncInventoryEditorPlacement();
  $("editor-pane-toggle").setAttribute("aria-expanded",String(visible));
  setActionIcon("editor-pane-toggle",visible?"hideHud":"showHud",visible?"Hide editor pane":"Show editor pane");
}
$("editor-pane-toggle").onclick=()=>showEditorPane($("editor-panel").classList.contains("hidden"));
function openEditor(){
  if(spectating)return;
  previewVolleys=blueprints.startingArrows;previewDaggers=blueprints.daggerStartingArrows;
  countDaggers=arrowCounter();daggerRefundTotal=0;countArrows=arrowCounter();perfectRefundTotal=0;$("volley-count").classList.remove("perfect-refund");paintCounterFeedback($("volley-count"),0);
  if(coop)return;
  if(!editingHome&&mode!=="playing"&&mode!=="paused")return;
  editorPreviousMode=mode;clearTacticalSelection();
  editorCamera={focus:gameplayCameraFocus.clone(),focusAtOpen:gameplayCameraFocus.clone(),position:camera.position.clone(),quaternion:camera.quaternion.clone(),zoomAtOpen:cameraZoom,farAtOpen:camera.far,distanceAtOpen:Math.max(EDITOR_MIN_DISTANCE,camera.position.distanceTo(gameplayCameraFocus)),showBoundary:false};
  mode="editor";activeCircleSection=null;updateEditorCameraRange();editorSimulation=false;$("editor-live-preview").textContent="Preview battle";$("editor-live-preview").setAttribute("aria-pressed","false");$("editor-simulation").textContent=debugActive?"Exit debug":"Run debug";$("debug-panel").classList.add("hidden");canvas.classList.add("editor-panning");
  $("editor-error").classList.add("hidden");
  showEditorPane(true);
  $("hud").classList.add("editing");sounds.music.pause();renderHordeColourSlots();renderEnHordeColourSlots();refreshEditor();$("editor-close").focus();
}
function closeEditor(keepSettings=false){
  countArrows=arrowCounter();perfectRefundTotal=0;countDaggers=arrowCounter();daggerRefundTotal=0;$("volley-count").classList.remove("perfect-refund");paintCounterFeedback($("volley-count"),0);
  leaveBackdropEditor();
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
  camera.position.copy(editorCamera.position).sub(editorCamera.focusAtOpen).multiplyScalar(editorCamera.zoomAtOpen/cameraZoom).add(editorCamera.focusAtOpen);camera.quaternion.copy(editorCamera.quaternion);
  camera.far=editorCamera.farAtOpen;camera.updateProjectionMatrix();
  mapOutline.mesh.visible=false;
  clearEditorCircleSamples();activeCircleSection=null;
  editorCamera=null;
  mode=editorPreviousMode;
  if(gridGroundMaterial.map.image.dataset.palette!==gridPalette()){paintGrid(gridGroundMaterial.map.image);gridGroundMaterial.map.needsUpdate=true}
  updateStats();syncPauseStatus();updateFloorTiles();$("editor-panel").classList.add("hidden");$("hud").classList.remove("editing");syncInventoryEditorPlacement();
  if(editingHome){
    editingHome=false;
    $("hud").classList.remove("home-editing");
    $("hud").classList.add("hidden");
    $("title-screen").inert=false;
    $("title-screen").classList.remove("hidden");
    $("menu-settings").focus();
    refreshEditor();
    if(homePublished)location.reload();
    return;
  }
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
// Restore placements after the GLTF loader and template cache are initialised.
const levelReady=loadImportedModels();
const spawnPoint=({x,z})=>({x,z});
function editorSnapshot(includeLayout=true,includeGrates=false){
  leaveBackdropEditor();
  if((includeLayout||includeGrates) && (!lootModelsReady||missingPlacements))throw Error("Wait for placed objects to load or restore any missing GLB files.");
  return {format:"crownwake-level",version:1,settings:currentEditorSettings(),
    models:includeLayout?placedRecords():includeGrates?placedRecords().filter(m=>isGrate(m.key)||m.key===DECAL):[],
    scene:includeLayout?{player:spawnPoint(playerCenter()),enemies:enemyHordes.map(h=>spawnPoint(h.position)),sky:skyLight.intensity,sun:sun.intensity}:bundledLevel?.scene};
}
function saveCareerCopy(){
  const level=checkLevel(editorSnapshot());
  if(readLevelCopies(localStorage)?.design!==CROSSROADS_VERSION)installLevelCopyDesign(localStorage,checkLevel(structuredClone(primaryLevel??careerCopy)),level,CROSSROADS_VERSION);
  saveLevelCopy(localStorage,level);
  savedEditorSettings=level.settings;
}
wireLevelFiles({
  ready:levelReady,validate:checkLevel,checkAssets:resolveCustomModels,
  snapshot:editorSnapshot,onImported:()=>reopenSettings("draft")
});
wireSettings({
  levelId:careerTwo?2:1,release:careerTwo?secondRelease:release,source,ready:levelReady,validate:checkLevel,
  hasDraft:careerTwo?()=>!!readLevelCopies(localStorage)?.copy:undefined,
  onPublished:()=>{if(editingHome)homePublished=true},
  originalLevel:careerTwo?originalTwo:originalLevel,snapshot:(layout,grates)=>checkLevel(editorSnapshot(layout,grates)),
  save:()=>{
    if(careerTwo)return saveCareerCopy();
    leaveBackdropEditor();
    const settings=loadEditorSettings(currentEditorSettings());
    if(!settings)throw Error("Check the editor values before saving.");
    localStorage.setItem(editorSettingsKey,JSON.stringify(settings));
    savedEditorSettings=settings;
    savePlacedModels();
  }
});
// Opening a copy must also change the publishing target, without replacing the main draft.
$("level-copy-open").onclick=async()=>{
  try{
    await levelReady;
    if(!confirm("Open the Level 2 draft? Save any current edits first."))return;
    sessionStorage.setItem("crownwake.openSettings","draft");
    location.assign(careerLevelURL(location.href,2));
  }catch(error){$("level-copy-status").textContent=error.message}
};
if(careerTwo){
  for(const id of ["level-import","level-backup","level-duplicate","level-copy-open","level-original-open"])$(id).hidden=true;
  $("level-copy-save").onclick=async()=>{
    try{await levelReady;saveCareerCopy();$("level-copy-status").textContent="Level 2 saved independently."}
    catch(error){$("level-copy-status").textContent=error.message}
  };
  $("level-copy-sync-grids").hidden=false;
  $("level-copy-sync-grids").onclick=()=>{
    if(!primaryLevel)return;
    Object.assign(blueprints,sharedGrateGridSettings(primaryLevel.settings));
    blueprints.grateCornerMarks=grateCornerPreference(globalThis.localStorage,blueprints.grateCornerMarks);
    refreshEditor();
    $("level-copy-status").textContent="Level 1 grate and grid settings copied. Save Level 2 to keep them.";
  };
  $("editor-done").textContent="Save Level 2";
}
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
      applyEditorSettings({...defaultEditorSettings,portraitZoom:slot.settings.zoom??1,portraitCameraVerticalOffset:slot.settings.cameraVerticalOffset??0,...slot.settings});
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
  leaveBackdropEditor();
  colourSlotPreview=null;
  const settings=currentEditorSettings();
  try{
    if(careerTwo)saveCareerCopy();
    else{localStorage.setItem(editorSettingsKey,JSON.stringify(settings));savedEditorSettings=settings;savePlacedModels()}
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
$("editor-en-roam-distance-min").oninput=event=>{enRoamDistanceMin=Math.min(Number(event.target.value),enRoamDistance-1);refreshEditor()};
$("editor-en-roam-distance-max").oninput=event=>{enRoamDistance=Math.max(Number(event.target.value),enRoamDistanceMin+1);refreshEditor()};
$("editor-ch-charge-distance").oninput=event=>{chChargeDistance=Number(event.target.value);refreshEditor()};
$("editor-ch-charge-delay").oninput=event=>{chChargeDelay=Number(event.target.value);refreshEditor()};
$("editor-ch-charge-speed").oninput=event=>{chChargeSpeed=Number(event.target.value);refreshEditor()};
$("editor-en-disengage").oninput=event=>{enDisengagePercent=Number(event.target.value);refreshEditor()};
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
$("editor-bomb-model").onchange=event=>{blueprints.bombDynamite=event.target.value==="dynamite";refreshEditor()};
$("editor-bomb-fuse-enabled").oninput=event=>{blueprints.bombFuseEnabled=event.target.checked;refreshEditor()};
$("editor-bomb-debug-rings").onchange=event=>{blueprints.bombDebugRings=event.target.checked};
$("editor-coin-animation").onchange=event=>{blueprints.coinAnimation=event.target.checked;refreshEditor()};
// Search paths and control labels without changing the accordion until a result is picked.
const sectionSearch=$("section-search"),sectionLinks=$("section-links");
sectionSearch.oninput=()=>{
  sectionLinks.replaceChildren();
  const query=sectionSearch.value.trim().toLowerCase().replaceAll("color","colour");
  if(!query)return;
  const matches=[];
  for(const summary of document.querySelectorAll("#editor-panel details > summary")){
    const section=summary.parentElement,path=[];
    for(let node=section;node;node=node.parentElement.closest("details")){
      path.unshift(node.querySelector(":scope > summary").textContent.trim());
    }
    const labels=[...section.querySelectorAll("label,.editor-control")].filter(el=>el.closest("details")===section);
    const title=path.join(" › ");
    const text=(title+" "+labels.map(el=>el.textContent).join(" ")).toLowerCase().replaceAll("color","colour");
    if(query.split(/\s+/).every(word=>text.includes(word)))matches.push({summary,title,depth:path.length});
  }
  matches.sort((a,b)=>a.depth-b.depth);
  for(const {summary,title} of matches){
    const link=document.createElement("button");
    link.type="button";link.textContent=title;
    link.onclick=()=>{
      sectionSearch.value="";sectionLinks.replaceChildren();
      for(let node=summary.parentElement;node;node=node.parentElement.closest("details"))node.open=true;
      renderHordeColourSlots();renderEnHordeColourSlots();
      summary.focus();summary.scrollIntoView({block:"nearest"});
    };
    sectionLinks.append(link);
  }
  if(!matches.length)sectionLinks.textContent="No matching settings";
};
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
  if((!data.matchSkin&&data.faction!=="player")||id<0||id>7||!data.damageMaterials)return;
  const preview=colourSlotPreview?.horde===id+1?colourSlotPreview:null;
  const wrapped=data.skin58&&data.faction==="player"&&id===0;
  const color=wrapped?0xffffff:data.matchSkin?.chHorde1Color??preview?.primary??blueprints["chHorde"+(id+1)+"Color"];
  const secondary=wrapped?0xffffff:data.matchSkin?.chHorde1SecondaryColor??preview?.secondary??blueprints["chHorde"+(id+1)+"SecondaryColor"];
  const wrap=wrapped?(blueprints.chWrap===9?foldWrap:blueprints.chWrap===8?riptideWrap:blueprints.chWrap===7?rotorWrap:blueprints.chWrap===6?fluxWrap:blueprints.chWrap===5?aquaWrap:blueprints.chWrap===4?stencilWrap:blueprints.chWrap===3?redlineWrap:blueprints.chWrap===2?switchbackWrap:blueprints.chWrap===1?cobaltWrap:skin58):null;
  wrap?.refreshPalette?.();
  if(data.appliedWrap===wrap&&data.appliedCompanyColor===color&&data.appliedCompanySecondaryColor===secondary&&data.appliedCompanyMaterials===data.damageMaterials)return;
  if(wrapped)wrapMainHorde(actor,wrap);
  data.appliedWrap=wrap;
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
    [slot.primary,slot.secondary,slot.brand??0].every(value=>Number.isInteger(value)&&value>=0&&value<=0xffffff)))throw new Error("Invalid colour slots");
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
    for(const color of [slot.primary,slot.secondary,slot.brand].filter(Number.isInteger)){const chip=document.createElement("i");chip.style.backgroundColor=colourHex(color);swatches.append(chip)}
    button.append(label,swatches);
    button.onclick=()=>{
      deleteColourSlotNumber=null;
      chosenColourSlot=slot;
      colourLoad.disabled=false;
      colourLoad.onclick();
    };
    colourList.append(button);
  }
}
$("ch-colour-slot-save").onclick=()=>{
  const horde=Number(colourTarget.value);
  try{
    const slots=readHordeColourSlots();
    const number=slots.reduce((max,slot)=>Math.max(max,slot.number),0)+1;
    const prefix=horde===1?"wrap"+blueprints.chWrap:"chHorde"+horde;
    const skin=horde===1;
    slots.push({number,primary:blueprints[prefix+(skin?"Primary":"Color")],secondary:blueprints[prefix+(skin?"Secondary":"SecondaryColor")],brand:blueprints[horde===1?"wrap"+blueprints.chWrap+"Brand":"chHorde"+horde+"IconColor"]});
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
  if(Number.isInteger(chosenColourSlot.brand))blueprints[horde===1?"wrap"+blueprints.chWrap+"Brand":"chHorde"+horde+"IconColor"]=chosenColourSlot.brand;
  if(horde===1)copyMainColours();
  colourSlotPreview=null;
  colourStatus.textContent="Slot "+chosenColourSlot.number+" loaded for Horde "+horde+". Use the main Save button to keep it.";
  renderHordeColourSlots();refreshEditor();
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
    for(const color of [slot.primary,slot.secondary,slot.brand].filter(Number.isInteger)){const chip=document.createElement("i");chip.style.backgroundColor=colourHex(color);swatches.append(chip)}
    button.append(label,swatches);
    button.onclick=()=>{
      deleteEnColourSlotNumber=null;
      chosenEnColourSlot=slot;
      enColourLoad.disabled=false;
      enColourLoad.onclick();
    };
    enColourList.append(button);
  }
}
$("en-colour-slot-save").onclick=()=>{
  const horde=Number(enColourTarget.value);
  try{
    const slots=readHordeColourSlots();
    const number=slots.reduce((max,slot)=>Math.max(max,slot.number),0)+1;
    const prefix="enHorde"+horde;
    slots.push({number,primary:blueprints[prefix+"Color"],secondary:blueprints[prefix+"SecondaryColor"],brand:blueprints[prefix+"IconColor"]});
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
  if(Number.isInteger(chosenEnColourSlot.brand))blueprints["enHorde"+horde+"IconColor"]=chosenEnColourSlot.brand;
  enColourSlotPreview=null;
  enColourStatus.textContent="Slot "+chosenEnColourSlot.number+" loaded for Horde "+horde+". Use the main Save button to keep it.";
  renderEnHordeColourSlots();refreshEditor();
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
// Deep, mid and light tones for each family, including the Aqua wrap colours.
const skinColours=[...bodyColors,
  ["Aqua deep",0x116779],["Aqua lagoon",0x4aabb8],["Aqua mist",0x7bd8da],
  ["Midnight",0x061c3c],["Cornflower",0x719aff],["Ice",0xc5ebff],
  ["Blackberry",0x290e52],["Iris",0x9546cc],["Lilac frost",0xe3c7ff],
  ["Burgundy",0x681334],["Raspberry",0xd62770],["Blush",0xffb4ca],
  ["Burnt sienna",0x971906],["Coral",0xff6542],["Apricot",0xffbc87],
  ["Bronze",0x805021],["Honey",0xffc54d],["Ivory",0xfff2cb],
  ["Pine",0x093f36],["Jade",0x13b6aa],["Seafoam",0xa1ffda],
  ["Graphite",0x111215],["Slate",0x53647c],["Pearl",0xfff7f5]
];
// Choose a specific shade before applying a palette colour.
for(const group of document.querySelectorAll("[data-floor-key]")){
  const key=group.dataset.floorKey;
  const palette=inventoryColourKeys.has(key)?[
    ["Reference",inventoryDefaults[key]],["Pure white",0xffffff],["Charcoal",0x0c0d0e],["Steel",0x8a929e],["Orange highlight",0xff8b32],...bodyColors
  ]:key in gemDefaults?[
    ["Default",gemDefaults[key]],["Turquoise",0x48c7cf],["Aqua",0x77e6ed],["Ice blue",0xa6efff],["Amethyst",0xa868ed],["Violet",0x7d57db],["Rose",0xf795df],["Gold",0xf3cf5c],["White",0xffffff],["Mint",0x6ee7aa],...bodyColors
  ]:key in lightDefaults?[
    ["Preset",lightDefaults[key]],["Daylight",0xfffaf1],["Cream",0xffedca],["Amber",0xffcd8f],
    ["Sand",0xd9a66f],["Clay",0xb48c72],["Umber",0x926548],["Slate",0x566466],
    ["Mist",0x8fa4a7],["Cool sky",0xc3ddff],["Neutral",0xffffff],["Lavender",0xd3caf1]
  ]:key==="grateCornerColor"?[
    ["Reference white",GRATE_CORNER_COLOUR],["Pure white",0xffffff],["Yellow",0xffe46b],["Gold",0xe5ad32],["Orange",0xffa33b],...bodyColors
  ]:(key==="grateColor"||key==="grateEdgeColor"||key==="grateGapColor")?[
    ["Polished silver",0xf1f4f6],["Platinum",0xe1e4e6],["Chrome",0xd3dce3],["Silver",0xb8c7d1],
    ["Brushed aluminium",0xacb7bf],["Brushed steel",0x93a3af],["Titanium",0x798492],["Reference steel",floorDefaults.grateColor],
    ["Satin silver",0xdadada],["Aluminium",0xc4c5c6],["Nickel",0xacaeae],["Pewter",0x909393],
    ["Cast iron",0x747778],["Dark iron",0x545759],["Blackened steel",0x373a3d],["Black chrome",0x1e2125],
    ["Ice silver",0xcce3f1],["Cold steel",0xa3c1d5],["Zinc blue",0x83a3ba],["Alloy blue",0x6688a1],
    ["Steel blue",0x49657c],["Blued steel",0x394f66],["Navy steel",0x28394e],["Midnight steel",0x172535],
    ["Frosted alloy",0xc9dbdc],["Satin zinc",0xa5bcbd],["Oxidised steel",0x829b9d],["Parkerised steel",0x637b80],
    ["Slate steel",0x485e65],["Graphite",0x444e60],["Dark titanium",0x353e4a],["Carbon",0x232933]
  ]:[
    [key==="pavingGrey"?"Reference grey":"Default",floorDefaults[key]],["Sage",0x74806e],["Moss",0x767b60],
    ["Slate",0x707b81],["Stone",0x7b7b76],["Clay",0x82776d],["Eucalyptus",0x687e76]
  ];
  if(key==="grateEdgeColor"||key==="grateGapColor")palette.push(...bodyColors);
  if(key==="grateGapColor")palette.unshift(["Default recess",floorDefaults.grateGapColor]);
  if(key==="pavingGrey"||key==="pavingColor"||key==="floorColor")palette.push(
    ["Ivory",0xd4dbc2],["Sage tile",0x919981],["Pale mint",0xb9ccba],["Moss grey",0x777e70],
    ["Sunlit stone",0xf1deae],["Sand",0xd9a66f],["Limestone",0xd6b58c],["Olive",0x686342],
    ["Brick red",0x916e6a],["Burnt orange",0x92715d],
    ["Antique gold",0x887b58],["Sand",0x897c6a],
    ["Dusty rose",0x896e79],["Heather purple",0x80718c],
    ["Smoky indigo",0x73758c],["Storm blue",0x647d8b],
    ["Pearl",0xc6c9c5],["Brushed silver",0xa3adb3],["Concrete",0x92938e],
    ["Graphite",0x545e65],["Charcoal",0x393f45],
    ["Pale sand",0xc7b699],["Ochre",0xa68b60],["Terracotta",0xa46d55],
    ["Umber",0x705345],["Burgundy",0x694552],
    ["Lichen",0x98a586],["Pine",0x486456],["Lagoon",0x548589],
    ["Steel blue",0x49657c],["Midnight",0x303e59]
  );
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
for(const group of document.querySelectorAll("[data-feather-key]")){
  const key=group.dataset.featherKey,dagger=group.hasAttribute("data-dagger-palette");
  const shaft=key==="shaftTint"&&!dagger;
  const woods=shaft?[["Walnut",0x613820],["Cedar",0xa25c30],["Oak",0xd49a58],["Birch",0xffe4b6]]:[];
  const original=dagger?daggerDefaults[daggerKey(key)]:(targetDefaults[key]??arrowDefaults[key]);
  for(const [name,color] of [[shaft?"Original wood":"Original",original],...woods,...skinColours]){
    const button=document.createElement("button");
    button.type="button";button.className="body-color-slot";button.title=name;
    button.setAttribute("aria-label",name);button.dataset.color=color;
    button.style.backgroundColor=colourHex(name==="Original wood"?0x42291c:color);group.append(button);
  }
}
function paletteShades(button,group){
  const base=new THREE.Color(Number(button.dataset.color));
  const amounts=group.dataset.floorKey?[.22,.10,0,-.16,-.30,-.45]:[.72,.38,0,-.22,-.45,-.65];
  return amounts.map(a=>base.clone().lerp(new THREE.Color(a>0?0xffffff:0),Math.abs(a)).getHex());
}
function syncColourSelection(group,value){
  if(!group)return;
  savedColours.sync(group);
  let palette=paletteCache.get(group);
  if(!palette){
    const buttons=[...group.querySelectorAll(".body-color-slot")];
    if(!buttons.length)return;
    const lookup=new Map();
    for(const button of buttons){
      const base=Number(button.dataset.color);
      if(!lookup.has(base))lookup.set(base,button);
      button.setAttribute("aria-pressed","false");
    }
    palette={buttons,lookup};
    paletteCache.set(group,palette);
  }
  if(!palette.lookup.has(value)&&!palette.indexedShades){
    for(const button of palette.buttons){
      if(button.title==="Original"||button.title==="Original wood")continue;
      for(const shade of paletteShades(button,group))if(!palette.lookup.has(shade))palette.lookup.set(shade,button);
    }
    palette.indexedShades=true;
  }
  const selected=palette.picked&&palette.picked.value===value?palette.picked.button:palette.lookup.get(value);
  if(selected===palette.selected)return;
  palette.selected?.setAttribute("aria-pressed","false");
  selected?.setAttribute("aria-pressed","true");
  palette.selected=selected;
}
function rememberColour(group,button,value){
  syncColourSelection(group,value);
  paletteCache.get(group).picked={button,value};
}
function paletteKey(group){
 if(group.settingKey)return group.settingKey();
 const holder=group.closest("[data-body-effect]");
 let key=holder?holder.dataset.bodyEffect+"BodyColor":group.dataset.floorKey??group.dataset.featherKey;

 if(!key){const m=group.id.match(/^en-horde-(primary|secondary)-colors-([1-8])$/);if(m)key="enHorde"+m[2]+(m[1]==="primary"?"Color":"SecondaryColor")}
 if(!key){const m=group.id.match(/^ch-horde-(primary|secondary)-colors-([1-8])$/);if(m)key="chHorde"+m[2]+(m[1]==="primary"?"Color":"SecondaryColor")}
 if(!key){const m=group.id.match(/^editor-(health|shield)-liquid-colors$/);if(m)key=m[1]+"LiquidColor"}
 if(!key){const m=group.id.match(/^editor-(ch|en)-(health|shield)-colors$/);if(m)key=m[1]+(m[2]==="health"?"Health":"Shield")+"Color"}
 if(group.dataset.featherKey){
   const scope=group.hasAttribute("data-dagger-palette")?"dagger":group.closest("[data-arrow-only]")?"arrow":"shared";
   return weaponPaletteKey(key,activeWeapon(),scope);
 }
 return key;
}
let activeShadePopup=null;
function closeShadePopup(){if(activeShadePopup){activeShadePopup.remove();activeShadePopup=null}}
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&activeShadePopup){event.stopImmediatePropagation();closeShadePopup()}},true);
document.addEventListener("pointerdown",event=>{if(activeShadePopup&&!activeShadePopup.contains(event.target)&&!event.target.closest(".body-color-slot"))closeShadePopup()},true);
document.addEventListener("click",event=>{
 const button=event.target.closest(".body-color-slot");if(!button)return;
 event.preventDefault();event.stopImmediatePropagation();closeShadePopup();
 const group=button.closest(".body-color-slots");
 const key=paletteKey(group);
 if(!key)return;
 if(/^enHorde[1-8](?:Secondary)?Color$/.test(key)){enColourSlotPreview=null;chosenEnColourSlot=null;deleteEnColourSlotNumber=null;enColourLoad.disabled=true;renderEnHordeColourSlots()}
 if(/^chHorde[1-8](?:Secondary)?Color$/.test(key)){
   colourSlotPreview=null;chosenColourSlot=null;deleteColourSlotNumber=null;colourLoad.disabled=true;renderHordeColourSlots();
 }
 blueprints[key]=Number(button.dataset.color);
 if(/^chHorde1(Secondary)?Color$/.test(key))copyMainColours(key);
 rememberColour(group,button,blueprints[key]);
 refreshEditor();
 if(button.title==="Original wood"||button.title==="Original")return;
 const shades=paletteShades(button,group);
 const popup=document.createElement("div");popup.className="color-shades-popup";popup.setAttribute("role","group");popup.setAttribute("aria-label",button.title+" shades, light to dark");
 for(let i=0;i<shades.length;i++){
   const shade=document.createElement("button");shade.type="button";shade.className="color-shade";shade.style.backgroundColor="#"+shades[i].toString(16).padStart(6,"0");shade.title=button.title+" shade "+(i+1);shade.setAttribute("aria-label",shade.title);
   shade.onclick=()=>{
     if(/^chHorde[1-8](?:Secondary)?Color$/.test(key)){colourSlotPreview=null;chosenColourSlot=null;colourLoad.disabled=true}
     if(/^enHorde[1-8](?:Secondary)?Color$/.test(key)){enColourSlotPreview=null;chosenEnColourSlot=null;enColourLoad.disabled=true}
     blueprints[key]=shades[i];if(/^chHorde1(Secondary)?Color$/.test(key))copyMainColours(key);rememberColour(group,button,shades[i]);closeShadePopup();refreshEditor()
   };popup.append(shade);
 }
 document.body.append(popup);const rect=button.getBoundingClientRect(),width=popup.offsetWidth,height=popup.offsetHeight;
 popup.style.left=Math.max(8,Math.min(document.documentElement.clientWidth-width-8,rect.left+rect.width/2-width/2))+"px";
 popup.style.top=(rect.top>=height+8?rect.top-height-6:Math.min(viewHeight-height-8,rect.bottom+6))+"px";
 activeShadePopup=popup;
},true);
for(let i=1;i<=8;i++)for(const part of ["primary","secondary"]){
  const group=$("ch-horde-"+part+"-colors-"+i),key="chHorde"+i+(part==="primary"?"Color":"SecondaryColor");
  for(const [name,color] of [["Original white",0xffffff],...skinColours]){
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
 for(const [name,color] of skinColours){const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor=colourHex(color);button.title=name;button.setAttribute("aria-label","EN Horde "+i+" "+part+" "+name);button.dataset.color=String(color);button.onclick=()=>{blueprints[key]=color;refreshEditor()};group.append(button)}
}
function updateEnemyBodyColor(actor){
 if(actor.userData.matchSkin)return updateCompanyBodyColor(actor);
 const data=actor.userData,slot=data.horde?.colourSlot;if(!slot||!data.damageMaterials)return;
 const preview=enColourSlotPreview?.horde===slot?enColourSlotPreview:null;
 const primary=homePreview?data.horde.color:preview?.primary??blueprints["enHorde"+slot+"Color"];
 const secondary=preview?.secondary??blueprints["enHorde"+slot+"SecondaryColor"];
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
 for(const [name,color] of skinColours){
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
  for(const [name,color] of skinColours){
    const button=document.createElement("button");button.type="button";button.className="body-color-slot";button.style.backgroundColor="#"+color.toString(16).padStart(6,"0");button.title=name;button.setAttribute("aria-label",name);button.dataset.color=String(color);
    button.onclick=()=>{blueprints[prefix+"BodyColor"]=color;refreshEditor()};
    palette.append(button);
  }
  group.append(palette);
}
for(const group of document.querySelectorAll(".body-color-slots")){
  const key=paletteKey(group);
  if(!key)continue;
  // Re-evaluate shared weapon palettes after the equipped weapon changes.
  savedColours.attach(group,()=>blueprints[paletteKey(group)],value=>{
    const key=paletteKey(group);
    closeShadePopup();
    blueprints[key]=value;
    if(/^chHorde1(Secondary)?Color$/.test(key))copyMainColours(key);
    refreshEditor();
  });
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
$("editor-feather-rows").onchange=e=>{blueprints.featherRows=Number(e.target.value);refreshEditor()};
for(const [id,key] of targetSwitches)$("editor-arrow-target-"+id).onchange=event=>{blueprints[editWeaponKey(key)]=event.target.checked;refreshEditor()};
$("editor-arrow-trail-visible").onchange=event=>{blueprints[editWeaponKey("arrowTrailVisible")]=event.target.checked;refreshEditor()};
$("editor-arrow-grid-visible").onchange=event=>{blueprints[editWeaponKey("arrowGridVisible")]=event.target.checked;refreshEditor()};
$("editor-arrow-ring-visible").onchange=event=>{blueprints[editWeaponKey("arrowRingVisible")]=event.target.checked;refreshEditor()};
$("editor-arrow-size-lock").onchange=event=>{blueprints[editWeaponKey("consistentArrowSize")]=event.target.checked;refreshEditor()};
$("editor-arrow-curve").onchange=event=>{
  blueprints[editWeaponKey("arrowCurve")]=Number(event.target.value);
  refreshEditor();
};
// Snapshot of published revision 66. Keep the original recoverable on every device.
for(const [name,color] of [
  ["Graphite",0x626767],["Basalt",0x6c7071],["Ash",0x747877],
  ["Reference",concreteFinish.pavingGrey],["Mist",0x878b8a],["Limestone",0x949591]
]){
  const button=document.createElement("button");
  button.type="button";
  button.dataset.color=String(color);
  button.dataset.name=name;
  button.style.backgroundColor=colourHex(color);
  button.title=name+" "+colourHex(color);
  button.setAttribute("aria-label",button.title);
  button.onclick=()=>{
    blueprints.pavingGrey=color;
    refreshEditor();
  };
  $("concrete-shades").append(button);
}
const staggeredPreset={pavingStyle:2,pavingCut:25,pavingNoise:57,pavingGrey:0x848278,pavingMix:100,pavingWide:71,pavingColor:0xc4aa87,showGridLines:true,stoneMaster:15,stoneWear:52,stoneMoss:0,gridScale:gridDefaults.gridScale,gridDepth:12,gridVariation:43,gridSoftness:69,gridShadow:15,gridHighlight:10,gridSeed:42,alternateTile:9542017,tileMix:0,floorLight:.95,floorRoughness:.71,floorColor:9474188,gridColor:3883576};
function wireFloorPresets(){
  const key="crownwake.floorPresets.v1";
  const list=$("floor-preset"),name=$("floor-name"),status=$("floor-status"),update=$("floor-update");
  const remove=$("floor-delete");
  let pending=null;
  function cancelDelete(){
    pending=null;
    remove.textContent="Delete";
  }
  const fields=Object.keys(staggeredPreset);
  const valid=p=>typeof p?.name==="string"&&fields.every(k=>{
    const value=p.settings?.[k];
    if(k.startsWith("paving")&&value===undefined)return true;
    if(k==="showGridLines")return typeof value==="boolean";
    const [min,max]=lightBounds[k]??[0,0xffffff];
    return Number.isFinite(value)&&value>=min&&value<=max;
  });
  function read(){
    const entries=JSON.parse(localStorage.getItem(key)??"[]");
    if(!Array.isArray(entries))throw Error();
    for(const entry of entries)migrateRetiredFloor(entry?.settings);
    if(!entries.every(valid))throw Error();
    return entries;
  }
  const builtin={name:"01 · Staggered stone"},hiddenKey=key+".removed-staggered";
  let copies=[],hidden=false;
  function render(index){
    list.replaceChildren(new Option(hidden?(copies.length?"Select a saved floor":"No saved floors"):builtin.name,"0"),...copies.map((p,i)=>new Option(p.name,String(i+1))));
    list.selectedIndex=index;
    list.onchange();
  }
  function syncActions(){
    const entry=copies[list.selectedIndex-1];
    const title=name.value.trim();
    const matches=entry && title===entry.name;
    cancelDelete();
    remove.disabled=$("floor-load").disabled=!entry&&hidden;
    update.disabled=!matches;
    $("floor-copy").disabled=!title||copies.some(p=>p.name.toLowerCase()===title.toLowerCase());
    status.textContent=matches
      ? "Update copy saves your current floor to “"+entry.name+"”. Load floor restores the saved version."
      : title && $("floor-copy").disabled ? "That name is taken. Select the matching copy to update it."
      : "Enter a unique name to save the current floor as a new copy.";
  }
  list.onchange=()=>{
    name.value=copies[list.selectedIndex-1]?.name??"";
    syncActions();
  };
  name.oninput=syncActions;
  remove.onblur=()=>{if(pending)syncActions()};
  remove.onclick=()=>{
    const index=list.selectedIndex-1,entry=index===-1&&!hidden?builtin:copies[index];
    if(!entry)return;
    if(pending!==entry){
      pending=entry;
      remove.textContent="Confirm delete";
      status.textContent="Press again to delete “"+entry.name+"” from this device.";
      return;
    }
    cancelDelete();
    try{
      const latest=read();
      if(JSON.stringify(latest)!==JSON.stringify(copies)){
        copies=latest;
        render(latest.findIndex(p=>p.name===entry.name)+1);
        status.textContent="Saved floors changed in another tab. Review your selection and try again.";
        return;
      }
      if(entry===builtin){
        localStorage.setItem(hiddenKey,"1");
        hidden=true;
      }else{
        latest.splice(index,1);
        localStorage.setItem(key,JSON.stringify(latest));
      }
      copies=latest;
    }catch{status.textContent="Could not delete this preset from browser storage.";return}
    render(0);
    status.textContent="Deleted “"+entry.name+"”. The current floor is unchanged.";
  };
  $("floor-load").onclick=()=>{
    if(hidden&&list.selectedIndex===0)return;
    cancelDelete();
    const entry=copies[list.selectedIndex-1];
    if(entry){
      try{
        const latest=read(),index=latest.findIndex(p=>p.name===entry.name);
        copies=latest;
        render(index+1);
        if(index<0){status.textContent="This copy is no longer available. Your edits are unchanged.";return}
      }catch{status.textContent="Cannot read saved floors. Your edits are unchanged.";return}
    }else list.onchange();
    const selected=copies[list.selectedIndex-1];
    Object.assign(blueprints,staggeredPreset,selected?.settings);
    refreshEditor();
    status.textContent="Loaded “"+(selected?.name??"01 · Staggered stone")+"”.";
  };
  function save(replace){
    cancelDelete();
    const title=name.value.trim(),index=replace?list.selectedIndex-1:copies.length;
    if(!title||(replace&&copies[index]?.name!==title)){syncActions();return}
    if(copies.some((p,i)=>i!==index&&p.name.toLowerCase()===title.toLowerCase())){
      status.textContent="Choose a different floor name.";return;
    }
    const next=copies.slice();
    next[index]={...copies[index],name:title,settings:Object.fromEntries(fields.map(k=>[k,blueprints[k]]))};
    try{
      const latest=read();
      if(JSON.stringify(latest)!==JSON.stringify(copies)){
        copies=latest;
        render(latest.findIndex(p=>p.name===title)+1);
        status.textContent="Saved floors changed in another tab. Review the selection and try again. Your edits are unchanged.";
        return;
      }
      if(!valid(next[index]))throw Error();
      localStorage.setItem(key,JSON.stringify(next));
    }catch{status.textContent="Could not save this floor in browser storage.";return}
    copies=next;
    render(index+1);
    status.textContent=(replace?"Updated “":"Saved “")+title+"” on this device.";
  }
  $("floor-copy").onclick=()=>save(false);
  update.onclick=()=>save(true);
  render(0);
  try{hidden=localStorage.getItem(hiddenKey)==="1";copies=read();render(0)}catch{status.textContent="Local floor presets unavailable. Staggered stone is still available."}
}
wireFloorPresets();
$("concrete-finish").onclick=()=>{
  if(blueprints.pavingStyle!==7)return;
  Object.assign(blueprints,concreteFinish);
  refreshEditor();
};
$("floor-style").onchange=event=>{
  blueprints.pavingStyle=Number(event.target.value);
  // Staggered stone shares the stored mix value but uses a percentage of slabs.
  if(blueprints.pavingStyle===2)blueprints.pavingMix=Math.min(100,blueprints.pavingMix);
  refreshEditor();
};

// Resolve the selected skin at click time, including saved swatches.
const colourControls=[];
function mountColourSlots(group,field){
  group.settingKey=field;
  const current=document.createElement("i");
  current.className="current-swatch";
  group.before(current);
  for(const [name,value] of [["Pure white",0xffffff],...skinColours]){
    const button=document.createElement("button");
    button.type="button";
    button.className="body-color-slot";
    button.title=name;
    button.setAttribute("aria-label",name);
    button.dataset.color=String(value);
    button.style.backgroundColor=colourHex(value);
    group.append(button);
  }
  savedColours.attach(group,()=>blueprints[field()],value=>{
    closeShadePopup();
    blueprints[field()]=value;
    refreshEditor();
  });
  colourControls.push(()=>{
    const value=blueprints[field()];
    current.style.backgroundColor=current.title=colourHex(value);
    syncColourSelection(group,value);
  });
}
for(const key of iconKeys){
  const side=key.slice(0,2),number=key.slice(-1);
  const sibling=$(side+"-horde-secondary-current-"+number).closest("details");
  const section=document.createElement("details");
  section.className="editor-subgroup";section.name=sibling.name;
  section.innerHTML='<summary>Icon colour</summary><div class="editor-subgroup-content"><div class="body-color-slots" role="group" aria-label="Icon colour"></div></div>';
  sibling.after(section);
  mountColourSlots(section.querySelector(".body-color-slots"),()=>key==="chHorde1"?"wrap"+blueprints.chWrap+"Brand":key+"IconColor");
}
for(const part of ["Primary","Secondary","Brand"]){
  mountColourSlots($("wrap-"+part.toLowerCase()),()=>"wrap"+blueprints.chWrap+part);
}
const visionControls=[];
for(const side of ["ch","en"]){
  const prefix=side+"Vision",id="editor-"+side+"-vision-";
  mountColourSlots($(id+"color"),()=>prefix+"Color");
  for(const field of ["Enabled",...Object.keys(visionRanges)]){
    const key=prefix+field,input=$(id+field.toLowerCase()),range=visionRanges[field];
    const sync=()=>{
      if(range){
        input.value=blueprints[key];
        $(input.id+"-value").textContent=blueprints[key]+range[3];
      }else input.checked=blueprints[key];
    };
    input.addEventListener(range?"input":"change",()=>{
      blueprints[key]=range?Number(input.value):input.checked;
      sync();
    });
    visionControls.push(sync);
  }
}
mountColourSlots($("editor-bomb-spark-color"),()=>"bombSparkColor");
mountColourSlots($("editor-health-delay-color"),()=>"healthDelayColor");
mountColourSlots($("editor-destination-marker-color"),()=>"destinationMarkerColor");
function refreshWrap(){
  for(const sync of colourControls)sync();
  syncSkinLibrary();
  $("editor-skin-pattern-outline").value=blueprints.skinPatternOutline;
  $("editor-skin-pattern-fade").value=blueprints.skinPatternFade;
  $("editor-skin-pattern-fade-value").textContent=blueprints.skinPatternFade+"%";
  $("editor-skin-pattern-outline-value").textContent=blueprints.skinPatternOutline===0?"Off":blueprints.skinPatternOutline+" px";
}
$("editor-skin-pattern-outline").oninput=event=>{
  blueprints.skinPatternOutline=Number(event.target.value);
  $("editor-skin-pattern-outline-value").textContent=blueprints.skinPatternOutline===0?"Off":blueprints.skinPatternOutline+" px";
  for(const actor of followers)updateCompanyBodyColor(actor);
};
$("editor-skin-pattern-fade").oninput=event=>{
  blueprints.skinPatternFade=Number(event.target.value);
  $("editor-skin-pattern-fade-value").textContent=blueprints.skinPatternFade+"%";
  for(const actor of followers)updateCompanyBodyColor(actor);
};
function copyMainColours(key){
  const prefix="wrap"+blueprints.chWrap;
  if(!key||key==="chHorde1Color")blueprints[prefix+"Primary"]=blueprints.chHorde1Color;
  if(!key||key==="chHorde1SecondaryColor")blueprints[prefix+"Secondary"]=blueprints.chHorde1SecondaryColor;
}
const skinOptions=Array.from($("editor-ch-wrap").options);
const skinMenus=[$("editor-ch-wrap"),$("branding-skin")];
let shownSkinMask;
function syncSkinLibrary(){
  const mask=blueprints.deletedSkins??0;
  if(mask!==shownSkinMask){
    shownSkinMask=mask;
    const available=skinOptions.filter(option=>!(mask & (1<<Number(option.value))));
    if(!available.length){
      blueprints.deletedSkins=0;
      return syncSkinLibrary();
    }
    for(const menu of skinMenus){
      menu.replaceChildren(...available.map(option=>option.cloneNode(true)));
      $(menu.id+"-delete").disabled=available.length===1;
      $(menu.id+"-restore").hidden=!mask;
    }
  }
  for(const menu of skinMenus)menu.value=String(blueprints.chWrap??0);
}
function selectSkin(id){
  closeShadePopup();
  blueprints.chWrap=id;
  refreshWrap();
  for(const actor of followers)updateCompanyBodyColor(actor);
}
for(const menu of skinMenus){
  menu.onchange=()=>selectSkin(Number(menu.value));
  $(menu.id+"-delete").onclick=()=>{
    const selected=menu.selectedOptions[0];
    if(!selected||menu.options.length<2)return;
    if(!confirm("Delete "+selected.text+" from this level’s skin library? Use Save to keep this change."))return;
    const next=menu.options[menu.selectedIndex+1]??menu.options[menu.selectedIndex-1];
    blueprints.deletedSkins|=1<<Number(selected.value);
    selectSkin(Number(next.value));
  };
  $(menu.id+"-restore").onclick=()=>{
    blueprints.deletedSkins=0;
    refreshWrap();
  };
}
$("editor-dust-enabled").onchange=event=>{blueprints.dustEnabled=event.target.checked};
$("editor-cartonLeaning").oninput=e=>{blueprints.cartonLeaning=Number(e.target.checked);refreshEditor()};
$("editor-cartonClickEnabled").oninput=e=>{blueprints.cartonClickEnabled=Number(e.target.checked);refreshEditor()};
$("editor-cartonClickColor").oninput=e=>{blueprints.cartonClickColor=parseInt(e.target.value.slice(1),16);refreshEditor()};
$("editor-cartonDamageEnabled").oninput=e=>{blueprints.cartonDamageEnabled=Number(e.target.checked);refreshEditor()};
$("editor-cartonDamageColor").oninput=e=>{blueprints.cartonDamageColor=parseInt(e.target.value.slice(1),16);refreshEditor()};
const blueprintFields=[
  ["dagger-range","daggerWeaponRange"," tiles"],
  ["cartonWidth","cartonWidth","%"],
  ["cartonLength","cartonLength","%"],
  ["cartonHeight","cartonHeight","%"],
  ["cartonEdge","cartonEdge","%"],
  ["cartonDiameter","cartonDiameter","%"],
  ["cartonThickness","cartonThickness","%"],
  ["cartonFill","cartonFill","%"],
  ["cartonClickIntensity","cartonClickIntensity","×"],
  ["cartonClickGlow","cartonClickGlow","×"],
  ["cartonClickDuration","cartonClickDuration"," s"],
  ["cartonDamageIntensity","cartonDamageIntensity","×"],
  ["cartonDamageGlow","cartonDamageGlow","×"],
  ["cartonDamageDuration","cartonDamageDuration"," s"],
  ["coin-crate-drops","coinCrateDrops",""],
  ["coin-crate-size","coinCrateSize","%"],
  ["coin-crate-health","coinCrateMultiplier","×"],
  ["coin-crate-spread","coinCrateSpread","%"],
  ["dust-opacity","dustOpacity","%"],["dust-length","dustLength",""],["dust-taper","dustTaper","%"],["dust-softness","dustSoftness","%"],["dust-size","dustSize",""],["dust-life","dustLife"," s"],["dust-rate","dustRate","/s"],["dust-delay","dustDelay"," s"],["dust-angle","dustAngle","°"],["dust-limit","dustLimit",""],
  ["stone-master","stoneMaster","%"],["stone-wear","stoneWear","%"],["stone-moss","stoneMoss","%"],
  ["paving-cut","pavingCut","%"],["paving-noise","pavingNoise","%"],["paving-mix","pavingMix","%"],["paving-wide","pavingWide","%"],
  ["grid-scale","gridScale","×"],
  ["grid-depth","gridDepth","%"],
  ["grid-variation","gridVariation","%"],
  ["grid-softness","gridSoftness","%"],
  ["grid-shadow","gridShadow","%"],
  ["grid-highlight","gridHighlight","%"],
  ["grid-seed","gridSeed",""],
  ["post-saturation","postSaturation","%"],["post-contrast","postContrast","%"],["post-brightness","postBrightness","%"],
  ["sun-power","sunPower",""],
  ["sun-elevation","sunElevation","°"],
  ["sun-heading","sunHeading","°"],
  ["sky-power","skyPower",""],
  ["shadow-strength","shadowStrength","%"],
  ["scene-exposure","sceneExposure",""],
  ["floor-light","floorLight","×"],
  ["floor-roughness","floorRoughness",""],
  ["edge-shade","edgeShade","%"],
  ["en-horde-min","enHordeMin",""],["en-horde-max","enHordeMax",""],
  ["bomb-spark-intensity","bombSparkIntensity","×"],
  ["bomb-spark-size","bombSparkSize","×"],
  ["bomb-spark-count","bombSparkCount",""],
  ["bomb-fuse-duration","bombFuseDuration"," s"],
  ["starting-arrows","startingArrows",""],["arrow-countdown","arrowCountdown"," s"],["refill-amount","arrowsPerPickup",""],["refill-radius","refillRadius",""],["refill-size","refillSize",""],["refill-float","refillFloat",""],["refill-glow","refillGlow",""],["refill-count","refillCount",""],
  ["arrow-head-size","arrowHeadSize","×"],
  ["arrow-head-width","arrowHeadWidth","×"],
  ["arrow-head-length","arrowHeadLength","×"],
  ["arrow-head-thickness","arrowHeadThickness","×"],
  ["arrow-head-metalness","arrowHeadMetalness",""],
  ["arrow-head-roughness","arrowHeadRoughness",""],
  ["arrow-head-emission","arrowHeadEmission",""],
  ["arrow-shaft-length","arrowShaftLength","×"],
  ["arrow-shaft-thickness","arrowShaftThickness","×"],
  ["arrow-front-band-width","arrowFrontBandWidth","×"],
  ["arrow-front-band-thickness","arrowFrontBandThickness","×"],
  ["arrow-front-band-metalness","arrowFrontBandMetalness",""],
  ["arrow-rear-band-width","arrowRearBandWidth","×"],
  ["arrow-rear-band-thickness","arrowRearBandThickness","×"],
  ["arrow-rear-band-metalness","arrowRearBandMetalness",""],
  ["feather-width","featherWidth","×"],["feather-height","featherHeight","×"],["feather-spacing","featherSpacing","×"],
  ["arrow-aim-size","arrowAimSize","%"],["arrow-aim-width","arrowAimWidth",""],["arrow-aim-ring-opacity","arrowAimRingOpacity","%"],
  ["arrow-aim-ring-width","arrowAimRingWidth",""],["arrow-aim-ring-fade","arrowAimRingFade","%"],["arrow-aim-grid-size","arrowAimGridSize","×"],["arrow-aim-grid-width","arrowAimGridWidth","×"],["arrow-aim-opacity","arrowAimOpacity","%"],
  ["arrow-trail-length","arrowTrailLength",""],["arrow-trail-width","arrowTrailWidth",""],["arrow-trail-opacity","arrowTrailOpacity","%"],
  ["arrow-wobble-angle","arrowWobbleAngle","°"],["arrow-wobble-duration","arrowWobbleDuration"," s"],["arrow-wobble-frequency","arrowWobbleFrequency"," Hz"],["arrow-wobble-damping","arrowWobbleDamping",""],
  ["weapon-landing-depth","weaponLandingDepth","%"],
  ["arrow-target-opacity","arrowTargetOpacity","%"],["arrow-target-size","arrowTargetSize","%"],
  ["arrow-target-grid-width","arrowTargetGridWidth","×"],["arrow-target-grid-size","arrowTargetGridSize","×"],["arrow-target-ring-width","arrowTargetRingWidth","×"],["arrow-target-fade","arrowTargetFade","%"],
  ["arrow-hud-size","arrowHudSize","×"],["arrow-scale","arrowScale","×"],["arrow-length","arrowLength","×"],["arrow-speed","arrowSpeed",""],["arrow-strength","arrowStrength","%"],["arrow-arc","arrowArc",""],["arrow-no-fire-size","arrowNoFireSize",""],["arrow-no-fire-opacity","arrowNoFireOpacity","%"],["arrow-no-fire-fade","arrowNoFireFade","%"],["arrow-ring-width","arrowRingWidth","×"],["arrow-grid-width","arrowGridWidth","×"],["arrow-grid-size","arrowGridSize","×"],["arrow-spread","arrowSpread",""],["arrow-damage","arrowDamage"," HP"],["en-arrow-range","enArrowRangeBonus","%"],["en-starting-arrows","enStartingArrows",""],["en-arrow-damage","enArrowDamage"," HP"],["arrow-waves","arrowWaves",""],["en-arrow-waves","enArrowWaves",""],["arrow-wave-delay","arrowWaveDelay"," s"],["en-arrow-wave-delay","enArrowWaveDelay"," s"],["arrow-stagger","arrowStagger"," s"],
  ["grate-height","grateHeight","×"],["grate-frame-width","grateFrameWidth",""],["grate-gap","grateGap",""],["grate-frame-depth","grateFrameDepth",""],
  ["grate-slam-strength","grateSlamStrength","%"],
  ["grate-slam-angle","grateSlamAngle","°"],
  ["grate-slam-duration","grateSlamDuration"," s"],
  ["grate-slam-cycles","grateSlamCycles",""],
  ["grate-trigger-distance","grateTriggerDistance"," units"],["grate-opening-speed","grateOpeningSpeed","×"],["grate-size","grateSize","×"],["grate-box-size","grateBoxSize"," units"],["grate-box-edge-thickness","grateBoxEdgeThickness","×"],["grate-cell-size","grateCellSize","×"],["grate-depth","grateDepth","×"],
  ["destination-marker-size","destinationMarkerSize","×"],
  ["loot-charge-speed","lootChargeSpeed",""],
  ["energy-spin-speed","energySpinSpeed","°/s"],["energy-bob-height","energyBobHeight",""],["energy-bob-period","energyBobPeriod"," s"],
  ["energy-boost","energyBoost","×"],["energy-duration","energyDuration"," s"],["energy-radius","energyRadius",""],["energy-count","energyCount",""],
  ["bomb-radius","bombRadius",""],["bomb-blast-radius","bombBlastRadius",""],["bomb-ring-thickness","bombRingThickness",""],["bomb-damage","bombDamage"," HP"],
  ["bomb-pushback","bombPushback",""],["bomb-shake","bombShake",""],
  ["dynamite-count","dynamiteCount",""],["dynamite-delay","dynamiteDelay"," s"],
  ["dynamite-size","dynamiteSize","×"],["dynamite-radius","dynamiteRadius",""],
  ["dynamite-fuse","dynamiteFuse"," s"],["dynamite-blast","dynamiteBlast",""],
  ["dynamite-damage","dynamiteDamage"," HP"],["dynamite-pushback","dynamitePushback",""],
  ["bomb-count","bombCount",""],["bomb-debris-size","bombDebrisSize","×"],
  ["bomb-effect-size","bombEffectSize","×"],["bomb-debris-count","bombDebrisCount",""],
  ["bomb-smoke-count","bombSmokeCount",""],["bomb-smoke-duration","bombSmokeDuration"," s"],
  ["bomb-bob-height","bombBobHeight",""],["bomb-bob-period","bombBobPeriod"," s"],["bomb-spin-speed","bombSpinSpeed","°/s"],
  ["health-bob-height","healthBobHeight",""],["health-bob-period","healthBobPeriod"," s"],
  ["health-spin-speed","healthSpinSpeed","°/s"],["gem-size","gemSize","×"],["gem-shading","gemShading","%"],["gem-glow","gemGlow",""],["gem-spin-speed","gemSpinSpeed","°/s"],["gem-hover-height","gemHoverHeight",""],["gem-hover-amount","gemHoverAmount",""],["gem-sparkle-strength","gemSparkleStrength","×"],["gem-sparkle-size","gemSparkleSize",""],["gem-sparkle-rate","gemSparkleRate","Hz"],["gem-spawn-radius","gemSpawnRadius",""],["gem-spawn-interval","gemSpawnInterval","s"],["gem-spawn-initial-delay","gemSpawnInitialDelay","s"],["gem-spawn-jitter","gemSpawnJitter","s"],["gem-max-loose","gemMaxLoose",""],["gem-spawn-height","gemSpawnHeight",""],["gem-spawn-height-variation","gemSpawnHeightVariation","×"],["gem-flight-time","gemFlightTime","s"],["gem-pickup-radius","gemPickupRadius",""],["gem-stumble-rate","gemStumbleRate","×"],["gem-bounce-rate","gemBounceRate","Hz"],["gem-landing-bounce","gemLandingBounce",""],["gem-slam-strength","gemSlamStrength","×"],["gem-shaft-depth","gemShaftDepth",""],["gem-shaft-size","gemShaftSize","×"],["gem-shaft-rim","gemShaftRim",""],["gem-beam-height","gemBeamHeight",""],["gem-beam-width","gemBeamWidth","×"],["gem-beam-opacity","gemBeamOpacity",""],["gem-beam-fade","gemBeamFade","×"],["gem-beam-fade-randomness","gemBeamFadeRandomness","×"],["gem-beam-angle","gemBeamAngle","°"],["gem-beam-pulse","gemBeamPulse",""],["gem-beam-pulse-rate","gemBeamPulseRate","Hz"],["gem-beam-charge-time","gemBeamChargeTime","s"],["gem-beam-release-time","gemBeamReleaseTime","s"],["gem-beam-start-glow","gemBeamStartGlow","×"],["gem-beam-peak-glow","gemBeamPeakGlow","×"],["coin-shading","coinShading","%"],["coin-thickness","coinThickness","×"],["coin-bounce-height","coinBounceHeight",""],["coin-bounce-rate","coinBounceRate","×"],["coin-bounce-count","coinBounceCount",""],["coin-magnet-range","coinMagnetRange",""],["coin-pickup-range","coinPickupRange",""],["coin-magnet-speed","coinMagnetSpeed",""],["coin-spin-speed","coinSpinSpeed","°/s"],["coin-lifetime","coinLifetime"," s"],["coin-value","coinValue",""],["coin-drop-spacing","coinDropSpacing","×"],["square-bounce-delay","squareBounceDelay"," s"],["tall-bounce-delay","tallBounceDelay"," s"],
  ["tall-health","tallHealth",""],["square-count","squareCount",""],["tall-count","tallCount",""],["crate-count","crateCount",""],
  ["heal-fill-delay","healFillDelay"," s"],["heal-fill-time","healFillTime"," s"],["ch-bar-size","chHealthBarSize","×"],["en-bar-size","enHealthBarSize","×"],["ch-bar-offset","chHealthBarOffset",""],["en-bar-offset","enHealthBarOffset",""],["square-bar-size","squareHealthBarSize","×"],["tall-bar-size","tallHealthBarSize","×"],
  ["health-aura-intensity","healthAuraIntensity","×"],["health-aura-size","healthAuraSize","×"],["shield-aura-intensity","shieldAuraIntensity","×"],["shield-aura-size","shieldAuraSize","×"],["invincible-aura-intensity","invincibleAuraIntensity","×"],["invincible-aura-size","invincibleAuraSize","×"],["invincible-liquid-glow","invincibleLiquidGlow","×"],["health-liquid-glow","healthLiquidGlow","×"],["shield-liquid-glow","shieldLiquidGlow","×"],["invincible-duration","invincibleDuration"," s"],["invincible-speed","invincibleSpeed","×"],["invincible-radius","invincibleRadius",""],["invincible-count","invincibleCount",""],["shield-amount","shieldAmount"," HP"],["shield-count","shieldCount",""],["heal-amount","healAmount"," HP"],["pickup-radius","pickupRadius",""],["health-count","healthCount",""],
];
for(const field of ["health-count","shield-count","invincible-count","energy-count","refill-count","bomb-count","dynamite-count","square-count","tall-count","crate-count","ch-soldier-count"]){
  $("editor-counts-"+field).oninput=event=>{
    const target=$("editor-"+field);target.value=event.target.value;target.dispatchEvent(new Event("input",{bubbles:true}));
  };
}
for(const section of ["counts","arrows"]){
  $("editor-"+section+"-refill-amount").oninput=event=>{
    const amount=$("editor-refill-amount");
    amount.value=event.target.value;
    amount.dispatchEvent(new Event("input",{bubbles:true}));
  };
}
$("editor-arrows-refill-amount").oninput=e=>{blueprints[editWeaponKey("arrowsPerPickup")]=Number(e.target.value);refreshEditor()};
$("editor-weapon-library").onchange=e=>{
  closeShadePopup();
  blueprints.weaponSelection=e.target.value==="dagger"?1:0;
  arrowMode=false;aimPointer=null;aimPreview.hide();clearDestinationMarker("aim");
  countArrows=arrowCounter();countDaggers=arrowCounter();paintCounterFeedback($("volley-count"),0);
  refreshEditor();updateAttackChoice();
};
function updateWeaponEditorLabels(weapon){
  const panel=$("editor-weapon-library").closest(".editor-subgroup-content");
  for(const node of panel.querySelectorAll("[data-arrow-label]")){const original=node.dataset.arrowLabel;node.textContent=weapon==="dagger"?original.replace(/Arrowhead/g,"Blade").replace(/Head binding/g,"Guard").replace(/Tail binding/g,"Pommel").replace(/arrows/gi,m=>m[0]===m[0].toUpperCase()?"Daggers":"daggers").replace(/arrow/gi,m=>m[0]===m[0].toUpperCase()?"Dagger":"dagger"):original}
  for(const node of panel.querySelectorAll("[data-arrow-only]"))node.hidden=weapon==="dagger";
  for(const node of panel.querySelectorAll("[data-dagger-only]"))node.hidden=weapon!=="dagger";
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
for(const [id,baseKey] of blueprintFields)$("editor-"+id).oninput=event=>{
  const key=id==="refill-amount"?baseKey:editWeaponKey(baseKey);
  const value=Number(event.target.value);
  if(key==="grateSize"){
    const result=resizeEditorGrates(placedModels,blueprints,mapSize,mapDepth,value,gratePanel,applyBlueprintSettings);
    refreshEditor(true);
    const note=$("grate-layout-status");
    note.textContent=result.limited?`Map edge reached · ${result.verified}/${result.total} grates in sync`:`${result.verified}/${result.total} grates in sync · ${(result.factor*100).toFixed(1)}% of previous size`;
    if(result.verified!==result.total)console.warn("Grate layout resize mismatch",result);
    return;
  }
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
    if(key==="startingArrows")previewVolleys=value;
    if(key==="daggerStartingArrows")previewDaggers=value;
  }
  if(key==="enHordeMin")blueprints.enHordeMax=Math.max(blueprints.enHordeMin,blueprints.enHordeMax);
  if(key==="enHordeMax")blueprints.enHordeMin=Math.min(blueprints.enHordeMin,blueprints.enHordeMax);
  if(baseKey.startsWith("arrowWobble")&&editorSimulation&&embeddedArrows.length)embeddedArrows.at(-1).age=0;
  if(key==="bombRadius")blueprints.bombBlastRadius=Math.max(value,blueprints.bombBlastRadius);
  refreshEditor();
};
for(const type of ["health","bomb","energy","refill"]){
  const min=type+"DelayMin",max=type+"DelayMax",id="editor-"+type+"-delay-";
  $(id+"min").oninput=event=>{blueprints[min]=Math.min(Number(event.target.value),blueprints[max]-1);refreshEditor()};
  $(id+"max").oninput=event=>{blueprints[max]=Math.max(Number(event.target.value),blueprints[min]+1);refreshEditor()};
}
$("editor-loot-health").oninput=event=>{lootBoxHealth=Number(event.target.value);refreshEditor()};
$("editor-loot-delay-min").oninput=event=>{lootDelayMin=Math.min(Number(event.target.value),lootDelayMax-1);refreshEditor()};
$("editor-loot-delay-max").oninput=event=>{lootDelayMax=Math.max(Number(event.target.value),lootDelayMin+1);refreshEditor()};
$("editor-show-map-boundary").onchange=event=>{
  if(mode!=="editor"||!editorCamera||editingHome)return;
  editorCamera.showBoundary=event.target.checked;
  syncEditorBoundary();
};
$("editor-map-size").oninput=$("editor-map-depth").oninput=()=>{
  mapSize=Number($("editor-map-size").value);
  mapDepth=Number($("editor-map-depth").value);
  updateEditorCameraRange();updateFloorTiles();refreshEditor();
};
$("editor-thickness").oninput=event=>{ringThickness=Number(event.target.value);refreshEditor()};
$("editor-show-en-hud").onchange=event=>{showEnemyHordeHud=event.target.checked;refreshEditor()};
$("editor-hud-size").oninput=event=>{hordeHudSize=Number(event.target.value);refreshEditor()};
$("editor-hud-offset").oninput=event=>{hordeHudOffset=Number(event.target.value);refreshEditor()};
for(const orientation of ["landscape","portrait"]){
  $("editor-camera-offset-"+orientation).oninput=event=>{
    levelOffset[orientation]=Number(event.target.value);
    if(cameraOrientation()===orientation)applyCameraOffset();
    refreshEditor();
  };
  $("editor-zoom-"+orientation).oninput=event=>{
    levelZoom[orientation]=Number(event.target.value);
    syncLevelZoom();
    refreshEditor();
  };
}
for(const [id,set] of [["horde-count",v=>hordeCount=v],["spawn-separation",v=>spawnSeparation=v],["en-roam-interval",v=>enRoamInterval=v]])
  $("editor-"+id).oninput=event=>{set(Number(event.target.value));refreshEditor()};
for(const end of ["min","max"])$("editor-counts-en-"+end).oninput=event=>{const target=$("editor-en-soldier-"+end);target.value=event.target.value;target.dispatchEvent(new Event("input",{bubbles:true}))};
$("editor-en-soldier-min").oninput=event=>{soldierSettings.enSoldierMin=Number(event.target.value);soldierSettings.enSoldierMax=Math.max(soldierSettings.enSoldierMax,soldierSettings.enSoldierMin);refreshEditor()};
$("editor-en-soldier-max").oninput=event=>{soldierSettings.enSoldierMax=Number(event.target.value);soldierSettings.enSoldierMin=Math.min(soldierSettings.enSoldierMin,soldierSettings.enSoldierMax);refreshEditor()};
$("editor-show-navigation").onchange=event=>{showNavigation=event.target.checked;refreshEditor()};
$("editor-show-collision").onchange=event=>{showCollision=event.target.checked;refreshEditor()};
$("editor-show-rings").onchange=event=>{showRings=event.target.checked;refreshEditor()};
for(const [id,key] of [["ch-roam","showChRoamRing"],["en-roam","showEnRoamRing"],["attack","showAttackRing"],["detection","showDetectionRing"],["no-fire","showNoFireRing"],["evade","showEvadeRing"]])$("editor-show-"+id+"-ring").onchange=event=>{ringVisibility[key]=event.target.checked;refreshEditor()};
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
$("editor-grate-seamless").onchange=event=>{blueprints.grateSeamless=event.target.checked;invalidateGrates();refreshEditor(true)};
$("editor-grate-corner-marks").onchange=event=>{blueprints.grateCornerMarks=event.target.checked;saveGrateCornerPreference(globalThis.localStorage,blueprints.grateCornerMarks);refreshEditor()};
$("editor-grid-lines").onchange=event=>{blueprints.showGridLines=event.target.checked;refreshEditor()};
$("editor-fog").oninput=event=>{scene.fog.density=Number(event.target.value);refreshEditor()};
for(const [field,key] of [["en-sway","enSway"],["ch-sway","chSway"],["en-roam-speed","enRoamSpeed"],["en-seek-speed","enSeekSpeed"],["en-damage","enDamage"],["en-size","enSize"],["en-health","enHealth"],["ch-health","chHealth"],["ch-soldier-count","chSoldierCount"],["ch-roam-speed","chRoamSpeed"],["ch-seek-speed","chSeekSpeed"],["ch-damage","chDamage"],["ch-size","chSize"]]){
  $("editor-"+field).oninput=event=>{soldierSettings[key]=Number(event.target.value);refreshEditor()};
}
$("editor-coin-drop-min").oninput=event=>{blueprints.coinDropMin=Math.min(Number(event.target.value),blueprints.coinDropMax);refreshEditor()};
$("editor-coin-drop-max").oninput=event=>{blueprints.coinDropMax=Math.max(Number(event.target.value),blueprints.coinDropMin);refreshEditor()};
$("editor-reset").onclick=()=>{if(editingHome)endHomePreview();applyEditorSettings(defaultEditorSettings);updateFloorTiles();refreshEditor()};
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
      overheadPoint.y+=1.75*(stats.matchSkin?soldierSettings.chSize:soldierSettings.enSize);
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
    const field=element.querySelector("b");
    gameplayCounters.set(field,power,performance.now()/1000,{decimals:1,animate:mode==="playing"||mode==="editor"&&editorSimulation});
    element.style.transform="translate("+Math.round(x/visible)+"px,"+Math.round(top-5-hordeHudOffset)+"px) translate(-50%,-100%) scale("+hordeHudSize+")";
  }
}

function updateStats(animate=mode==="playing"||mode==="editor"&&editorSimulation){
  let count=0,power=0,health=0;
  for(const {userData:soldier} of followers){
    if(!soldier.alive)continue;
    count++;power+=soldier.attack;health+=soldier.maxHp;
  }
  const now=performance.now()/1000;
  for(const [id,value,decimals,suffix] of [
    ["army-count",count,0,""],["army-button-count",count,0,""],
    ["territory-count",campaign.conquered.size,0,"/7"],
    ["ch-kills",chKills,0,""],["ch-power",power,1,""],
    ["ch-max-hp",health,1,""],["coin-count",coinsCollected,0,""]
  ])gameplayCounters.set($(id),value,now,{animate,decimals,suffix});
}
let roundElapsed=0,lastDisplayedSecond=-1;
function beginSpectating(earned=coinsCollected,kills=chKills,elapsed=roundElapsed){
  // Block orders immediately, but hold the camera until the defeat fade finishes.
  spectating={target:null,watchAt:performance.now()+900};
  document.body.classList.add("defeat-fade");
  arrowMode=false;aimPointer=null;clearTacticalSelection();setHoveredEnemy(null);
  clearDestinationMarker(0);clearDestinationMarker("aim");
  if(coop)coop.pending=null;
  $("spectator-kills").textContent=kills;
  $("spectator-coins").textContent=earned;
  $("spectator-time").textContent=formatTime(Math.floor(elapsed));
}
function clearSpectator(){
  spectating=null;
  document.body.classList.remove("defeat-fade");
  $("spectator-status").hidden=true;
}
function spectatorFocus(){
  if(spectating.watchAt!==null){
    if(performance.now()<spectating.watchAt)return gameplayCameraFocus.clone();
    spectating.watchAt=null;
    $("spectator-status").hidden=false;
  }
  const living=coop?coop.game.units.filter(u=>u.hp&&!u.left):enemyHordes.filter(h=>h.soldiers.some(s=>s.userData.alive));
  const id=h=>coop?h.i+1:h.debugId;
  const target=living.find(h=>id(h)===spectating.target)??living[0];
  const next=target?id(target):0;
  if(next!==spectating.target||living.length!==spectating.count){
    spectating.target=next;spectating.count=living.length;
    $("spectator-label").textContent=target?"Spectating horde "+next+" · "+living.length+" left":"No surviving hordes";
  }
  if(!target)return gameplayCameraFocus.clone();
  return coop?new THREE.Vector3(target.x/10,GROUND_Y,target.z/10):
    hordeCenter(target.soldiers.filter(s=>s.userData.alive),target.position);
}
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
  clearSpectator();
  sounds.music.pause();
  clearTacticalSelection();
  const gemResult=coop?.game.gemControl;
  $("end-title").textContent=gemResult?gemResult.winner===-1?"Draw":gemResult.winner===coop.session.me?"Victory":"Defeat":"Time's up";
  $("end-gem-stat").hidden=!gemResult&&!soloGems;
  if(gemResult)$("end-gems").textContent=coop.game.units[coop.session.me].gems;
  else if(soloGems)$("end-gems").textContent=soloGems.collected;
  $("end-hero").textContent=heroes[activeHeroId-1].name;
  $("end-screen").querySelector(".hq-squad").style.setProperty("--tint","#"+blueprints.chHorde1Color.toString(16).padStart(6,"0"));
  $("end-kills").textContent=chKills;
  $("end-earned").textContent="+"+coinsCollected.toLocaleString("en-US");
  $("end-balance").textContent=(coop?coop.session.balance:progress.coins).toLocaleString("en-US");
  $("end-screen").classList.remove("hidden");
  $("hud").classList.add("hidden");
  $("end-home").focus();
}
function resetRunProgress(){coinsCollected=0;chKills=0;updateStats(false)}
let stage;
// Only Home stages recurring items in view. Their interactions and rewards
// still go through the Campaign models, objectives and collision handling.
function updateHomeItems(preview){
  if(!preview.ready)return;
  for(const slot of preview.items){
    if(slot.busy||slot.model?.userData.alive)continue;
    if(slot.model){
      slot.model=null;
      slot.at=totalTime+blueprints.homeDelayMin+rand()*(blueprints.homeDelayMax-blueprints.homeDelayMin);
    }
    if(totalTime<slot.at)continue;
    slot.at=totalTime+.5;
    const key=slot.keys[Math.floor(rand()*slot.keys.length)];
    const grates=liveGrates();
    const panels=gratePickups.has(key)?grates.filter(g=>Math.hypot(g.x-gameplayCameraFocus.x,g.z-gameplayCameraFocus.z)<blueprints.homeRadius+g.radius):[];
    const excluded=panels.length?[]:grates;
    const point=gameplayCameraFocus.clone();
    const allowed=p=>{
      point.set(p.x,GROUND_Y,p.z);
      if(Math.hypot(p.x-gameplayCameraFocus.x,p.z-gameplayCameraFocus.z)>blueprints.homeRadius)return false;
      const screen=point.clone().project(camera);
      if(Math.abs(screen.x)>.72||Math.abs(screen.y)>.62||!insideMap(point,campaignBounds(ITEM_MARGIN)))return false;
      if(enemyUnits.some(u=>u.userData.alive&&u.position.distanceToSquared(point)<9))return false;
      if(placedModels.some(m=>!m.userData.decalMesh&&!isGrate(m.userData.placedModelKey)&&!m.userData.coinPickup&&m.position.distanceToSquared(point)<12))return false;
      if(onGrate(excluded,point,.8))return false;
      return !preview.items.some(s=>s.pending&&s.pending.distanceToSquared(point)<12);
    };
    for(let i=0;i<24;i++){
      if(panels.length){
        if(!gratePoint(panels,rand,allowed,pickupPositions(preview.items.map(s=>s.pendingPickup))))break;
      }else{
        const angle=rand()*Math.PI*2,r=blueprints.homeRadius*Math.sqrt(rand());
        if(!allowed({x:gameplayCameraFocus.x+Math.cos(angle)*r,z:gameplayCameraFocus.z+Math.sin(angle)*r}))continue;
      }
      slot.pendingPickup=gratePickups.has(key)?point:null;
      slot.pending=point;
      slot.busy=true;
      createPlacedModel(key,point).then(model=>{
        model.userData.automaticLoot=true;
        if(panels.length?occupiedGrate(point,model):overlapsGrate(excluded,point,model)){removePickup(model);return}
        slot.model=model;
      }).catch(error=>{
        if(preview===homePreview)console.warn("Could not place backdrop item",error);
      }).finally(()=>{slot.busy=false;slot.pending=null;slot.pendingPickup=null});
      break;
    }
  }
}
function beginHomePreview(){
  invalidateGrates();
  // Park the untouched level so pressing Play is synchronous, even during
  // a volley or while a preview pickup is still loading.
  homePreview={approachLeft:1.6,followers,enemyUnits,enemyHordes,activeEncounter,
    pendingHordes,waveNumber,hordeRetryAt,rngState,models:placedModels.splice(0)};
  for(const obj of [...followers,...enemyUnits,...homePreview.models])battle.remove(obj);
  followers=[];enemyUnits=[];enemyHordes=[];
  rngState=(Math.random()*4294967296)>>>0;
  const preview=homePreview;
  refreshBackdrop();
  preview.cameraPosition=camera.position.clone();
  camera.position.sub(gameplayCameraFocus).multiplyScalar(100/blueprints.homeZoom).add(gameplayCameraFocus);
  camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
  camera.updateMatrixWorld(true);
  updateFloorTiles();
  const slots=(length,keys)=>{
    const enabled=spawnStates.filter(s=>keys.includes(s.key)&&blueprints[s.setting]>0).map(s=>s.key);
    return Array.from({length},()=>({keys:enabled.length?enabled:keys,at:0}));
  };
  preview.items=[
    ...slots(blueprints.homeBoxes,[SQUARE_KEY,TALL_KEY,CRATE_KEY]),
    ...slots(blueprints.homePickups,[HEALTH_KEY,SHIELD_KEY,ENERGY_KEY,INVINCIBLE_KEY,REFILL_KEY])
  ];
  obstacleRevision++;
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  spawnWave(openingPositions(gameplayCameraFocus,right,EN_DETECTION_RADIUS,blueprints.homeWaveSize,rand));
  restorePlacedModels().then(()=>{preview.ready=true;if(homePreview===preview)updateHomeItems(preview)});
}
function endHomePreview(){
  if(!homePreview)return;
  for(const model of [...placedModels])removePickup(model);
  clearEnemyHordes();
  updateParticles(Infinity);
  dust.update([],0,blueprints,false);
  lungeTrails.dispose();
  ({followers,enemyUnits,enemyHordes,activeEncounter,
    pendingHordes,waveNumber,hordeRetryAt,rngState}=homePreview);
  placedModels.push(...homePreview.models);
  invalidateGrates();
  for(const obj of [...followers,...enemyUnits,...placedModels])battle.add(obj);
  if(bombShakeStarted!==null)applyCameraOffset();
  camera.position.copy(homePreview.cameraPosition);
  camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
  camera.updateMatrixWorld(true);
  homePreview=null;
  updateFloorTiles();
  obstacleRevision++;
  for(const state of spawnStates){state.queue.length=0;state.retryAt=0}
  totalTime=0;shake=0;bombShakeStarted=null;
  acc=0;last=performance.now();
}


function openIslandPreview(){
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
}
// Both players run the same simulation. The relay owns the clock and command order.
let coop=null;
const matchKeys={coinCrate:COIN_CRATE_KEY,refill:REFILL_KEY,box:SQUARE_KEY,tall:TALL_KEY,crate:CRATE_KEY,bomb:BOMB_KEY,health:HEALTH_KEY,shield:SHIELD_KEY,speed:ENERGY_KEY,invincible:INVINCIBLE_KEY,coin:COIN_KEY};
async function startMultiplayer(session){
  // Gem Rush pins the server's published arena, never the browser's local draft.
  const gem=session.mode==="campaign-gem";
  // Gem Rush uses the published Crossroads layout (or the same packaged
  // Crossroads derivation on every peer), never a private editor snapshot.
  const sharedPrimary=release.level??originalLevel;
  const arena=withSharedHud(gem?(secondRelease.level??(sharedPrimary?makeCrossroads(sharedPrimary):bundledCopy)??sharedPrimary):bundledLevel,globalHud);
  let gemSource=null,gemMesh=null,layout=null;
  if(gem){
    await levelReady.catch(()=>{});
    try{gemMesh=await loadGemGeometry()}catch(error){
      console.warn("Gem GLB failed to load; using a cube for this session",error);
      gemMesh=new THREE.BoxGeometry(1,1,1);
      gemMesh.setAttribute("color",new THREE.Float32BufferAttribute(new Float32Array(gemMesh.attributes.position.count*3).fill(1),3));
    }
  }
  endHomePreview();
  const settings=arena?.settings??defaultEditorSettings;
  applyEditorSettings(settings);
  bindHero(settings,session.players[session.me]);
  if(gem){
    layout=gemArenaLayout(arena?.models??[],settings);
    for(const m of [...placedModels])removePickup(m);
    for(const record of layout.placements.filter(m=>isGrate(m.key)||m.key===DECAL)){
      try{
        const model=await createPlacedModel(record.key,record);
        if(record.adjustment)model.userData.adjustment=readAdjustment(record.adjustment);
        model.userData.automaticLoot=true;applyBlueprintSettings(model);
        if(record===layout.source){gemSource=model;model.userData.gemSpawner=true}
      }catch(error){console.warn("Gem Rush arena object unavailable",error)}
    }
  }
  start(true);
  const grates=layout?.grates??pickupGrates(arena?.models??[],blueprints);
  const placements=layout?.placements??arena?.models??[];
  const create=()=>campaignMatch(session.players,session.seed??0,settings,session.ai??0,grates,placements,session.mode);
  $("spectator-status").hidden=true;
  coop={session,create,game:create(),moves:session.moves??[],actors:new Map(),items:new Map(),groups:new Map(),
    base:performance.now()-session.tick*100,last:performance.now(),shown:-1,arrows:new Map()};
  for(const id of ["editor-open","pause","restart","companies","retry"])$(id).hidden=true;
  clearEnemyHordes();
  for(const a of companyAnchors.values())removeHordeRings(a);
  companyAnchors.clear();
  for(const s of followers)battle.remove(s);
  followers=[];
  for(const m of [...placedModels]){
    if(m.userData.decalMesh||isGrate(m.userData.placedModelKey))applyBlueprintSettings(m);
    else removePickup(m);
  }
  blueprints.roundSeconds=coop.game.limit/10;
  if(coop.game.gemControl)setupGemRushView(coop.game.gemControl,gemSource,gemMesh);
  campaignFrame(0);
  if(session.players.length>1){
    addEventListener("pagehide",()=>session.send("leave").catch(()=>{}),{once:true});
    syncOrders();
  }
}
async function syncOrders(){
  const c=coop,move=c.pending;c.pending=null;
  const sent=performance.now();
  try{
    const reply=await c.session.send("sync",{move,offset:c.moves.length});
    const now=performance.now();
    if(Number.isSafeInteger(reply.earned)&&Number.isSafeInteger(reply.balance)){
      coinsCollected=reply.earned;
      c.session.balance=reply.balance;
    }
    c.base+=(now-(now-sent)/2-reply.tick*100-50-c.base)*.25;
    if(reply.moves.length){
      c.moves.push(...reply.moves.filter(m=>m.length!==2||m[1]!==c.session.me));

      // Late delivery must produce the same outcome as an on-time order.
      if(reply.moves[0][0]<=c.game.tick){
        if(!c.replay||reply.moves[0][0]<=c.replay.tick)c.replay=c.create();
      }
    }
    c.last=now;
    c.confirmedTick=reply.tick;
    $("pause-status").hidden=true;
    if(reply.moves.some(m=>m.length===2&&m[1]===c.session.me)){
      c.solo=true;
      if(c.pending)c.moves.push([Math.max(reply.tick+4,c.game.tick+1),c.session.me,...c.pending]);
      return;
    }
  }catch{
    c.pending??=move;
    if(performance.now()-c.last>10000){
      c.solo=true;
      if(c.pending)c.moves.push([c.game.tick+1,c.session.me,...c.pending]);
      $("pause-status").hidden=true;return;
    }
    if(performance.now()-c.last>3500){
      $("pause-status").textContent="Reconnecting…";$("pause-status").hidden=false;
    }
  }
  if(mode!=="end")setTimeout(syncOrders,c.pending?0:65);
}
function setupGemRushView(state,source,geometry){
  // Reuse the real floor cutout, metal grate and its corner straps. Only the
  // dedicated source hinge follows the gem schedule; other grates are unchanged.
  const pickupView=createGemPickupView(battle,geometry.clone());
  const radius=new THREE.Mesh(new THREE.RingGeometry(state.radius-.035,state.radius,80),new THREE.MeshBasicMaterial({color:blueprints.gemColor,transparent:true,opacity:.23,side:THREE.DoubleSide,depthWrite:false}));
  radius.rotation.x=-Math.PI/2;radius.position.set(state.origin.x/10,GROUND_Y+.025,state.origin.z/10);battle.add(radius);
  coop.gemView={source,pickupView,radius};
  $("gem-stat").hidden=false;
  $("gem-rush-hud").hidden=false;
}
function paintGemRush(game,clock){
  const state=game.gemControl;if(!state||!coop.gemView)return;
  const {source,pickupView}=coop.gemView;
  const safeClock=Math.min(clock,game.tick+1);
  if(!source?.userData.adjustment?.gemShaft)source?.userData.hinge?.pose(gemHatchProgress(state,safeClock,game.drops.length));
  pickupView.update(game.drops,safeClock,blueprints,camera,GROUND_Y);
  const me=game.units[coop.session.me];
  gameplayCounters.set($("gem-rush-count"),me.gems,performance.now()/1000,{animate:true,decimals:0});
  const leader=game.units[state.leader];
  const max=Math.max(0,...game.units.filter(u=>u.hp&&!u.left).map(u=>u.gems));
  $("gem-rush-leader").textContent=leader?leader===me?"YOU LEAD":"HORDE "+(leader.i+1)+" · "+leader.gems+" ◆":"TOP SCORE · "+max+" / 10";
  $("gem-rush-countdown").textContent=leader?Math.max(0,Math.ceil((150-state.hold)/10))+"s":"";
  $("gem-rush-hud").classList.toggle("leading",leader===me);
}
function campaignFrame(dt){
  const {session,moves}=coop,clock=(performance.now()-coop.base)/100,t=Math.floor(clock);
  // Catch up late commands off-screen. Never rewind visible soldiers or rewards.
  if(coop.replay){
    const until=Math.min(t,coop.replay.limit),deadline=performance.now()+5;
    while(coop.replay.tick<until&&coop.replay.gemControl?.winner==null&&performance.now()<deadline)coop.replay.advance(coop.replay.tick+1,moves);
    if(coop.replay.tick>=until||coop.replay.gemControl?.winner!=null){coop.game=coop.replay;coop.replay=null;coop.shown=-1}
  }
  const game=coop.game;
  game.advance(Math.min(t,game.tick+12),moves);
  if(game.tick!==coop.shown){
    const previous=coop.lastEffectTick??-1;
    coop.lastEffectTick=Math.max(previous,game.tick);
    coop.shown=game.tick;
    for(const event of game.bursts)if(event.t>previous&&event.kind==="bomb"){
      showBlast(new THREE.Vector3(event.x/10,GROUND_Y,event.z/10));
    }
    const me=game.units[session.me],units=[],items=[];
    for(const u of game.units){
      const mine=u===me;
      // Appearance follows the queued hero. Ownership only controls team behaviour.
      for(const s of u.members){
        const strike=s.strike>previous;
        units.push([s.id,s.x*10,s.z*10,GROUND_Y*100,mine?1:u.i+2,s.hp,s.maxHp,u.damage,s.shield,u.stats,
          (s.yaw??0)*100,strike?10:0,s.hurt>previous?10:0,
          Math.max(0,u.energyUntil-game.tick)/10,Math.max(0,u.invincibleUntil-game.tick)/10,s.job,s.shieldAt>previous,s.healthAt>previous]);
      }
    }
    for(const b of game.items)if(b.alive)items.push([b.id,b.x*10,b.z*10,GROUND_Y*100,matchKeys[b.kind],b.hp,b.clicked>previous,b.hit>previous?b.attacker:null,b.fuseLeft,b.fuseDuration]);
    for(const coin of game.coins)items.push([coin.id,coin.x*10,coin.z*10,(GROUND_Y+(coin.y??0))*100,COIN_KEY,0]);
    applySnapshot({units,items,time:game.tick/10,duration:game.limit/10,kills:me.kills,coins:me.earned,end:!game.gemControl&&game.tick>=game.limit});
  }
  paintGemRush(game,clock);
  // A shared match cannot declare a predicted gem win until the relay has
  // returned all earlier moves and any late-order replay has finished.
  if(game.gemControl?.winner!=null&&!coop.replay&&(session.players.length===1||coop.solo||(coop.confirmedTick??-1)>=game.tick+3)){
    roundElapsed=blueprints.roundSeconds;updateClock(0);
  }
  const mine=game.units[session.me];
  if(!mine.hp&&!spectating&&mode==="playing")beginSpectating(mine.earned,mine.kills,game.tick/10);
  if(mine.hp&&spectating){
    // A replay with late inputs corrected a predicted elimination.
    clearSpectator();
  }
  const liveArrows=new Set();
  for(const shot of [...(game.arrows??[]),...(game.embeddedArrows??[])]){
    liveArrows.add(shot.id);
    let mesh=coop.arrows.get(shot.id);
    if(!mesh){mesh=createArrow(shot.weapon);coop.arrows.set(shot.id,mesh)}
    if(shot.expires){
      if(mesh.userData.landingShot!==shot){embedArrow(mesh,shot);mesh.userData.landingShot=shot}
      poseImpact(mesh,(clock-shot.expires)/10+embeddedSeconds);
      continue;
    }
    if(mesh.userData.landingShot){setArrowBuried(mesh,false);delete mesh.userData.impact;delete mesh.userData.landingShot;delete mesh.userData.shaftAxis}
    const point=visibleArrowPoint(shot,Math.max(0,(clock-shot.born)/10),camera,GROUND_Y);
    placeFlyingArrow(mesh,point);
  }
  for(const [id,mesh] of coop.arrows)if(!liveArrows.has(id)){battle.remove(mesh);coop.arrows.delete(id)}
  // Play the six actual Campaign poses between relay updates, including short dashes.
  const phase=Math.max(0,Math.min(6,(clock-game.tick)*6));
  const index=Math.min(5,Math.floor(phase)),k=index*4,alpha=phase-index;
  for(const u of game.units)for(const member of u.members){
    const s=coop.actors.get(member.id),path=member.motion;
    if(!s||!path)continue;
    const x=path[k]+(path[k+4]-path[k])*alpha,z=path[k+1]+(path[k+5]-path[k+1])*alpha;
    s.userData.velocity.set((path[k+4]-path[k])/SOLDIER_STEP,0,(path[k+5]-path[k+1])/SOLDIER_STEP);
    s.userData.netLunge=!!path[k+7];
    s.position.set(x,GROUND_Y,z);
    s.rotation.y=path[k+2]+(path[k+6]-path[k+2])*alpha;
  }
  for(const coin of game.coins){
    const model=coop.items.get(coin.id)?.model;
    if(!model||!coin.path)continue;
    const i=index*3,path=coin.path;
    model.position.set(path[i]+(path[i+3]-path[i])*alpha,GROUND_Y+path[i+1]+(path[i+4]-path[i+1])*alpha,path[i+2]+(path[i+5]-path[i+2])*alpha);
    updateCoinShadow(model);
  }
  const anchor=ensureCompanyAnchor(0),local=game.units[session.me];
  anchor.position.set(local.x/10,GROUND_Y,local.z/10);
  updateHordeRings(anchor,anchor.position,followers.length>0);
  for(const h of coop.groups.values()){
    h.position.copy(hordeCenter(h.soldiers,h.position));
    updateHordeRings(h,h.position,h.soldiers.length>0);
  }
  updateBlueprintAnimations(dt);updateActorCombatAnimations(dt);updateActorHealthWidgets(dt);updateParticles(dt);
}
function applySnapshot(data){
  if(!Array.isArray(data.units)||!Array.isArray(data.items))return;
  const alive=new Set(),items=new Set();
  const first=!coop.ready;coop.ready=true;
  for(const [id,x,z,y,team,hp,maxHp,attack,shield,skin,yaw,strike,hurt,speed,inv,job,shielded,healed] of data.units){
    alive.add(id);
    let s=coop.actors.get(id);
    const spawned=!s;
    if(!s){
      const color=skin.chHorde1Color;
      s=makeUnit(team===1?"player":FACTION.CORAL,color,skin);
      if(team===1){followers.push(s);updateCompanyBodyColor(s)}
      else{
        if(!coop.groups.has(team)){
          const h=makeHordeAnchor(new THREE.Vector3(),EN_ROAM_RADIUS,EN_DETECTION_RADIUS,color,true);
          h.soldiers=[];h.color=color;h.matchUnitIndex=team-2;enemyHordes.push(h);coop.groups.set(team,h);
        }
        s.userData.horde=coop.groups.get(team);s.userData.horde.soldiers.push(s);enemyUnits.push(s);
      }
      s.position.set(x/100,y/100,z/100);battle.add(s);coop.actors.set(id,s);
    }
    const previousHp=s.userData.hp;
    Object.assign(s.userData,{hp,maxHp,shield,netLoot:job});
    if(hurt||(!spawned&&previousHp>hp)){
      s.userData.bodyDamageAt=totalTime;s.userData.hitPulse=1;
      showActorHealth(s,previousHp);
      burst(s.position,team===1?"coral":"player");
      if(!reducedMotion&&waveSpawnIsVisible(s.position))shake=.07;
    }
    if(shielded)s.userData.shieldPickupAt=totalTime;
    if(healed||(!spawned&&previousHp<hp)){
      markHealed(s,totalTime,previousHp,blueprints);s.userData.bodyHealAt=totalTime;
    }
    const owner=s.userData.horde??playerPickupEffects;
    owner.energyUntil=totalTime+speed;owner.invincibleUntil=totalTime+inv;
    s.rotation.y=yaw/100;
    Object.assign(s.userData,{attack,attackAnim:strike?1:s.userData.attackAnim,damageAnim:hurt?1:s.userData.damageAnim,netId:id});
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
    }
  }
  for(const [id,x,z,y,key,hp,clicked,attacker,fuseLeft,fuseDuration] of data.items){
    if(!builtinModels.has(key))continue;
    items.add(id);
    let entry=coop.items.get(id);
    if(!entry){
      entry={};coop.items.set(id,entry);
      createPlacedModel(key,{x:x/100,z:z/100},key===COIN_KEY).then(m=>{
        if(coop.items.get(id)!==entry)return removePickup(m);
        entry.model=m;m.userData.netId=id;m.userData.automaticLoot=true;
        if(key!==COIN_KEY&&key!==BOMB_KEY)queueLootIndicator(m);
      }).catch(()=>coop.items.delete(id));
    }
    if(entry.model){
      const m=entry.model;
      m.position.set(x/100,y/100,z/100);
      if(key===BOMB_KEY)Object.assign(m.userData,{fuseLeft,fuseDuration});
      if(key===COIN_KEY)updateCoinShadow(m);
      if(clicked)m.userData.clickEffectAt=totalTime;
      const previousHp=m.userData.hp;
      m.userData.hp=hp;
      if(m.userData.obstacle&&previousHp>hp){
        m.userData.boxDamageAt=totalTime;
        const striker=coop.actors.get(attacker);
        if(striker)spawnBoxHitDebris(m,striker);
        showActorHealth(m,previousHp);
        m.userData.bounceTime=0;
      }
    }
  }
  for(const [id,e] of coop.items)if(!items.has(id)){
    if(e.model){
      if(e.model.userData.interactable)shatterSoldier(e.model);
      removePickup(e.model);
    }
    coop.items.delete(id);
  }
  if(first&&followers.length){
    gameplayCameraFocus.copy(playerCenter());
    camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  }
  // Only the multiplayer service awards persistent coins in a shared match.
  chKills=data.kills||0;updateStats();blueprints.roundSeconds=data.duration;
  roundElapsed=data.end?blueprints.roundSeconds:Math.max(0,data.time);
  // Gem result is settled in campaignFrame after the relay confirms the clock.
  if(coop.game.gemControl?.winner!=null)roundElapsed=Math.min(roundElapsed,Math.max(0,blueprints.roundSeconds-.1));
  updateClock(0);
}
function randomizeCampaignStart(){
  const grates=liveGrates();
  const fixedRecords=placedModels.filter(m=>m.userData.placedModelKey===FIXED_GRATE_KEY)
    .map(m=>({key:FIXED_GRATE_KEY,x:m.position.x,z:m.position.z,adjustment:m.userData.adjustment}));
  grates.push(...fixedRecords.map(m=>fixedGrateFootprint(m,blueprints)).filter(Boolean));
  // Retry can begin before the level's models have finished loading.
  if(!lootModelsReady||missingPlacements){
    let records=bundledLevel?.models??[];
    try{if(localLevel.models)records=JSON.parse(localLevel.models)}catch{}
    if(Array.isArray(records)){
      const valid=records.filter(r=>r&&!(Number.isFinite(r.hp)&&r.hp<=0));
      grates.push(...pickupGrates(valid,blueprints),...valid.map(m=>fixedGrateFootprint(m,blueprints)).filter(Boolean));
    }
  }
  const origin=new THREE.Vector3(),forward=new THREE.Vector3(0,0,-1);
  const slots=followers.map((unit,i)=>formationSlot(i,followers.length,origin,forward));
  let radius=0;
  followers.forEach((unit,i)=>{
    const half=unit.userData.collisionHalf;
    radius=Math.max(radius,slots[i].length()+Math.hypot(half.x,half.z));
  });
  const point=campaignSpawn(campaignBounds(),grates,radius,enemyHordes.map(h=>h.position),
    Math.max(EN_DETECTION_RADIUS,CH_ATTACK_RADIUS)+EN_ROAM_RADIUS+CH_ROAM_RADIUS+4);
  if(!point)return false;
  STARTING_POSITION.set(point.x,GROUND_Y,point.z);
  followers.forEach((unit,i)=>{
    unit.position.copy(STARTING_POSITION).add(slots[i]);
    unit.userData.roamTarget=null;
  });
  settleCompanyAnchors();
  gameplayCameraFocus.copy(playerCenter());
  camera.position.copy(gameplayCameraFocus).add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  camera.lookAt(gameplayCameraFocus.x,.4,gameplayCameraFocus.z);
  camera.updateMatrixWorld(true);
  updateFloorTiles();
  return true;
}
function start(multiplayer=false,editor=false){
  selectInventorySlot(arrowButton);
  for(const key of supplies.keys())setStock(key,0);
  countArrows=arrowCounter();perfectRefundTotal=0;countDaggers=arrowCounter();daggerRefundTotal=0;$("volley-count").classList.remove("perfect-refund");paintCounterFeedback($("volley-count"),0);
  countDaggers=arrowCounter();daggerRefundTotal=0;
  if(!multiplayer){campaignVolleys=blueprints.startingArrows;campaignDaggers=blueprints.daggerStartingArrows}
  clearSpectator();
  endHomePreview();
  stage?.dispose();stage=null;
  if(!multiplayer&&activeHeroId!==progress.choice){
    bindHero(savedEditorSettings);
    markActiveHero();
    resetPlayerArmyAfterDefeat();
  }
  if(!multiplayer&&!editor&&!randomizeCampaignStart()){
    alert("No clear starting area found for the CH horde. Make room away from grates in the level editor.");
    return false;
  }
  updateClock(0);
  mode="playing";for(const model of placedModels)if((model.userData.interactable||model.userData.healthPickup||model.userData.shieldPickup||model.userData.invinciblePickup||model.userData.dynamitePickup||model.userData.refillPickup||model.userData.energyPickup)&&model.userData.alive)queueLootIndicator(model);$("title-screen").classList.add("hidden");$("hud").classList.remove("hidden");syncPauseStatus();setActionIcon("sound",audioOn?"sound":"mute",audioOn?STR.audioOn:STR.audioOff);updateStats(false);sounds.music.play().catch(()=>{});}

let checkingRelease=false;
async function launchCareerLevel(level){
  if(mode!=="title")return;
  if(!(level===1?primaryLevel:careerCopy))throw Error("This level is unavailable.");
  if(level===2&&readLevelCopies(localStorage)?.design!==CROSSROADS_VERSION){
    // Snapshot the exact preview so later Level 1 publishes cannot modify
    // the duplicate. This does not write the shared Level 1 draft.
    installLevelCopyDesign(localStorage,checkLevel(structuredClone(primaryLevel??careerCopy)),checkLevel(structuredClone(careerCopy)),CROSSROADS_VERSION);
  }
  // A separate URL identifies the active level across retry/reload without
  // touching the shared editor draft, saved level 1, or multiplayer settings.
  location.assign(careerLevelURL(location.href,level));
}
async function beginRound(training){
  if(checkingRelease||mode!=="title")return;
  checkingRelease=true;
  try{
    if(await newReleaseAvailable(careerTwo?secondRelease.version:release.version,hudRevision,careerTwo?2:1)){
      sessionStorage.setItem("crownwake.restart",training?"training":"1");
      location.reload();
      return;
    }
  }catch{ /* Private browsing may block session storage. */ }
  finally{checkingRelease=false}
  if(mode!=="title")return;
  start(false,training);
  if(training){openEditor();$("editor-live-preview").click()}
}
$("training").onclick=()=>{$("menu-panel").close();beginRound(true)};
$("begin").onclick=()=>beginRound(false);
$("retry").onclick=()=>$("restart").click();
$("spectator-home").onclick=$("game-home").onclick=$("end-home").onclick=()=>{
  if(careerRun)location.replace(careerLevelURL(location.href,0));else location.reload();
};
const lootIndicators=new Map();
let restart;
try{restart=sessionStorage.getItem("crownwake.restart");sessionStorage.removeItem("crownwake.restart")}catch{}
if(careerRun||source||restart==="1"||restart==="training"){
  start(false,Boolean(source)||restart==="training");
  if(source||restart==="training")openEditor();
  if(!source&&restart==="training")$("editor-live-preview").click();
}

function hasActiveDuels(){
  return followers.some(soldier=>soldier.userData.alive&&soldier.userData.lockedTarget?.userData.alive);
}


function queueLootIndicator(model){
  if(homePreview)return;
  if(lootIndicators.has(model)||model.userData.lootIndicatorShown)return;
  model.userData.lootIndicatorShown=true;
  const element=document.createElement("span");element.className="loot-indicator";
  const alert=document.createElement("span");alert.className="loot-alert";alert.textContent="!";element.append(alert);
  $("loot-indicators").append(element);lootIndicators.set(model,{element,started:null});
}
// The bundled level normally shows only the glow. Add the thin line for
// landscape play on touch devices, respecting editor and saved settings.
function usePhoneEdgeLines(){
  return mode!=="editor" && viewWidth>viewHeight && touchDisplay.matches &&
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
    const edgeX=x*scale,edgeY=y*scale,vertical=Math.abs(edgeX)>=halfWidth-.5,margin=edgeMargin(vertical?viewHeight:viewWidth,length,
      lootIndicatorSettings.lootAlertShow?(vertical?lootIndicatorSettings.lootAlertHeight:lootIndicatorSettings.lootAlertWidth):0);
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
    const horizontalMargin=edgeMargin(viewWidth,length,showEnemyAlert?enemyAlertWidth:0);
    const verticalMargin=edgeMargin(viewHeight,length,showEnemyAlert?enemyAlertHeight:0);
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
// Use the firing origin, which can differ from the movement or detection anchor.
function syncNoFireRing(anchor,units,enemy){
  const ring=anchor.noFireRing;
  ring.visible=showRings&&ringVisibility.showNoFireRing&&mode!=="title"&&anchor.ringsActive!==false;
  if(!ring.visible)return;
  const living=units.filter(s=>s.userData.alive);
  if(!living.length){ring.visible=false;return}
  const center=enemy?hordeCenter(living,anchor.position):mainBodyCenter(living,anchor.position);
  const b=activeWeaponSettings(),radius=Math.round(b.arrowNoFireSize/2)*floorCellSize;
  if(radius<=0){ring.visible=false;return}
  if(enemy){
    syncVolleyBoundaryAppearance(ring,b);
    ring.scale.setScalar(radius*2);
  }else if(ring.scale.x!==radius||ring.userData.thickness!==ringThickness){
    ring.geometry.dispose();
    ring.geometry=new THREE.RingGeometry(Math.max(0,1-ringThickness/radius),1,96);
    ring.scale.setScalar(radius);
    ring.userData.thickness=ringThickness;
  }
  ring.position.set(center.x,GROUND_Y+.031,center.z);
}
const triggerControl=$("editor-grate-trigger-distance");
function showTriggerBounds(model,visible){
  const d=model.userData;
  if(d.triggerOverlay)d.triggerOverlay.visible=visible;
  if(!visible)return;
  const distance=blueprints.grateTriggerDistance;
  const key=[distance,d.transformSignature,d.openingLayout].join(":");
  if(d.triggerOverlay?.userData.key===key)return;
  const positions=[],colors=[];
  const point=new THREE.Vector3();
  model.updateWorldMatrix(true,false);
  const inverse=model.matrixWorld.clone().invert();
  d.hinge.previewBounds(distance,(content,x,z,hx,hz,pad)=>{
    function outline(w,h,tint){
      const color=new THREE.Color(tint);
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const m=content.matrixWorld.elements;
      const tx=Math.min(.04/Math.hypot(m[0],m[2]),w*.2);
      const tz=Math.min(.04/Math.hypot(m[8],m[10]),h*.2);
      for(const [u,v] of corners)for(const sign of [-1,1]){
        point.set(x+u*(w+sign*tx),0,z+v*(h+sign*tz)).applyMatrix4(content.matrixWorld).applyMatrix4(inverse);
        positions.push(point.x,.06,point.z);
        colors.push(color.r,color.g,color.b);
      }
    }
    if(distance>0)outline(hx+pad.x,hz+pad.z,0xffbd32);
    outline(hx,hz,0xff423a);
  });
  const geometry=new THREE.BufferGeometry(),indices=[];
  for(let i=0;i<positions.length/3;i+=8)for(let j=0;j<8;j+=2){
    const a=i+j,b=i+(j+2)%8;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  if(!d.triggerOverlay){
    const overlay=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,
      vertexColors:true,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
    }));
    overlay.renderOrder=65;overlay.raycast=()=>{};
    model.add(overlay);d.triggerOverlay=overlay;
  }else{
    d.triggerOverlay.geometry.dispose();
    d.triggerOverlay.geometry=geometry;
  }
  d.triggerOverlay.userData.key=key;
}
function updateDebugVisuals(){
  const previewTriggers=mode==="editor"&&!triggerControl.closest("details:not([open]),[hidden],.hidden");
  for(const anchor of companyAnchors.values())anchor.noFireRing.visible=false;
  for(const horde of enemyHordes)syncNoFireRing(horde,horde.soldiers,true);
  const visible=mode==="editor"||debugActive;
  gridGroundMaterial.emissive.setHex(visible&&showNavigation?0x215c3a:0x000000);
  gridGroundMaterial.emissiveIntensity=.3;
  for(const model of placedModels){
    if(model.userData.hinge&&model.userData.updateGrate)showTriggerBounds(model,previewTriggers&&model.userData.openingCount>0);
    const {bombRing,blastRing,detectionPulse}=model.userData;
    if(model.userData.armedDynamite)updateFuse(model.userData,blueprints,reducedMotion);
    if(bombRing){
      updateFuse(model.userData,blueprints,reducedMotion);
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
  const objectiveNames={gem:"Seeking gem",health:"Seeking health",investigate:"Checking signal",loot:"Looting"};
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
    const state=chFights?"Fighting CH":enFights?"Fighting EN":horde.gemTarget?objectiveNames.gem:horde.targetCompany!=null?"Chasing CH":horde.targetHorde?"Chasing EN":horde.debugNearEdge?"Returning from edge":objectiveNames[horde.objective?.kind]??(horde.roamDestination?"Travelling":"Roaming");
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
const landscapeBrowser=matchMedia("(orientation:landscape) and (pointer:coarse) and (display-mode:browser)");
let frameInset=0;
function alignGameFrame(){
  if(!landscapeBrowser.matches||window.visualViewport?.scale>1.01)return;
  const style=document.documentElement.style;
  // A temporary negative offset also shortens the document's scroll range.
  // Restore the full range before retrying the native scroll.
  if(parseFloat(style.getPropertyValue("--frame-fallback")))style.removeProperty("--frame-fallback");
  resetFrameScroll(window,frameInset);
  const fallback=Math.min(0,window.scrollX-frameInset)+"px";
  if(style.getPropertyValue("--frame-fallback")!==fallback)style.setProperty("--frame-fallback",fallback);
}
function resize(){
  const root=document.documentElement;
  if(landscapeBrowser.matches){
    const style=getComputedStyle(root);
    const frame=landscapeFrame(root.clientWidth,root.clientHeight,window.visualViewport,
      parseFloat(style.getPropertyValue("--cutout-left"))||0,
      parseFloat(style.getPropertyValue("--cutout-right"))||0,
      Math.max(screen.width,screen.height));
    if(frame.width&&frame.height&&!(window.visualViewport?.scale>1.01)){
      root.style.setProperty("--frame-width",frame.width+"px");
      root.style.setProperty("--frame-height",frame.height+"px");
      frameInset=frame.left;
    }
  }else if(root.style.getPropertyValue("--frame-width")){
    frameInset=0;
    for(const key of ["--frame-width","--frame-height","--frame-fallback"])root.style.removeProperty(key);
  }
  const width=viewport.clientWidth,height=viewport.clientHeight;
  const paintWidth=canvas.clientWidth,dpr=battlePixelRatio(paintWidth,height);
  const previousLeft=leftExtension;
  leftExtension=-canvas.offsetLeft;
  // A rotation can change the scroll origin even if the frame size is unchanged.
  alignGameFrame();
  if(!width || !height || !paintWidth || (width===viewWidth && height===viewHeight && paintWidth===surfaceWidth && previousLeft===leftExtension && dpr===renderer.getPixelRatio()))return;
  viewWidth=width;
  viewHeight=height;
  syncLevelZoom();
  surfaceWidth=paintWidth;
  renderer.setDrawingBufferSize(surfaceWidth,height,dpr);
  applyCameraOffset();
  if(mode==="editor")updateEditorCameraRange();
  if(mode!=="map")updateFloorTiles();
}
if(window.ResizeObserver){
  let resizeQueued=false;
  const observer=new ResizeObserver(()=>{
    if(resizeQueued)return;
    resizeQueued=true;
    requestAnimationFrame(()=>{resizeQueued=false;resize()});
  });
  observer.observe(document.documentElement);
  observer.observe(viewport);
  observer.observe(canvas);
  observer.observe($("inset-meter"));
}
window.addEventListener("resize",resize);
window.visualViewport?.addEventListener("resize",resize);
// iOS can restore a horizontal scroll offset after the last resize event.
window.addEventListener("scroll",alignGameFrame,{passive:true});
window.visualViewport?.addEventListener("scroll",alignGameFrame,{passive:true});
// iOS updates the viewport, safe areas and browser bars at different points
// in the rotation. Re-measure after layout and after the toolbar transition.
const settleViewport=frameSettler(window,resize);
window.addEventListener("pageshow",settleViewport);
window.addEventListener("orientationchange",()=>{touches.cancel();settleViewport()});
screen.orientation?.addEventListener?.("change",settleViewport);
landscapeBrowser.addEventListener("change",settleViewport);
document.addEventListener("fullscreenchange",settleViewport);
resize();
const showViewport=new URLSearchParams(location.search).has("viewport");
if(showViewport){
  viewport.classList.add("viewport-debug");
}
const dev=new URLSearchParams(location.search).has("dev");if(dev)$("dev").style.display="block";
let frames=0,fps=0,fpsAt=performance.now(),acc=0,last=performance.now();const STEP=SOLDIER_STEP;
let revealBattle;
export const firstBattleFrame=new Promise(resolve=>{revealBattle=resolve});
function loop(now){
  const inMenu=mode==="title"&&!document.hidden;
  if(inMenu&&$("title-screen").dataset.view==="room"&&!stage&&!$("menu-stage").hidden)openIslandPreview();
  const preview=inMenu&&$("title-screen").dataset.view==="home"&&!$("menu-panel").open&&lootModelsReady;
  if(document.hidden||(mode==="title"&&!preview)||mode==="end"){last=now;requestAnimationFrame(loop);return}
  if(preview){
    // Keep the idle menu inexpensive, but let volleys render up to 60 fps.
    const previewHz=arrowProjectiles.length&&!reducedMotion?60:(touchDisplay.matches?20:30);
    if(now-last<1000/previewHz-.6){requestAnimationFrame(loop);return}
    if(!homePreview)beginHomePreview();
  }
  refreshEffectPreview(now/1000);
  const profile=mode==="editor"&&editorSimulation&&!document.hidden;
  const frameStart=profile?performance.now():0,frameMs=now-last;
  requestAnimationFrame(loop);
  const simulating=mode==="playing"||(mode==="editor"&&editorSimulation&&!editorDrag)||(preview&&!reducedMotion);
  const frame=Math.min(.05,frameMs/1000);last=now;acc+=frame;
  if(simulating)totalTime+=frame;
  if(mode==="playing"&&!coop)updateClock(Math.max(0,frameMs)/1000);
  const gp0=navigator.getGamepads?.()[0], padDown=!!gp0?.buttons?.[0]?.pressed;
  if(!coop&&padDown&&!padPrev.has(0)&&mode!=="editor"){mode==="map"?closeMap():mode==="playing"&&openMap()} padDown?padPrev.add(0):padPrev.delete(0);
  const simulationStart=profile?performance.now():0;
  if(coop){acc=0;campaignFrame(frame)}
  while(acc>=STEP){if(simulating)updateBattle(STEP*tacticalCommandScale(selectedCompanyId!==null));acc-=STEP}
  const simulationMs=profile?performance.now()-simulationStart:0;
  const mapMode=mode==="map";
  let focus,desired,cut=false;
  if(mapMode){
    focus=new THREE.Vector3(0,0,-1);desired=new THREE.Vector3(10,31,26);
  }else if(mode==="editor"){
    focus=editorCamera.focus;desired=camera.position.clone();
  }else if(mode==="paused"||preview){
    focus=gameplayCameraFocus;desired=camera.position.clone();
  }else{
    const previousTarget=spectating?.target;
    const tracked=spectating?spectatorFocus():playerCenter().clone();
    cut=!!spectating&&spectating.target!==0&&spectating.target!==previousTarget;
    const focusEase=cut?1:1-Math.pow(.006,frame);
    gameplayCameraFocus.lerp(edgeFocus(tracked,coop?coop.game.bounds:campaignBounds(),cameraZoom,camera.aspect,levelOffset[cameraOrientation()],camera.zoom),focusEase);
    focus=gameplayCameraFocus;
    desired=focus.clone().add(new THREE.Vector3(11,18,18).multiplyScalar(1/cameraZoom));
  }
  camera.position.lerp(desired,cut?1:1-Math.pow(.001,frame));const look=focus.clone();look.y=mapMode?0:.4;camera.lookAt(look);
  if(!mapMode){sun.position.set(focus.x,0,focus.z).add(sunlightOffset);sun.target.position.set(focus.x,0,focus.z);fitVisibleSoldierShadows()}
  if(preview)shake=0;
  if(shake>0&&mode!=="paused"){camera.position.x+=(rand()-.5)*shake;camera.position.y+=(rand()-.5)*shake;shake*=.83}
  if(bombShakeStarted!==null){
    const strength=preview?blueprints.homeBombShake:blueprints.bombShake;
    const offset=(preview||mode==="playing")&&!reducedMotion&&bombShakeOffset(totalTime-bombShakeStarted,strength,Math.min(viewWidth,viewHeight));
    if(offset)applyCameraOffset(offset.x,offset.y);
    else{bombShakeStarted=null;applyCameraOffset()}
  }
  if(mode==="playing"||mode==="editor")updateFloorTiles();
  if(mode==="editor"&&!editorSimulation&&!editorDrag)updateBlueprintAnimations(frame);
  for(const flag of flags)flag.rotation.y=-.12+Math.sin(totalTime*2+flag.id)*.08;
  for(const actor of followers){
    const anchor=companyAnchors.get(actor.userData.companyId);
    const assigned=coop?!!actor.userData.netLoot:anchor?.lootTarget?.userData.alive&&anchor.lootTeam?.includes(actor);
    const selected=(selectedCompanyId!==null&&actor.userData.companyId===selectedCompanyId)||assigned;
    updateCompanyBodyColor(actor);
    updateSoldierFeedback(actor,selected,totalTime,camera,viewHeight,soldierSettings.chSize,bodyEffectsFor(actor));
  }
  for(const actor of enemyUnits){updateEnemyBodyColor(actor);updateSoldierFeedback(actor,false,totalTime,camera,viewHeight,actor.userData.matchSkin?soldierSettings.chSize:soldierSettings.enSize,bodyEffectsFor(actor))}
  if(selectedPlacement)gizmo.update();
  // The V1 broad face is local XY. Keep the authored tilt inside the facing pivot.
  for(const model of placedModels){
    const d=model.userData;
    if(!d.refillPickup)continue;
    if(d.refillDagger){const dagger=activeWeapon()==="dagger";d.refillDagger.visible=dagger;d.refillArrow.visible=!dagger}
    d.bounceGroup.quaternion.copy(camera.quaternion);
    d.bounceGroup.scale.setScalar(blueprints.refillSize);
    d.bounceGroup.position.y=.22+blueprints.refillFloat*(1+(reducedMotion?0:Math.sin(totalTime*2.8+model.id)));
    for(const material of d.feathers)material.emissiveIntensity=blueprints.refillGlow;
  }
  updateDestinationMarkers();
  arrowView.set(0,0,1).applyQuaternion(camera.quaternion);
  arrowRight.set(1,0,0).applyQuaternion(camera.quaternion);
  arrowUp.set(0,1,0).applyQuaternion(camera.quaternion);
  arrowShadows.count=0;
  predictions.clear();
  volleyQueue.collectPending(predictions);
  coop?.game.collectPendingPredictions?.(predictions);
  arrowTrails.begin(blueprints,camera);daggerTrails.begin(weaponSettings(blueprints,"dagger"),camera);
  // All shooters share one depth reference, even across staggered releases.
  // Sample the continuous arc at display time, including the fraction of
  // a physics tick left over. Freeze the last sample when paused.
  const flightRemainder=acc*tacticalCommandScale(selectedCompanyId!==null);
  for(const shot of arrowProjectiles){
    if(simulating)shot.displayTime=Math.max(shot.displayTime??0,shot.elapsed+flightRemainder);
    const time=shot.displayTime??shot.elapsed;
    predictions.add(shot.prediction);
    if(time<shot.delay)continue;
    placeFlyingArrow(shot.mesh,visibleArrowPoint(shot,time,camera));
    drawArrow(shot.mesh,look);
  }
  for(const {mesh} of embeddedArrows)drawArrow(mesh,look);
  if(coop)for(const mesh of coop.arrows.values())drawArrow(mesh,look);
  if(coop)for(const shot of coop.game.arrows??[]){
    if(shot.prediction)predictions.add(shot.prediction);
  }
  drawPredictions();
  arrowTrails.end();daggerTrails.end();
  if(arrowShadows.count)arrowShadows.instanceMatrix.needsUpdate=true;
  updateAttackChoice();
  gameplayCounters.tick(performance.now()/1000);
  updateEnemyIndicators();updateLootIndicators();updateDebugVisuals();updateCoinRangeRings();
  updateEditorCirclePreview();
  updateGemEditorPreview(performance.now());
  updateSoloGems(now,frame);
  // One cheap uniform/transform update per shaft, no new geometry per frame.
  for(const model of gemShaftBeams){
    const live=coop?.gemView?.source===model&&coop.game.gemControl;
    const strength=live?gemBeamProgress(live,Math.min((performance.now()-coop.base)/100,coop.game.tick+1),blueprints,coop.game.drops.length):
      mode==="editor"&&gemPreviewActive?gemPreviewCharge:soloGemSource===model&&soloGems?gemBeamProgress(soloGems.state,soloGems.tick,blueprints,soloGems.drops.length):0;
    model.userData.gemShaftBeam?.update(blueprints,model.userData.gemShaftHalf,performance.now()/1000,strength);
  }
  camera.updateMatrixWorld();
  updateCHInventoryPosition();
  const chTrail=trailOptions("ch"),enTrail=trailOptions("en");
  const trailSample=updateTrailPreview(frame);
  chVision(followers,blueprints);
  enVision(enemyUnits,blueprints);
  const trailUnits=[...followers,...enemyUnits];
  dust.update(trailUnits,frame,blueprints,simulating&&!reducedMotion);
  if(trailSample)trailUnits.push(trailSample);
  lungeTrails.update(trailUnits,camera,frame,{enabled:simulating||(mode==="editor"&&trailSample&&!editorDrag),reducedMotion,
    settingsFor:actor=>usesPlayerVisuals(actor)?chTrail:enTrail,
    gradientStart:actor=>bodyGradientUniforms[usesPlayerVisuals(actor)?"ch":"en"].value,isLunging:actor=>actor===trailSample||actor.userData.netLunge||actor.userData.charge?.phase==="dash"||(actor.userData.duelPhase===DUEL_PHASE.LUNGE&&actor.userData.lockedTarget?.userData.alive),
    isBoosted:actor=>actor===trailSample||speedBoostActive(pickupEffectOwner(actor,playerPickupEffects),totalTime,blueprints.energyBoost)});
  syncGrateJoints();
  markGrateStones(grateCuts.sync(placedModels,groundColour(blueprints)));
  const renderStart=profile?performance.now():0;
  // The editor reads Campaign fog from the scene when taking a snapshot.
  const campaignFog=scene.fog.density;
  if(preview)scene.fog.density=blueprints.homeFog;
  else if(mode==="editor"&&editorCamera)scene.fog.density=editorFog(campaignFog,camera.position.distanceTo(editorCamera.focus));
  try{renderer.render(scene,renderCamera(camera,extraCamera,viewWidth,viewHeight,leftExtension,surfaceWidth))}
  finally{scene.fog.density=campaignFog}
  if(revealBattle&&(!preview||homePreview.ready)){
    revealBattle();
    revealBattle=null;
  }
  const renderMs=profile?performance.now()-renderStart:0;
  if(!preview)updateHordeOverhead();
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
    if(showViewport)$("dev").textContent=`fit3 · HUD ${$("hud").clientWidth||viewWidth}×${viewHeight} · canvas ${surfaceWidth} · left ${-canvas.getBoundingClientRect().left} · scroll ${window.scrollX}`;
    else if(dev)$("dev").textContent=`${fps} fps · ${renderer.info.render.calls} draws · ${followers.length+enemyUnits.length} units`;
    updateDebugPanel();frames=0;fpsAt=now;
  }
  frames++;
}
requestAnimationFrame(loop);











