const icons={
 arrow:'<path d="M3 21 20 4M12 5l9-2-2 9-2-5zM4 15v5h5M7 12v5h5"/>',
 flight:'<path d="M2 18Q10-8 22 17M16 15l6 2-1-6"/>',
 feather:'<path d="M3 21 16 8M6 18v-7l7-7a5 5 0 0 1 7 7l-7 7H6ZM10 14h7"/>',
 gauge:'<path d="M3 19a10 10 0 1 1 18 0H3ZM12 15l5-6"/><circle cx="12" cy="15" r="1"/>',
 trail:'<path d="M4 7h8M2 12h9M4 17h8M16 5h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>',
 outline:'<rect x="5" y="3" width="14" height="18" rx="2" stroke-dasharray="3 2"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
 liquid:'<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z"/><path d="M9 15c.2 1.5 1.2 2.5 2.8 2.8"/>',
 drop:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 // Lucide HUD icons · see vendor/lucide-LICENSE.txt
 gem:'<path d="M12 3 3 8v8l9 5 9-5V8l-9-5ZM3 8l9 5 9-5M12 13v8"/>',
 coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 7v10m2-8h-3a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-3"/>',
 life:'<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676a.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
 skull:'<path d="m12.5 17l-.5-1l-.5 1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25a8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
 sword:'<path d="m11 19l-6-6m0 8l-2-2m5-3l-4 4m5.5-2.5L20.414 6.586A2 2 0 0 0 21 5.172V3h-2.172a2 2 0 0 0-1.414.586L6.5 14.5"/>',
 lock:'<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4M12 15v3"/>',
 unlock:'<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1M12 15v3"/>',
 // Lucide X · see vendor/lucide-LICENSE.txt
 x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
 settings:'<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>',
 boxes:'<path d="M12 3 3 8l9 5 9-5-9-5ZM3 8v8l9 5 9-5V8M12 13v8"/>',
 layers:'<path d="m12 3-9 5 9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5v1"/>',
 shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/>',
 box:'<path d="M21 8v8l-9 5-9-5V8l9-5 9 5ZM3 8l9 5 9-5M12 13v8"/>',
 move:'<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4"/>',
 combat:'<path d="m14 5 4-3 4 4-3 4-5-5ZM2 22l9-9m-3-3 6 6m-1-3 3-3M10 5 6 2 2 6l3 4 5-5Zm12 17-9-9m3-3-6 6"/>',
 palette:'<circle cx="12" cy="12" r="9"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.5" r=".8"/><circle cx="15" cy="7" r=".8"/><path d="M20 13h-4a3 3 0 0 0-3 3v2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 charge:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
 indicator:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13m13-13a9 9 0 0 1 0 13"/>',
 camera:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3"/>',
 debug:'<path d="M8 9h8v7a4 4 0 0 1-8 0V9Zm1-3 1 3m5-3-1 3M4 11h4m8 0h4M4 16h4m8 0h4M12 9v11"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
 bomb:'<circle cx="10" cy="14" r="7"/><path d="m13 7 2-2 4 4-2 2m0-4 2-2m1-3v1m2 3h1"/>',
 ring:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/>',
 glow:'<path d="m12 2 1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2ZM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
 environment:'<path d="M3 20h18M5 20l4-8 3 4 3-7 4 11M4 4h.01"/>',
 save:'<path d="M5 3h12l4 4v14H3V3h2Zm2 0v6h10V3M7 21v-8h10v8"/>',
 reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-6v6h6"/>',
 play:'<path d="m8 5 11 7-11 7V5Z"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>'
};
for(const stat of document.querySelectorAll('.horde-stats [data-stat], .horde-overhead [data-stat]'))stat.prepend(makeIcon(stat.dataset.stat));
for(const button of document.querySelectorAll('.scale-lock'))button.append(makeIcon('unlock'),makeIcon('lock'));
const names={'Multiplayer':'users','Destination marker':'target','Arrows':'arrow','Arrowhead':'arrow','Shaft':'move','Head binding':'layers','Tail binding':'layers','Feathers':'feather','Impact wobble':'reset','Target appearance':'target','No-fire zone':'ring','Flight':'flight','Volley':'combat','Ammunition':'arrow','Arrow refill':'arrow','Effect':'glow','Transform':'move','Fuse & sparks':'charge','Loot combat':'combat','Performance':'gauge','Settings management':'save','Match settings':'play','Level appearance':'environment','Debug and rings':'debug','Saved levels':'save','Floor and grid':'palette','Motion blur trail':'trail','Outline toggle':'outline','Colour management':'save','Horde colours':'palette','Primary colour':'palette','Secondary colour':'palette','Invincibility':'shield','Invincibility effect':'shield','Shield bar':'shield','Level files':'save','Liquid':'liquid','CH rings':'ring','EN rings':'ring','Body effect':'glow','Click effect':'target','Health effect':'heart','Damage effect':'combat','Speed drink effect':'charge','Pickups':'drop','Hazards':'shield','Speed drink':'charge','Boost':'charge','Alert marker':'indicator','Horde HUD':'users','Slot management':'save','Drops':'drop','Bounce and spin':'reset','Size and rotation':'move','Bomb':'bomb','Explosion':'target','Smoke and debris':'glow','Animation':'play','General settings':'settings','Model library':'boxes','Blueprints':'layers','Time':'clock','CH horde management':'users','CH horde':'users','EN horde':'shield','Counts':'users','Hordes':'users','Loot boxes':'box','Vented Loot Crate':'box','Square Loot Box':'box','Tall Loot Box':'box','Other boxes':'box','Pickup':'heart','Spawning':'clock','Movement':'move','Roam radius':'ring','Roaming and speed':'move','Speed and sway':'move','Combat':'combat','Attack radius':'target','Detection radius':'target','Disengagement':'move','Health':'heart','Shield':'shield','Health bar':'heart','Health and damage':'heart','Appearance':'palette','Size':'move','Rotation offset':'reset','Soldier size':'users','Horde size':'users','Charge':'charge','Enemy indicator':'indicator','Loot box indicator':'indicator','Line':'indicator','Glow':'glow','Rings':'ring','Camera':'camera','Environment':'environment','Debug':'debug','CH soldier':'users','EN soldier':'shield','Coins':'coin'};
function makeIcon(name){const node=document.createElementNS('http://www.w3.org/2000/svg','svg');node.setAttribute('viewBox','0 0 24 24');node.setAttribute('fill','none');node.setAttribute('stroke','currentColor');node.setAttribute('stroke-width','1.8');node.setAttribute('stroke-linecap','round');node.setAttribute('stroke-linejoin','round');node.setAttribute('aria-hidden','true');node.classList.add('editor-icon');node.innerHTML=icons[name];return node}
function decorateSummary(summary){
 if(summary.querySelector('.editor-summary-label'))return;
 const label=summary.textContent.trim();
 const icon=names[label]??(/^Horde [1-8]$/.test(label)?'users':summary.parentElement?.dataset.modelName?'box':'settings');
 const wrap=document.createElement('span');wrap.className='editor-summary-label';
 wrap.append(makeIcon(icon),document.createTextNode(label));summary.replaceChildren(wrap);
}
const summarySelector='.editor-group > summary,.editor-subgroup > summary';
document.querySelectorAll(summarySelector).forEach(decorateSummary);
const editor=document.querySelector('.editor-groups');
if(editor)new MutationObserver(records=>{
 for(const record of records)for(const node of record.addedNodes){
  if(node.nodeType!==1)continue;
  if(node.matches(summarySelector))decorateSummary(node);
  node.querySelectorAll(summarySelector).forEach(decorateSummary);
 }
}).observe(editor,{childList:true,subtree:true});
document.getElementById('remove-placement').append(makeIcon('x'));
for(const [id,icon] of [['editor-done','save'],['editor-reset','reset'],['editor-simulation','play'],['model-import','upload']]){const button=document.getElementById(id);if(button){const node=makeIcon(icon);node.classList.add('editor-button-icon');button.prepend(node)}}

