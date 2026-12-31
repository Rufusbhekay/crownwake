import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../vendor/three.module.js';
import {prepareBodyGradient} from '../soldier-feedback.js';
import {skinMarkCoverage} from '../skin-outline.js';

const code=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8');
function functionSource(start,end){const a=code.indexOf(start),b=code.indexOf(end,a);assert.ok(a>=0&&b>a);return code.slice(a,b)}
const body={ch:{value:0},en:{value:0}};
const state={homePreview:null,blueprints:{},bodyGradientUniforms:body,prepareBodyGradient,colourSlotPreview:null,enColourSlotPreview:null};
for(let i=1;i<=8;i++)for(const side of ['ch','en']){state.blueprints[`${side}Horde${i}Color`]=0x123400+i;state.blueprints[`${side}Horde${i}SecondaryColor`]=0x567800+i}
vm.createContext(state);
vm.runInContext(functionSource('function updateCompanyBodyColor(actor){','const hordeColourSlotsKey='),state);
vm.runInContext(functionSource('function updateEnemyBodyColor(actor){','let copiedBodyEffect='),state);
function soldier(side,i){
  const material=new THREE.MeshStandardMaterial({color:0xffffff});
  const visual=new THREE.Group();visual.userData.characterVisual=true;visual.add(new THREE.Mesh(new THREE.BoxGeometry(.4,1.2,.4),material));
  const actor=new THREE.Group();actor.add(visual);
  actor.userData={faction:side==='ch'?'player':'enemy',companyId:i-1,horde:{colourSlot:i},damageMaterials:[{material,baseColor:material.color.clone()}]};
  return actor;
}
test('all eight CH and EN hordes use their own live primary and secondary colours',()=>{
  for(const side of ['ch','en'])for(let i=1;i<=8;i++){
    const actor=soldier(side,i),update=side==='ch'?state.updateCompanyBodyColor:state.updateEnemyBodyColor;
    update(actor);
    const mat=actor.userData.damageMaterials[0].material;
    assert.equal(mat.color.getHex(),state.blueprints[`${side}Horde${i}Color`]);
    assert.equal(mat.userData.chSecondaryUniform.value.getHex(),state.blueprints[`${side}Horde${i}SecondaryColor`]);
    state.blueprints[`${side}Horde${i}Color`]=0xa00000+i;
    state.blueprints[`${side}Horde${i}SecondaryColor`]=0xb00000+i;
    update(actor);
    assert.equal(mat.color.getHex(),0xa00000+i);
    assert.equal(mat.userData.chSecondaryUniform.value.getHex(),0xb00000+i);
  }
});
test('saved-colour previews affect only the selected horde and can be cleared',()=>{
  for(const side of ['ch','en']){
    const actor=soldier(side,8),other=soldier(side,7),update=side==='ch'?state.updateCompanyBodyColor:state.updateEnemyBodyColor;
    const key=side==='ch'?'colourSlotPreview':'enColourSlotPreview';
    state[key]={horde:8,primary:0xffcc00,secondary:0x70787a};
    update(actor);update(other);
    assert.equal(actor.userData.damageMaterials[0].material.color.getHex(),0xffcc00);
    assert.equal(other.userData.damageMaterials[0].material.color.getHex(),state.blueprints[`${side}Horde7Color`]);
    state[key]=null;update(actor);
    assert.equal(actor.userData.damageMaterials[0].material.color.getHex(),state.blueprints[`${side}Horde8Color`]);
  }
});

test('Home colours stay on soldiers and recruits without replacing the saved gradient',()=>{
  state.homePreview={};
  try{
    const horde={colourSlot:2,color:0xf28528};
    for(const actor of [soldier('en',2),soldier('en',2)]){
      actor.userData.horde=horde;
      state.updateEnemyBodyColor(actor);
      const mat=actor.userData.damageMaterials[0].material;
      assert.equal(mat.userData.chPrimaryUniform.value.getHex(),0xf28528);
      assert.equal(mat.userData.chSecondaryUniform.value.getHex(),state.blueprints.enHorde2SecondaryColor);
    }
  }finally{state.homePreview=null}
});

test('Skin 58 shares the wrap on the main company only',()=>{
  const skin58=new THREE.Texture();
  Object.assign(state,{THREE,skin58});
  vm.runInContext(functionSource('const wrappedBodies=', 'function characterVisual(key)'),state);
  for(const id of [1,2]){
    const actor=soldier('ch',id);
    actor.userData.skin58=true;
    state.updateCompanyBodyColor(actor);
    const material=actor.userData.damageMaterials[0].material;
    assert.equal(material.map,id===1?skin58:null);
    assert.equal(material.color.getHex(),id===1?0xffffff:state.blueprints.chHorde2Color);
  }
});

test("switching main soldier wraps reuses the mapped geometry",()=>{
  const actor=soldier("ch",1);
  actor.userData.skin58=true;
  state.cobaltWrap=new THREE.Texture();
  state.switchbackWrap=new THREE.Texture();
  state.redlineWrap=new THREE.Texture();
  state.stencilWrap=new THREE.Texture();
  state.aquaWrap=new THREE.Texture();
  state.fluxWrap=new THREE.Texture();
  state.rotorWrap=new THREE.Texture();
  state.foldWrap=new THREE.Texture();
  state.riptideWrap=new THREE.Texture();
  const mesh=actor.children[0].children[0];
  state.updateCompanyBodyColor(actor);
  const geometry=mesh.geometry;
  for(const id of [1,2,3,4,5,6,7,8,9,0]){
    state.blueprints.chWrap=id;
    state.updateCompanyBodyColor(actor);
    assert.equal(mesh.material.map,[state.skin58,state.cobaltWrap,state.switchbackWrap,state.redlineWrap,state.stencilWrap,state.aquaWrap,state.fluxWrap,state.rotorWrap,state.riptideWrap,state.foldWrap][id]);
    assert.equal(mesh.geometry,geometry);
  }
});

test("wrap colours keep branding independent of the gradient and cap",()=>{
  const paint=vm.runInNewContext(functionSource("function paintWrap(","const skin58=loadWrap")+";paintWrap",{skinMarkCoverage});
  const src=new Uint8ClampedArray(453*600*4),out=src.slice();
  const pixel=(x,y)=>(y*453+x)*4;
  const mark=pixel(50,300);
  src.fill(255,mark,mark+4);
  paint(src,out,0xffffff,0xff0000,0,false,false);
  for(const [x,y,rgb] of [[0,3,[255,255,255]],[0,596,[255,0,0]],[50,300,[0,0,0]],[400,100,[255,255,255]]]){
    const i=pixel(x,y);
    assert.deepEqual([...out.slice(i,i+3)],rgb);
  }
  paint(src,out,0,0,0,true,true);
  assert.deepEqual(out,src);
});
test('slot clicks load active skin colours, preserve legacy branding and share with EN',()=>{
  const nodes={},element=()=>({value:'1',style:{},classList:{toggle(){}},setAttribute(){},children:[],
    replaceChildren(){this.children=[]},append(...items){this.children.push(...items)}});
  const $=id=>nodes[id]??=element();
  let saved='[{"number":1,"primary":1,"secondary":2}]';
  const blueprints={chWrap:9,wrap9Primary:3,wrap9Secondary:4,wrap9Brand:5};
  const ctx=vm.createContext({$,blueprints,colourSlotPreview:null,document:{createElement:element},
    localStorage:{getItem:()=>saved,setItem:(_,v)=>saved=v},refreshEditor(){}});
  const end='}catch{enColourStatus.textContent="Could not delete the colour slot. Check browser storage."}';
  vm.runInContext(functionSource('function copyMainColours(', 'const skinOptions=')+
    functionSource('const hordeColourSlotsKey=',end)+end+'};',ctx);
  $('ch-colour-slot-save').onclick();
  const palette=()=>[blueprints.wrap9Primary,blueprints.wrap9Secondary,blueprints.wrap9Brand];
  $('ch-colour-slot-list').children[0].onclick();
  assert.deepEqual(palette(),[1,2,5]);
  blueprints.wrap9Brand=6;
  $('ch-colour-slot-list').children[1].onclick();
  assert.deepEqual(palette(),[3,4,5]);
  $('en-colour-slot-horde').onchange();
  $('en-colour-slot-list').children[1].onclick();
  assert.deepEqual([blueprints.enHorde1Color,blueprints.enHorde1SecondaryColor,blueprints.enHorde1IconColor],[3,4,5]);
});
