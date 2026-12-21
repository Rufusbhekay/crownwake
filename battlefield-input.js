// Track only contacts that start on the game canvas. A pinched sequence stays
// ineligible for commands until every finger has lifted, in either order.
export function battlefieldTouches({mode, zoom, tap, interruptDrag}){
  const points=new Map();
  let start=null, span=0, initialMode;
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  const separation=()=>points.size===2?distance(...points.values()):0;
  function cancel(){
    points.clear();
    start=null;
    span=0;
  }
  function down(e){
    if(!points.size){
      initialMode=mode();
      start=e;
    }else{
      start=null;
      if(points.size===1 && initialMode==="editor")interruptDrag();
    }
    points.set(e.pointerId,e);
    span=separation();
  }
  function move(e){
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,e);
    if(start && distance(start,e)>10)start=null;
    if(points.size!==2)return;
    const next=separation();
    if(span>=8 && next>=8 && mode()===initialMode)zoom(next/span);
    span=next;
  }
  function end(e){
    if(!points.delete(e.pointerId))return;
    span=separation();
    const command=start && e.type==="pointerup" && mode()===initialMode &&
      initialMode!=="editor" && distance(start,e)<=10;
    start=null;
    if(command)tap(e);
  }
  return {down,move,end,cancel};
}

// Preserve a 16:9 reference view on wide phones without cropping the world
// on taller displays or letting ultrawide monitors magnify it indefinitely.
export function framing(width,height){
  return Math.max(1,Math.min(1.35,width/height*9/16));
}
