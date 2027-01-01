import {weaponLibrary} from "./weapon-profile.js?v=b90f027ab484";
const panel=document.querySelector(".editor-groups");
const summaries=scope=>[...scope.children].filter(el=>el.tagName==="DETAILS");
const name=el=>el.querySelector(":scope > summary")?.textContent.trim();
const content=el=>el.querySelector(":scope > .editor-subgroup-content, :scope > .editor-content");
const find=(scope,label)=>summaries(scope).find(el=>name(el)===label);
const group=(label,children=[])=>{
  const el=document.createElement("details");el.className="editor-subgroup";
  const title=document.createElement("summary");title.textContent=label;
  const body=document.createElement("div");body.className="editor-subgroup-content";
  body.append(...children);el.append(title,body);return el;
};
const wrapControls=(parent,startId,endId,title)=>{
  const start=parent.querySelector(':scope > label[for="'+startId+'"]');
  const end=parent.querySelector(':scope > #'+endId);
  if(!start||!end)return;
  const elements=[];let node=start;
  while(node){const next=node.nextElementSibling;elements.push(node);if(node===end){if(next?.matches("p.editor-help"))elements.push(next);break}node=next}
  const box=group(title);start.before(box);content(box).append(...elements);
};
const wrapTransform=parent=>{
  const size=find(parent,"Size"),rotation=find(parent,"Rotation offset");
  if(!size||!rotation)return;
  const box=group("Transform");size.before(box);content(box).append(size,rotation);
};
const blueprints=find(panel,"Blueprints"),bp=blueprints&&content(blueprints);
if(bp){
  const first=find(bp,"Pickups"),ch=find(bp,"CH horde"),en=find(bp,"EN horde");
  if(first&&ch&&en){first.before(ch);first.before(en)}
  for(const side of ["CH horde","EN horde"]){
    const horde=find(bp,side),root=horde&&content(horde),appearance=root&&find(root,"Appearance");
    if(!appearance)continue;
    const body=content(appearance),size=find(body,"Horde size");
    const colours=find(root,"Horde colours");
    if(colours){colours.name=side==="CH horde"?"editor-ch-appearance-subgroups":"editor-en-appearance-subgroups";body.prepend(colours)}
    if(size){size.name=side==="CH horde"?"editor-ch-horde-groups":"editor-en-horde-groups";root.prepend(size)}
    const indicator=find(body,"Enemy indicator");
    if(indicator){indicator.name="editor-en-horde-groups";appearance.after(indicator)}
    const soldier=find(body,"Soldier size");
    if(!soldier){
      const label=body.querySelector(':scope > label[for="editor-ch-size"]');
      if(label)wrapControls(body,"editor-ch-size","editor-ch-size","Soldier size");
    }
  }
  const pickups=find(bp,"Pickups"),pickupsBody=pickups&&content(pickups);
  if(pickupsBody){
    for(const [label,start,end] of [["Shield","editor-shield-amount","editor-shield-amount"],["Invincibility","editor-invincible-duration","editor-invincible-radius"]]){
      const item=find(pickupsBody,label),body=item&&content(item);if(!body)continue;
      wrapControls(body,start,end,"Effect");
      const id=label==="Shield"?"editor-shield-count":"editor-invincible-count";
      wrapControls(body,id,id,"Spawning");
      const effect=find(body,"Effect"),liquid=find(body,"Liquid"),spawn=find(body,"Spawning");
      if(liquid)liquid.querySelector(":scope > summary").textContent="Appearance";
      if(effect)body.prepend(effect);if(spawn)effect?.after(spawn);
    }
    for(const label of ["Health","Speed drink"]){const item=find(pickupsBody,label),body=item&&content(item);if(!body)continue;
      const effect=find(body,label==="Health"?"Pickup":"Boost"),spawn=find(body,"Spawning"),appearance=find(body,"Liquid");
      if(effect){effect.querySelector(":scope > summary").textContent="Effect";body.prepend(effect)}
      if(spawn)effect?.after(spawn);
      if(appearance)appearance.querySelector(":scope > summary").textContent="Appearance";
      wrapTransform(body);
    }
  }
  const hazards=find(bp,"Hazards"),bomb=hazards&&find(content(hazards),"Bomb");if(bomb)wrapTransform(content(bomb));
  const boxes=find(bp,"Loot boxes"),boxRoot=boxes&&content(boxes);
  if(boxRoot){
    const combat=group("Loot combat");
    content(combat).innerHTML='<label class="editor-control" for="editor-loot-charge-speed"><span>Charge speed</span><output id="editor-loot-charge-speed-value"></output></label><input id="editor-loot-charge-speed" type="range" min="4" max="30" step="1"><p class="editor-help">CH and EN charge speed when attacking loot boxes.</p>';
    boxRoot.prepend(combat);
  }
  if(boxRoot)for(const label of ["Square Loot Box","Tall Loot Box","Vented Loot Crate","Other boxes"]){
    const box=find(boxRoot,label),body=box&&content(box);if(!body)continue;
    const bar=find(body,"Health bar");
    if(bar){
      const healthLabel=[...body.children].find(el=>el.tagName==="LABEL"&&el.textContent.includes("Health"));
      const wrapper=group("Health");bar.before(wrapper);
      if(healthLabel){const input=healthLabel.nextElementSibling,help=input?.nextElementSibling;content(wrapper).append(healthLabel);if(input)content(wrapper).append(input);if(help?.matches("p.editor-help"))content(wrapper).append(help)}
      content(wrapper).append(bar);
    }
    wrapTransform(body);
  }
}

// Move complete control rows before assigning sibling accordion names.
const sectionFor=id=>document.getElementById(id)?.closest(".editor-subgroup-content, .editor-content");
const arrows=sectionFor("editor-arrow-scale");
if(arrows){
  wrapControls(arrows,"editor-arrow-scale","editor-arrow-length","Size");
  wrapControls(arrows,"editor-arrows-refill-amount","editor-arrows-refill-amount","Ammunition");
  wrapControls(arrows,"editor-arrow-speed","editor-arrow-arc","Flight");
  wrapControls(arrows,"editor-arrow-no-fire-size","editor-arrow-ring-width","No-fire zone");
  content(find(arrows,"No-fire zone")).insertAdjacentHTML("beforeend",'<label class="editor-control" for="editor-arrow-grid-size"><span>Grid size</span><output id="editor-arrow-grid-size-value"></output></label><input type="range" id="editor-arrow-grid-size" min="0.25" max="3" step="0.05">');
  content(find(arrows,"No-fire zone")).insertAdjacentHTML("beforeend",'<label class="editor-control" for="editor-arrow-no-fire-fade"><span>Centre fade</span><output id="editor-arrow-no-fire-fade-value"></output></label><input type="range" id="editor-arrow-no-fire-fade" min="0" max="300" step="1"><p class="editor-help">0% keeps a uniform fill. Above 100%, irregular fading spreads towards the edge while preserving the outer ring. Applies to CH and EN.</p>');
  const target=group("Target appearance");
  find(arrows,"No-fire zone").after(target);
  for(const [field,label,min,max,step] of [
    ["visible","Show target circle"],["opacity","Opacity",0,100,1],
    ["size","Circle size",100,200,5],["grid-visible","Show grid lines"],
    ["grid-size","Grid size",.25,3,.05],["grid-width","Grid thickness",.025,3,.025],["ring-visible","Show outer ring"],
    ["ring-width","Ring thickness",.25,3,.05],["fade","Centre fade",0,300,1]
  ]){
    const id="editor-arrow-target-"+field;
    content(target).insertAdjacentHTML("beforeend",min===undefined?
      `<label class="editor-toggle" for="${id}"><span>${label}</span><input type="checkbox" role="switch" id="${id}"><span class="editor-toggle-track" aria-hidden="true"></span></label>`:
      `<label class="editor-control" for="${id}"><span>${label}</span><output id="${id}-value"></output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`);
    if(field==="size")content(target).insertAdjacentHTML("beforeend",'<p class="editor-help">100% covers the landing area. Increasing the size adds space around it without changing arrow spread.</p>');
  }
  content(target).insertAdjacentHTML("beforeend",'<div class="editor-control"><span>Colour</span><output></output></div><div class="body-color-slots" data-feather-key="arrowTargetColor" role="group" aria-label="Target circle colour"></div>');
  wrapControls(arrows,"editor-arrow-spread","editor-arrow-stagger","Volley");
  const appearance=group("Appearance",["Size","Arrowhead","Shaft","Head binding","Tail binding","Feathers"].map(label=>find(arrows,label)));
  const aim=group("Aim preview");
  for(const [key,label,min,max,step] of [
    ["target-aim-ring","Landing circle"],["aim-size","Circle size",100,300,5],["aim-ring-width","Ring thickness",.01,.4,.005],
    ["aim-ring-opacity","Circle opacity",0,100,1],["aim-ring-fade","Centre fade",0,300,1],["target-aim-grid","Show grid lines"],["aim-grid-size","Grid size",.25,3,.05],["aim-grid-width","Grid thickness",.025,3,.025],
    ["target-aim-trail","Trajectory trail"],["aim-width","Trail width",.01,1,.005],
    ["aim-opacity","Trail opacity",0,100,1]
  ]){
    const id="editor-arrow-"+key;
    content(aim).insertAdjacentHTML("beforeend",min===undefined?
      '<label class="editor-toggle" for="'+id+'"><span>'+label+'</span><input type="checkbox" role="switch" id="'+id+'"><span class="editor-toggle-track" aria-hidden="true"></span></label>':
      '<label class="editor-control" for="'+id+'"><span>'+label+'</span><output id="'+id+'-value"></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">');
  }
  content(aim).insertAdjacentHTML("beforeend",'<p class="editor-help">Hover in arrow mode to preview the volley. The circle follows arrow spread with a minimum visible size. Adjusting the guide leaves accuracy unchanged. Red confirms the shot.</p><div class="editor-control"><span>Preview colour</span><output></output></div><div class="body-color-slots" data-feather-key="arrowAimColor" role="group" aria-label="Preview colour"></div>');
  const trail=group("Arrow trail");
  content(trail).innerHTML='<label class="editor-toggle" for="editor-arrow-trail-visible"><span>Show trail</span><input type="checkbox" role="switch" id="editor-arrow-trail-visible"><span class="editor-toggle-track" aria-hidden="true"></span></label>';
  for(const [key,min,max,step] of [["Length",.25,16,.05],["Width",.01,.4,.01],["Opacity",0,100,1]]){
    const id="editor-arrow-trail-"+key.toLowerCase();
    content(trail).insertAdjacentHTML("beforeend",'<label class="editor-control" for="'+id+'"><span>'+key+'</span><output id="'+id+'-value"></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">');
  }
  content(trail).insertAdjacentHTML("beforeend",'<div class="editor-control"><span>Colour</span><output></output></div><div class="body-color-slots" data-feather-key="arrowTrailColor" role="group" aria-label="Arrow trail colour"></div>');
  arrows.append(aim,...["No-fire zone","Target appearance","Flight","Volley","Ammunition","Impact wobble"].map(label=>find(arrows,label)),trail,appearance);
}
// Both hordes use the same saved settings. Move the bound controls so IDs,
// listeners and preview state stay unique when switching accordions.
if(arrows&&bp){
  const ch=find(bp,"CH horde"),en=find(bp,"EN horde");
  const combat=en&&find(content(en),"Combat");
  if(ch&&combat){
    const chSection=arrows.parentElement,enSection=group("Weapon management");
    chSection.querySelector("summary").textContent="Weapon management";
    content(combat).prepend(enSection);
    const note=document.createElement("p");
    note.className="editor-help";
    note.textContent="Damage, waves and interval are specific to each horde type. The selected weapon is used by this level. Each weapon keeps its own settings.";
    arrows.prepend(note);
    const selector=document.createElement("div");
    selector.innerHTML='<label class="editor-control" for="editor-weapon-library">Equipped weapon</label><select id="editor-weapon-library"></select>';
    const menu=selector.querySelector("select");
    for(const [key,weapon] of Object.entries(weaponLibrary))menu.append(new Option(weapon.name,key));
    arrows.prepend(selector);
    const range=document.createElement("div");range.id="editor-dagger-range-row";range.hidden=true;
    range.innerHTML='<label class="editor-control" for="editor-dagger-range"><span>Throw range (0 = arrow range)</span><output id="editor-dagger-range-value"></output></label><input id="editor-dagger-range" type="range" min="0" max="12" step=".5">';
    content(find(arrows,"Flight")).append(range);
    const landing=group("Landing appearance");
    content(landing).innerHTML='<label class="editor-control" for="editor-weapon-landing-depth"><span>Floor embedding</span><output id="editor-weapon-landing-depth-value"></output></label><input id="editor-weapon-landing-depth" type="range" min="0" max="150" step="5"><p class="editor-help">Shared by every weapon. 0% places the tip on the floor; 100% buries the blade or head. Cosmetic only.</p>';
    find(arrows,"Impact wobble").after(landing);
    const shaft=find(content(find(arrows,"Appearance")),"Shaft");
    if(shaft){
      const shaftLength=shaft.querySelector('label[for="editor-arrow-shaft-length"] > span:first-child');
      if(shaftLength)shaftLength.textContent="Shaft length";
      const arrowPalette=shaft.querySelector('[data-feather-key="shaftTint"]');
      if(arrowPalette){
        const holder=document.createElement("div");holder.dataset.arrowOnly="true";
        const header=arrowPalette.previousElementSibling;header.before(holder);holder.append(header,arrowPalette);
      }
      const colours=document.createElement("div");colours.dataset.daggerOnly="true";colours.hidden=true;
      colours.innerHTML='<div class="editor-control"><span>Shaft colour</span><output></output></div><div id="editor-dagger-shaft-colours" class="body-color-slots" role="group" aria-label="Dagger shaft colour" data-feather-key="shaftTint" data-dagger-palette></div><div class="editor-control"><span>Ribbon colour</span><output></output></div><div id="editor-dagger-ribbon-colours" class="body-color-slots" role="group" aria-label="Dagger ribbon colour" data-feather-key="ribbonTint" data-dagger-palette></div>';
      content(shaft).append(colours);
    }
    for(const note of arrows.querySelectorAll("p.editor-help"))if(note.textContent.includes("Each pickup restores volleys"))note.textContent="A pickup replenishes this weapon up to its starting supply.";
    for(const node of arrows.querySelectorAll("summary,label > span:first-child,p.editor-help")){
      if(/arrow|shaft|head binding|tail binding/i.test(node.textContent))node.dataset.arrowLabel=node.textContent;
    }
    const feathers=find(content(find(arrows,"Appearance")),"Feathers");
    if(feathers)feathers.dataset.arrowOnly="true";

    for(const [side,section] of [[ch,chSection],[en,enSection]]){
      const activate=()=>{
        for(const controls of arrows.querySelectorAll("[data-volley-side]")){
          controls.hidden=controls.dataset.volleySide!==(side===ch?"CH":"EN");
        }
        if(arrows.parentElement===section)return;
        const placeholder=document.createElement("div");
        placeholder.className="editor-subgroup-content";
        arrows.replaceWith(placeholder);
        content(section).replaceWith(arrows);
      };
      side.addEventListener("toggle",()=>{if(side.open)activate()});
      section.addEventListener("toggle",()=>{if(section.open&&side.open)activate()});
    }
  }
}
const refill=sectionFor("editor-refill-amount");
if(refill){
  wrapControls(refill,"editor-refill-amount","editor-refill-radius","Effect");
  wrapControls(refill,"editor-refill-size","editor-refill-glow","Appearance");
  wrapControls(refill,"editor-refill-count","editor-refill-delay-range","Spawning");
}
const counts=sectionFor("editor-horde-count");
if(counts){
  wrapControls(counts,"editor-horde-count","editor-counts-ch-soldier-count","Hordes");
  wrapControls(counts,"editor-counts-health-count","editor-counts-energy-count","Pickups");
  wrapControls(counts,"editor-counts-bomb-count","editor-counts-bomb-count","Hazards");
  wrapControls(counts,"editor-counts-square-count","editor-counts-crate-count","Loot boxes");
}

const performancePanel=document.getElementById("preview-performance");
if(panel&&performancePanel){
  const section=document.createElement("details");
  section.className="editor-group";section.name="editor-sections";
  const title=document.createElement("summary");title.textContent="Performance";
  const body=document.createElement("div");body.className="editor-content";
  const heading=document.createElement("h3");heading.textContent="Performance";
  body.append(heading,performancePanel);section.append(title,body);panel.append(section);
  performancePanel.hidden=false;
}
// Build native accordion groups after controls have been moved or wrapped.
// A nested section must never share its parent's group, even inside Transform.
if(panel){
  const groups=new Map();
  for(const section of panel.querySelectorAll("details.editor-subgroup")){
    const parent=section.parentElement.closest("details");
    if(!groups.has(parent)){
      const models=parent?.querySelector(":scope > #imported-model-groups");
      groups.set(parent,models?"editor-model-groups":"editor-siblings-"+groups.size);
    }
    section.setAttribute("name",groups.get(parent));
  }
}
