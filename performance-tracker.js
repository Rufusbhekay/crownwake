export function createPerformanceTracker({limit=120,threshold=40}={}){
  let samples=[],lastCapture=-Infinity,started=0;
  return {
    start(now){samples=[];started=now;lastCapture=-Infinity},
    record(now,frame){
      if(frame.frameMs<threshold||now-lastCapture<500)return;
      samples.push({seconds:+((now-started)/1000).toFixed(2),...frame});
      if(samples.length>limit)samples.shift();
      lastCapture=now;
    },
    report(){return {version:1,slowFrameThresholdMs:threshold,drops:samples.slice()}},
    get count(){return samples.length}
  };
}
