const storageKey="horde.editor.saved-colours.v1";
const valid=value=>Number.isInteger(value)&&value>=0&&value<=0xffffff;
const hex=value=>"#"+value.toString(16).padStart(6,"0");

// Seed this device once, keeping existing choices and subsequent deletions.
export function saveGrateSwatches(storage,settings){
  const key=storageKey+".level1-grate";
  if(storage.getItem(key))return;
  const values=JSON.parse(storage.getItem(storageKey)??"[]");
  if(!Array.isArray(values)||!valid(settings.grateColor)||!valid(settings.grateEdgeColor))return;
  storage.setItem(storageKey,JSON.stringify([...new Set([...values,settings.grateColor,settings.grateEdgeColor,...(valid(settings.grateCornerColor)?[settings.grateCornerColor]:[])])]));
  storage.setItem(key,"1");
}

export function savedColourLibrary(){
  const panels=new Map();
  function read(){
    const values=JSON.parse(localStorage.getItem(storageKey)??"[]");
    return new Set(Array.isArray(values)?values.filter(valid):[]);
  }
  let colours;
  try{colours=read()}catch{colours=new Set()}
  function refresh(){
    for(const panel of panels.values())panel.render();
  }
  window.addEventListener("storage",event=>{
    if(event.key===storageKey||event.key===null){
      try{colours=read();refresh()}catch{}
    }
  });
  function attach(group,current,apply){
    const panel=document.createElement("div");
    panel.className="saved-palette";
    panel.innerHTML='<button type="button" class="save-colour">Save colour</button><div class="saved-heading"><strong>Saved colours</strong><button type="button" class="delete-colour">Delete</button></div><div class="saved-chips" role="group" aria-label="Saved colours"></div><small role="status"></small>';
    group.after(panel);
    const [save,remove]=panel.querySelectorAll("button"),list=panel.querySelector(".saved-chips"),status=panel.querySelector("small");
    const chips=new Map();
    let armed=null,selected;
    function sync(){
      const value=current();
      if(value!==selected){
        chips.get(selected)?.setAttribute("aria-pressed","false");
        selected=value;
        armed=null;
        status.textContent="";
      }
      const chip=chips.get(value);
      chip?.setAttribute("aria-pressed","true");
      save.disabled=!valid(value)||!!chip;
      remove.disabled=!chip;
      remove.textContent=armed===value?"Confirm":"Delete";
      panel.classList.toggle("confirming",armed!==null);
    }
    function render(){
      armed=null;selected=undefined;chips.clear();list.replaceChildren();
      for(const value of colours){
        const chip=document.createElement("button");
        chip.type="button";chip.title=hex(value);
        chip.setAttribute("aria-label","Apply "+hex(value));
        chip.setAttribute("aria-pressed","false");
        chip.style.backgroundColor=hex(value);
        chip.onclick=()=>{armed=null;status.textContent="";apply(value);sync()};
        list.append(chip);chips.set(value,chip);
      }
      sync();
      if(!chips.size)status.textContent="No saved colours yet.";
    }
    function write(deleting){
      const value=current();
      if(!valid(value))return;
      try{
        const next=read();
        if(deleting)next.delete(value);else next.add(value);
        localStorage.setItem(storageKey,JSON.stringify([...next]));
        colours=next;
      }catch{status.textContent="Could not update browser storage.";return}
      refresh();
      status.textContent=deleting?"Removed from saved colours.":"Colour saved.";
    }
    save.onclick=()=>write(false);
    remove.onclick=()=>{
      if(armed===current()){write(true);return}
      armed=current();sync();
      status.textContent="Confirm to remove this colour from all saved palettes.";
    };
    panels.set(group,{sync,render});
    render();
  }
  return {attach,sync(group){panels.get(group)?.sync()}};
}
