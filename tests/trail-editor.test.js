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
 for(const module of ['square-grate','arrow-projectile','blueprint-animations','blueprint-transforms','pickup-blueprints','bomb-blueprint','coin-blueprint','loot-interaction','horde-roster','soldier-logic']){
   Object.assign(state,await import('../'+module+'.js'));
 }
 const block=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
 const run=s=>vm.runInContext(s,state);
 vm.createContext(state);
 run(block('const HORDE_COLORS=','const playerPickupEffects=')+
     block('const rotationLockDefaults=','let mapSize=')+
     block('function upgradeBoard','const levelKeys=')+
     block('const trailControls=','function bodyEffectsFor'));
 assert.equal(run('loadEditorSettings({enHorde8IconColor:0})').enHorde8IconColor,0);
 assert.equal(run('loadEditorSettings({chHorde2IconColor:123})').chHorde2IconColor,123);
 const old=run('loadEditorSettings({})');
 assert.equal(old.tileMix,0);
 assert.equal(old.showGridLines,true);
 assert.equal(old.gridScale,1);
 assert.equal(old.gridDepth,12);
 assert.equal(old.windSand,0);
 assert.equal(run("loadEditorSettings({windSand:1,sandWidth:78})").sandWidth,78);
 assert.equal(run("loadEditorSettings({sandDepth:101})"),null);
 for(const [key,value] of Object.entries({stoneMaster:30,stoneWear:55,stoneMoss:18})){
   assert.equal(old[key],value);
   for(const amount of [0,47,100])assert.equal(run('loadEditorSettings({'+key+':'+amount+'})')[key],amount);
   assert.equal(run('loadEditorSettings({'+key+':101})'),null);
 }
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
 assert.equal(old.grateFrameDepth,.48);
 assert.equal(old.grateGap,.09);
 assert.equal(run('loadEditorSettings({grateGap:0})').grateGap,0);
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

test('floor dropdown protects both presets and keeps old copies when saving sand',()=>{
 const code=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const elements={},$=id=>elements[id]??={replaceChildren(...options){this.options=options}};
 const blueprints={};
 let saved='[]';
 const state=vm.createContext({$,blueprints,Option:class{constructor(text){this.text=text}},
   lightBounds:{},refreshEditor(){},localStorage:{getItem:()=>saved,setItem:(key,data)=>{saved=data}}});
 vm.runInContext(code.match(/const sandDefaults=.*?;/)[0]+code.match(/const originalFloor=.*?;/)[0],state);
 const legacy=vm.runInContext('Object.fromEntries(Object.entries(originalFloor).filter(([key])=>!(key in sandDefaults)))',state);
 saved=JSON.stringify([{name:'Legacy',settings:{...legacy,floorColor:12345}}]);
 vm.runInContext(code.slice(code.indexOf('const windFloor='),code.indexOf('wireFloorPresets();'))+'wireFloorPresets();',state);
 const list=$('floor-preset'),load=i=>{list.selectedIndex=i;list.onchange();$('floor-load').onclick()};
 assert.deepEqual(list.options.map(o=>o.text),['01 · Original stone','02 · Wind-Carved Sand','Legacy']);
 load(1);
 assert.equal(blueprints.windSand,1);
 assert.equal($('floor-update').disabled,true);
 blueprints.sandWidth=67;
 $('floor-name').value='Dunes';
 $('floor-copy').onclick();
 assert.equal(list.selectedIndex,3);
 load(2);
 assert.equal(blueprints.floorColor,12345);
 assert.equal(blueprints.windSand,0);
 load(3);
 assert.equal(blueprints.sandWidth,67);
 assert.equal(blueprints.windSand,1);
 blueprints.sandDepth=82;
 $('floor-update').onclick();
 load(0);
 assert.equal(blueprints.windSand,0);
 assert.equal($('floor-update').disabled,true);
 load(3);
 assert.equal(blueprints.sandDepth,82);
});
