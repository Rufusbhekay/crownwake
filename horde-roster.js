// Hero 1 retains the level's original CH controls. Other heroes use independent
// keys so a level, a slot and an export all describe the same roster.
export const heroes = [
  ["Vanguard",0xde002c],["Swift",0x00b6ba],["Guard",0x7650ed],["Strikers",0xf58912],
  ["Frost",0x0074e8],["Venom",0x84c900],["Ember",0xff5843],["Bolt",0xffbc00],
  ["Shade",0x3744bf],["Rose",0xeb2582],["Tide",0x00ba91],["Onyx",0x424953],
  ["Flare",0xff7725],["Mist",0x6896bc],["Iris",0x934fdb],["Moss",0x599347],
  ["Dusk",0x57459b],["Dune",0xcf953a],["Reef",0x00b7cd],["Blaze",0xe53c26],
  ["Steel",0x576e8b],["Nova",0xd345db],["Thorn",0x209c74],["Storm",0x2e5caa],
  ["Echo",0x8d64c5],["Rust",0xab5533],["Jade",0x17b985],["Sun",0xf9a036],
  ["Drift",0x24aada],["Cinder",0x9c423b],["Bloom",0xd04ca3],["Pine",0x138267],
  ["Peak",0x607f94],["Spark",0xff802d],["Wave",0x0c92c8],["Plum",0x843797],
  ["Ash",0x545e69],["Blush",0xf75a88],["Glacier",0x4bb6ef],["Eclipse",0x312667]
].map(([name,tint],index)=>({
  id:index+1,name:"The "+name,tint,price:Math.max(0,index-1)*50
}));

export const attributes = [
  ["chSeekSpeed","Speed",.25,3,.05],
  ["chHealth","Health",1,100,.1],
  ["chDamage","Attack",1,30,1],
  ["chAttackRate","Attack speed",.5,3,.01],
  ["chSoldierCount","Number",1,40,1],
  ["chRoamSpeed","Roam speed",.25,3,.05],
  ["chHorde1Color","Primary",0,0xffffff,1],
  ["chHorde1SecondaryColor","Secondary",0,0xffffff,1]
];
export const heroKey=(id,key)=>id===1?key:"hero"+id+"_"+key;
export const heroDefaults={roundSeconds:300,chAttackRate:1,multiplayerHordeCount:10};
export const heroBounds={roundSeconds:[5,3600],chAttackRate:[.5,3],multiplayerHordeCount:[2,10]};

// Stable variation, independent of the game's random number stream.
// Match effective strength = count * sqrt(hp * damage * rate * speed / 1.7)
// to a rising budget. Smaller groups get more power per soldier.
let seed=734;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
for(const hero of heroes){
  const {id,tint}=hero;
  const count=({2:11,3:10,4:11,18:24,25:18,35:14})[id]??Math.round(9+id*.47+(random()-.5)*(5+id*.25));
  const speed=({2:2.55,3:1.35,4:1.65,35:2.8})[id]??Math.round(27+id*.35+random()*15)/20;
  const rate=({2:1.14,3:1,4:1.04,35:1.95})[id]??Math.round(87+id*1.25+random()*39)/100;
  const budget=240+16*(id-1);
  const product=(budget/count)**2*1.7/(speed*rate);
  const damage=Math.min(30,Math.max(Math.ceil(product/100),
    ({2:9,3:10,4:18})[id]??Math.round(Math.sqrt(product/5)*(.82+.5*random()))));
  const health=Math.round(10*product/damage)/10;
  const values=[speed,health,damage,rate,count,Math.min(3,speed+.2),tint,0xa9a9a9];
  hero.tag=["Balanced","Fast","Resilient","Powerful"][id-1]??
    (speed>=2.4?"Fast":rate>=1.55?"Rapid":health>=65?"Resilient":damage>=14?"Powerful":"Balanced");
  if(id===1)continue;
  attributes.forEach(([key,,min,max],i)=>{
    heroDefaults[heroKey(id,key)]=values[i];
    heroBounds[heroKey(id,key)]=[min,max];
  });
}

export function heroValues(settings,id){
  return Object.fromEntries(attributes.map(([key])=>[key,settings[heroKey(id,key)]]));
}

// Store purchases, balance and selection in one write. Never put progress in
// editor saves, which can be reset or imported independently of the player.
const progressKey="horde.progress.v1";
function readProgress(){
  if(typeof window==="undefined")return {coins:0,choice:1,owned:[1,2]};
  let saved,coins=0,choice=1;
  try{
    saved=JSON.parse(localStorage.getItem(progressKey));
    coins=saved?.coins??Number(localStorage.getItem("crownwake.coins"));
    choice=saved?.choice??Number(localStorage.getItem("horde.multiplayer.choice"));
  }catch{}
  const owned=heroes.filter(h=>!h.price||(Array.isArray(saved?.owned)&&saved.owned.includes(h.id))).map(h=>h.id);
  return {owned,coins:Number.isSafeInteger(coins)&&coins>=0?coins:0,choice:owned.includes(choice)?choice:1};
}
export const progress=readProgress();
function commit(next){
  try{localStorage.setItem(progressKey,JSON.stringify(next))}catch{return false}
  Object.assign(progress,next);
  return true;
}
// Local progression is a convenience for this browser, never proof of ownership.
export function earnCoins(amount){
  if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(progress.coins+amount))return false;
  const coins=progress.coins+amount;
  if(!commit({...progress,coins}))progress.coins=coins;
}
export function buyOrChoose(selection){
  const hero=heroes.find(candidate=>candidate.id===selection?.id);
  if(!hero||!Number.isSafeInteger(progress.coins)||progress.coins<0)return false;
  const owned=progress.owned.includes(hero.id);
  if(!owned&&progress.coins<hero.price)return false;
  return commit(owned?{...progress,choice:hero.id}:
    {...progress,coins:progress.coins-hero.price,owned:[...progress.owned,hero.id]});
}
