// Presentation only. Authoritative game resources never depend on these numbers.
export function createAnimatedCounter(duration=.7){
  let target,from,start=0,direction=0;
  function read(time){
    if(target===undefined)return {value:0,direction:0};
    const t=Math.max(0,Math.min(1,(time-start)/duration));
    if(t===1||!direction)return {value:target,direction:0};
    return {value:from+(target-from)*(t*t*(3-2*t)),direction};
  }
  return {
    set(value,time,animate=true){
      if(target===undefined||!animate){
        target=from=value;start=time;direction=0;
      }else if(value!==target){
        const previous=target,current=read(time).value;
        direction=Math.sign(value-previous);
        // Retarget from the visible value unless it would contradict the
        // actual gain/loss, in which case use the last authoritative target.
        from=direction*(value-current)>0?current:previous;
        target=value;start=time;
      }
      return read(time);
    },
    read
  };
}

export function paintCounterFeedback(element,direction){
  element.classList.add("hud-counter");
  element.classList.toggle("counter-up",direction>0);
  element.classList.toggle("counter-down",direction<0);
}

export function createHudCounters(){
  const states=new WeakMap(),active=new Set();
  function paint(element,state,sample){
    const value=Math.round(sample.value*state.factor)/state.factor;
    const text=String(value)+state.suffix;
    if(element.textContent!==text)element.textContent=text;
    paintCounterFeedback(element,sample.direction);
    if(sample.direction)active.add(element);else active.delete(element);
  }
  return {
    set(element,value,time,{animate=true,decimals=0,suffix=""}={}){
      let state=states.get(element);
      if(!state){state={counter:createAnimatedCounter()};states.set(element,state)}
      state.factor=10**decimals;state.suffix=suffix;
      paint(element,state,state.counter.set(value,time,animate));
    },
    tick(time){
      for(const element of active){
        if(!element.isConnected){active.delete(element);continue}
        const state=states.get(element);
        paint(element,state,state.counter.read(time));
      }
    }
  };
}
