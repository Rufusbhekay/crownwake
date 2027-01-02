import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('Appearance controls restore legacy defaults and round-trip both sides',async()=>{
 const code=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const elements=new Map();
 function $(id){
   assert.equal(html.split('id="'+id+'"').length,2,id);
   if(!elements.has(id))elements.set(id,{addEventListener(name,handler){this[name]=handler}});
   return elements.get(id);
 }
 const state={$,ENVIRONMENT:(await import("../src/sim.js")).environmentGrade()};
 for(const module of ['grate-appearance','square-grate','arrow-projectile','weapon-profile','blueprint-animations','blueprint-transforms','pickup-blueprints','bomb-blueprint','dynamite-pickup','coin-blueprint','gem-pickup','loot-interaction','horde-roster','soldier-logic']){
   Object.assign(state,await import('../'+module+'.js'));
 }
 state.targetDefaults=state.projectileTargetDefaults;
 const block=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
 const run=s=>vm.runInContext(s,state);
 vm.createContext(state);
 run(block('const HORDE_COLORS=','const playerPickupEffects=')+
     block('const rotationLockDefaults=','let mapSize=')+
     block('function upgradeBoard','const levelKeys=')+
     block('const trailControls=','function bodyEffectsFor'));
 // Exercise the real release validator, not just the editor parser. Older
 // published and bundled snapshots predate new pickup properties.
 Object.assign(state,await import("../level-json.js"),await import("../floor-decals.js"));
 state.document={querySelectorAll:()=>Array.from(html.matchAll(/data-model-key="([^"]+)"/g),m=>({dataset:{modelKey:m[1]}}))};
 run(block('const levelKeys=','// Level and soldier files'));
 for(const file of ["current-level.json","level-2.json"]){
   state.legacyLevel=JSON.parse(fs.readFileSync(new URL("../levels/"+file,import.meta.url),"utf8"));
   const restored=run("checkLevel(legacyLevel)");
   assert.equal(restored.settings.gemColor,state.gemDefaults.gemColor);
   assert.equal(restored.settings.gemSpawnInterval,state.gemDefaults.gemSpawnInterval);
   assert.equal(restored.models.length,state.legacyLevel.models.filter(m=>m.key!==state.retiredGrate).length);
   state.legacyLevel.settings.gemColor=0xa868ed;
   assert.equal(run("checkLevel(legacyLevel)").settings.gemColor,0xa868ed);
   state.legacyLevel.settings.gemColor=-1;
   assert.throws(()=>run("checkLevel(legacyLevel)"),/Invalid or incomplete editor settings/);
 }
 assert.equal(run('loadEditorSettings({enHorde8IconColor:0})').enHorde8IconColor,0);
 assert.equal(run('loadEditorSettings({chHorde2IconColor:123})').chHorde2IconColor,123);
 assert.equal(run('loadEditorSettings({pavingStyle:6})').pavingStyle,6);
 for(const key of ['pavingMix','pavingNoise']){
   assert.equal(run('loadEditorSettings({pavingStyle:7,'+key+':200}).'+key),200);
 }
 const retired=run('loadEditorSettings({pavingStyle:5,pavingCurve:60,pavingFrequency:2,gridScale:.85,gridVariation:78,alternateTile:0})');
 assert.equal(retired.pavingStyle,2);
 assert.equal(retired.gridScale,.85);
 assert.equal(retired.gridVariation,78);
 assert.equal('pavingCurve' in retired,false);
 assert.equal(run('loadEditorSettings({mapSize:5})').mapDepth,5);
 for(const axis of ['size','depth'])assert.ok(html.includes('id="editor-map-'+axis+'" type="range" min="3" max="21" step="0.5"'));
 for(const [width,depth] of [[3.5,3.5],[5.5,8],[20.5,4.5]]){
   const saved=run('loadEditorSettings('+JSON.stringify({mapSize:width,mapDepth:depth})+')');
   assert.deepEqual([saved.mapSize,saved.mapDepth],[width,depth]);
 }
 const rectangle=run('loadEditorSettings({mapSize:6,mapDepth:3})');
 assert.equal(rectangle.mapSize,6);
 assert.equal(run('loadEditorSettings('+JSON.stringify(rectangle)+')').mapDepth,3);
 assert.equal(run('loadEditorSettings({mapSize:4,mapDepth:2})'),null);
 const aim=run('loadEditorSettings({arrowAimTrail:false,arrowAimRing:true,arrowAimSize:145,arrowAimWidth:.125,arrowAimRingOpacity:72,arrowAimColor:0})');
 assert.equal(aim.arrowAimTrail,false);
 assert.equal(aim.arrowAimRing,true);
 assert.equal(aim.arrowAimWidth,.125);
 assert.equal(aim.arrowAimColor,0);
 assert.equal(aim.arrowAimRingOpacity,72);
 assert.equal(run('loadEditorSettings('+JSON.stringify(aim)+')').arrowAimSize,145);
 for(const key of ["arrowGridSize","arrowTargetGridSize","arrowAimGridSize"]){
   assert.equal(run('loadEditorSettings({})')[key],1);
   for(const amount of [.25,1,3])assert.equal(run('loadEditorSettings('+JSON.stringify({[key]:amount})+')')[key],amount);
   assert.equal(run('loadEditorSettings('+JSON.stringify({[key]:.2})+')'),null);
 }
 for(const key of ["arrowGridWidth","arrowTargetGridWidth","arrowAimGridWidth"]){
   assert.equal(run('loadEditorSettings('+JSON.stringify({[key]:.025})+')')[key],.025);
   assert.equal(run('loadEditorSettings('+JSON.stringify({[key]:.01})+')'),null);
 }

 for(const key of ["arrowNoFireFade","arrowAimRingFade","arrowTargetFade"]){
   assert.equal(run('loadEditorSettings({})')[key],65);
   for(const amount of [0,35,100,200,300]){
     const settings=run('loadEditorSettings('+JSON.stringify({[key]:amount})+')');
     assert.equal(settings[key],amount);
     assert.equal(run('loadEditorSettings('+JSON.stringify(settings)+')')[key],amount);
   }
   assert.equal(run('loadEditorSettings('+JSON.stringify({[key]:301})+')'),null);
 }

 const vision=run('loadEditorSettings({chVisionEnabled:false,enVisionColor:0,enVisionWidth:120,chVisionGap:-90,enVisionGap:-15,chVisionEdge:0,enVisionFade:2.5})');
 assert.equal(vision.chVisionGap,-90);
 assert.equal(run('loadEditorSettings('+JSON.stringify(vision)+')').enVisionGap,-15);
 assert.equal(run('loadEditorSettings({enVisionGap:-91})'),null);
 assert.equal(run('loadEditorSettings({chVisionGap:91})'),null);
 assert.equal(vision.chVisionEnabled,false);
 assert.equal(vision.chVisionEdge,0);
 assert.equal(vision.enVisionColor,0);
 assert.equal(vision.enVisionFade,2.5);
 assert.equal(run('loadEditorSettings('+JSON.stringify(vision)+')').enVisionWidth,120);
 assert.equal(run('loadEditorSettings({chVisionLength:0})'),null);
 const crate=run("loadEditorSettings({coinCrateSize:150,coinCrateDrops:4,coinCrateMultiplier:20,coinCrateSpread:55})");
 assert.deepEqual([crate.coinCrateSize,crate.coinCrateDrops,crate.coinCrateMultiplier,crate.coinCrateSpread],[150,4,20,55]);
 const weapon=run('loadEditorSettings({weaponSelection:1,daggerArrowArc:.8,daggerArrowAimGridSize:2,daggerWeaponRange:3,daggerArrowAimRing:false})');
 assert.equal(weapon.weaponSelection,1);
 assert.equal(run('loadEditorSettings({})').weaponSelection,0);
 assert.equal(run('loadEditorSettings({weaponSelection:2})'),null);
 assert.equal(weapon.daggerArrowArc,.8);
 assert.equal(weapon.daggerWeaponRange,3);
 assert.equal(weapon.daggerArrowAimRing,false);
 assert.equal(run('loadEditorSettings('+JSON.stringify(weapon)+')').daggerArrowAimGridSize,2);
 assert.equal(run('loadEditorSettings({daggerWeaponRange:99})'),null);
 const old=run('loadEditorSettings({})');
 assert.equal(old.bombDynamite,false);
 assert.equal(run('loadEditorSettings({bombDynamite:true})').bombDynamite,true);
 assert.equal(old.chVisionGap,0);
 assert.equal(old.chVisionEnabled,true);
 assert.equal(old.enVisionEnabled,true);
 assert.equal(old.tileMix,0);
 assert.equal(old.showGridLines,true);
 assert.equal(old.gridScale,.65);
 for(const pavingStyle of [2,3,4,5,6,7]){
   assert.equal(run('loadEditorSettings({pavingStyle:'+pavingStyle+'})').gridScale,.65);
   assert.equal(run('loadEditorSettings({pavingStyle:'+pavingStyle+',gridScale:1})').gridScale,1);
 }
 assert.equal(old.gridDepth,12);
 for(const [key,value] of Object.entries({stoneMaster:30,stoneWear:55,stoneMoss:18})){
   assert.equal(old[key],value);
   for(const amount of [0,47,100])assert.equal(run('loadEditorSettings({'+key+':'+amount+'})')[key],amount);
   assert.equal(run('loadEditorSettings({'+key+':101})'),null);
 }
 assert.match(html,/id="editor-grid-scale" type="range" min="0[.]1"/);
 assert.equal(run('loadEditorSettings({gridScale:0.1})').gridScale,.1);
 assert.equal(run('loadEditorSettings({gridScale:0.05})'),null);
 assert.equal(run('loadEditorSettings({gridScale:3.1})'),null);
 const relief=run('loadEditorSettings({gridScale:1.75,gridDepth:0,gridSeed:1000})');
 assert.equal(relief.gridScale,1.75);
 assert.equal(relief.gridDepth,0);
 assert.equal(relief.gridSeed,1000);
 const grid=run('loadEditorSettings({showGridLines:false,gridColor:0x173248})');
 assert.equal(grid.showGridLines,false);
 assert.equal(grid.gridColor,0x173248);
 assert.equal(run('loadEditorSettings({showGridLines:true})').showGridLines,true);
 assert.equal(run('loadEditorSettings({floorColor:0x82776d})').floorColor,0xd4dbc2);
 assert.equal(run('loadEditorSettings({alternateTile:0x919981,floorColor:0x82776d,tileMix:0})').floorColor,0x82776d);
 assert.equal(run('loadEditorSettings({postContrast:141})'),null);
 assert.equal(run('loadEditorSettings({tileMix:0})').tileMix,0);
 assert.equal(old.grateFrameWidth,.32);
 assert.equal(run('loadEditorSettings({grateFrameWidth:0})').grateFrameWidth,0);
 assert.equal(run('loadEditorSettings({grateFrameWidth:-.01})'),null);
 assert.equal(old.grateFrameDepth,.48);
 assert.equal(old.gemColor,0x48c7cf);
 for(const key of Object.keys(state.gemDefaults)){
   assert.equal(run("loadEditorSettings({})")[key],state.gemDefaults[key],key);
   const [min,max]=state.gemBounds[key];
   assert.equal(run("loadEditorSettings("+JSON.stringify({[key]:min})+")")[key],min,key);
   assert.equal(run("loadEditorSettings("+JSON.stringify({[key]:max})+")")[key],max,key);
   assert.equal(run("loadEditorSettings("+JSON.stringify({[key]:max+1})+")"),null,key);
 }
 assert.ok(html.includes('data-floor-key="gemColor"'));
 assert.ok(html.includes('data-floor-key="gemSparkleColor"'));

 assert.equal(old.grateHeight,1);
 for(const h of [.1,1,3])assert.equal(run("loadEditorSettings({grateHeight:"+h+"})").grateHeight,h);
 assert.equal(run("loadEditorSettings({grateHeight:0})"),null);
 assert.equal(run("loadEditorSettings({grateHeight:3.1})"),null);
 assert.match(html,/id="editor-grate-height" type="range" min="\.1" max="3"/);
 assert.equal(old.grateGap,.09);
 assert.equal(run('loadEditorSettings({grateGap:0})').grateGap,0);
 assert.ok(html.includes('data-floor-key="grateGapColor"'));
 assert.equal(run('loadEditorSettings({})').grateGapColor,state.GRATE_GAP);
 assert.equal(run('loadEditorSettings({grateFinishVersion:3,grateEdgeColor:0x123456})').grateGapColor,state.defaultGrateGapColour(0x123456));
 for(const colour of [0,0x123456,0xffffff]){
   const settings=run('loadEditorSettings({grateGapColor:'+colour+'})');
   assert.equal(settings.grateGapColor,colour);
   assert.equal(run('loadEditorSettings('+JSON.stringify(settings)+')').grateGapColor,colour);
 }
 assert.equal(run('loadEditorSettings({grateGapColor:-1})'),null);
 assert.equal(run('loadEditorSettings({grateGapColor:0x1000000})'),null);

 assert.equal(run('loadEditorSettings({grateFrameDepth:2.1})'),null);
 assert.equal(old.orderSpeed,2.65);
 assert.equal(old.homeWaveSize,3);
 assert.equal(old.homeZoom,85);
 const legacy=run('loadEditorSettings({fog:.007,arrowScale:3.25})');
 assert.equal(legacy.homeFog,.007);
 assert.equal(legacy.homeArrowScale,3.25);
 const independent=run('loadEditorSettings({fog:.02,arrowScale:2,homeFog:0,homeArrowScale:1.35})');
 assert.equal(independent.homeFog,0);
 assert.equal(independent.homeArrowScale,1.35);
 assert.equal(independent.fog,.02);
 assert.equal(independent.arrowScale,2);
 assert.equal(run('loadEditorSettings({homeFog:.006})').homeFog,.006);
 assert.equal(old.homeBombShake,3);
 assert.equal(run('loadEditorSettings({homeBombShake:4.5})').homeBombShake,4.5);
 assert.equal(run('loadEditorSettings({homeBombShake:0})').homeBombShake,0);
 assert.equal(run('loadEditorSettings({homeBombShake:11})'),null);
 assert.equal(old.homeDelayMin,4);
 assert.equal(old.homeDelayMax,8);
 assert.equal(run('loadEditorSettings({homeWaveSize:4})'),null);
 const backdrop=run('loadEditorSettings({homeHeader:0,homeSide:80,homeWaveSize:3,homeDelayMin:9,homeDelayMax:5})');
 assert.equal(backdrop.homeHeader,0);
 assert.equal(backdrop.homeSide,80);
 assert.equal(backdrop.homeWaveSize,3);
 assert.equal(backdrop.homeDelayMax,9);
 assert.equal(run('loadEditorSettings({orderSpeed:3.25})').orderSpeed,3.25);
 assert.equal(old.enHealthColor,0xe53935);
 assert.equal(old.chHealthColor,0x35c9c2);
 const migrated=run('loadEditorSettings({enHealthColor:0x35c9c2})');
 assert.equal(migrated.enHealthColor,0xe53935);
 assert.equal(migrated.enHealthColorVersion,1);
 const custom=run('loadEditorSettings({enHealthColorVersion:1,enHealthColor:0x112233})');
 assert.equal(custom.enHealthColor,0x112233);
 assert.equal(old.chTrailLength,140);
 assert.equal(old.enTrailBoost,true);
 run('trailControls.forEach(sync=>sync())');
 const length=$('editor-ch-trail-length'),boost=$('editor-en-trail-boost');
 length.value='260';length.input();boost.checked=false;boost.change();
 assert.equal($('editor-ch-trail-length-value').textContent,'260 ms');
 assert.equal(run('trailOptions("ch").lifetime'),.26);
 run('Object.assign(blueprints,{chWrap:9,wrap9Primary:161,wrap9Secondary:162,wrap9Brand:163,wrap8Primary:151,wrap8Secondary:152,wrap8Brand:153,wrap7Primary:141,wrap7Secondary:142,wrap7Brand:143,wrap6Primary:131,wrap6Secondary:132,wrap6Brand:133,wrap5Primary:121,wrap5Secondary:122,wrap5Brand:123,wrap4Primary:111,wrap4Secondary:112,wrap4Brand:113,wrap3Primary:101,wrap3Secondary:102,wrap3Brand:103,wrap2Primary:77,wrap2Secondary:88,wrap2Brand:99,wrap0Primary:0,wrap0Secondary:22,wrap0Brand:33,wrap1Primary:44,wrap1Secondary:55,wrap1Brand:66})');
 const saved=run('loadEditorSettings(JSON.parse(JSON.stringify(blueprints)))');
 assert.deepEqual([saved.chWrap,saved.wrap0Primary,saved.wrap0Secondary,saved.wrap0Brand,saved.wrap1Primary,saved.wrap1Secondary,saved.wrap1Brand,saved.wrap2Primary,saved.wrap2Secondary,saved.wrap2Brand,saved.wrap3Primary,saved.wrap3Secondary,saved.wrap3Brand,saved.wrap4Primary,saved.wrap4Secondary,saved.wrap4Brand,saved.wrap5Primary,saved.wrap5Secondary,saved.wrap5Brand,saved.wrap6Primary,saved.wrap6Secondary,saved.wrap6Brand,saved.wrap7Primary,saved.wrap7Secondary,saved.wrap7Brand,saved.wrap8Primary,saved.wrap8Secondary,saved.wrap8Brand,saved.wrap9Primary,saved.wrap9Secondary,saved.wrap9Brand],[9,0,22,33,44,55,66,77,88,99,101,102,103,111,112,113,121,122,123,131,132,133,141,142,143,151,152,153,161,162,163]);
 assert.equal(saved.chTrailLength,260);
 assert.equal(saved.enTrailLength,140);
 assert.equal(saved.chTrailBoost,true);
 assert.equal(saved.enTrailBoost,false);
 assert.equal(run('loadEditorSettings({enTrailLength:0})'),null);
});

test('half-step squares and rectangles use their selected match bounds',async()=>{
 const {matchBounds,mapBounds,arenaOrigin,multiplayerBounds}=await import('../map-window.js');
 for(let size=3.5;size<21;size++){
   assert.deepEqual(matchBounds(size),mapBounds(arenaOrigin,size));
   assert.deepEqual(matchBounds(size,4),mapBounds(arenaOrigin,size,0,4));
 }
 assert.deepEqual(matchBounds(9),multiplayerBounds);
});
