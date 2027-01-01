import {readFileSync} from "node:fs";
// Local development counterpart of quick-match.php on the web host.
export function createQueue(now=Date.now,getCampaignCap=()=>10){
  const campaignMode=mode=>mode==="campaign"||mode==="campaign-gem";
  const roll=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
  const rooms=new Set();
  return ({mode,action,token,hero,move,capacity,offset=0})=>{
    const configured=Number.isInteger(capacity)&&capacity>=2&&capacity<=10?capacity:getCampaignCap();
    let cap=campaignMode(mode)?(Number.isInteger(configured)&&configured>=2&&configured<=10?configured:10):mode==="gem"?6:mode==="showdown"?10:0;
    if(!cap||!Number.isInteger(hero)||hero<1||hero>40||!/^[a-f0-9]{32}$/.test(token)||
      !["queue","sync","leave"].includes(action))return null;
    const time=now();
    let room,open;
    for(const q of rooms){
      if(!q.start){
        q.players=q.players.filter(p=>time-p.seen<=5500);
        if(q.mode==="showdown"){
          while(q.waves.length&&time>=q.waves[0][0])q.ai+=q.waves.shift()[1];
          if(q.players.length+q.ai>=10)q.start=time;
        }
        if(campaignMode(q.mode)){
          while(q.waves.length&&time>=q.waves[0]&&q.players.length+q.ai<q.cap){q.waves.shift();q.ai++}
          if(time>=q.end)q.ai=q.cap-q.players.length;
          if(q.ai+q.players.length>=q.cap)q.start=Math.min(time,q.end);
        }
        if(time>=q.end)q.start=q.end;
      }
      if(!q.players.some(p=>time-p.seen<=12000)||time>q.end+(campaignMode(q.mode)?3630000:330000)){rooms.delete(q);continue}
      if(q.mode!==mode)continue;
      if(!q.start&&q.players.length+q.ai<q.cap)open=q;
      if(q.players.some(p=>p.token===token))room=q;
    }
    if(!room){
      if(action!=="queue"||(!open&&rooms.size>=64))return null;
      const second=time+roll(7000,8800)+15000;
      room=open??{mode,cap,ai:0,waves:[[time+15000,roll(2,3)],[second,roll(2,4)],[second+roll(5000,time+28900-second),roll(1,3)]],end:time+(campaignMode(mode)?25000:29000),start:0,players:[],moves:[]};
      rooms.add(room);
      cap=room.cap;
      room.players.push({token,hero,seen:time});
      if(campaignMode(mode)){
        room.waves=[];
        let n=room.players.length+room.ai,t=time;
        const rush=room.end-5000;
        while(n<cap&&t<rush){
          const [lo,hi,max,chance]=[[5,8,3,85],[4,7,3,75],[3,6,2,70],[3,5,2,65],[2,4,1,80]][Math.floor((n-1)/2)];
          t=Math.max(room.end-20000,t+roll(lo*1000,hi*1000));
          if(roll(1,100)>chance+(100-chance)*(t-room.end+25000)/25000)continue;
          const count=roll(1,max);
          for(let j=0;j<count&&n<cap;j++){
            if(j)t+=roll(400,1800);
            if(t>=rush)break;
            room.waves.push(t);n++;
          }
        }
        const from=Math.max(time,rush),step=(room.end-from)/(cap-n);
        for(let j=0;j<cap-n;j++)room.waves.push(from+(j+Math.random())*step);
      }
      if(room.players.length+room.ai>=cap)room.start=time;
    }
    const {players,moves,start,end}=room;
    const me=players.findIndex(p=>p.token===token),player=players[me];
    player.seen=time;
    const tick=start?Math.floor((time-start)/100):0;
    if(action==="leave"){
      if(!start)players.splice(me,1);
      else player.seen=-Infinity;
    }
    if(start){
      players.forEach((p,i)=>{
        if(time-p.seen>5500&&!p.bot){p.bot=true;moves.push([tick+(campaignMode(mode)?3:1),i])}
      });
      if(action==="sync"&&Array.isArray(move)&&(move.length===2||campaignMode(mode)&&move.length===4&&[1,2,3,4].includes(move[2])&&Number.isInteger(move[3])&&move[3]>=0&&move[3]<players.length+room.ai)&&move.every(n=>Number.isInteger(n)&&Math.abs(n)<=(mode==='gem'?150:campaignMode(mode)?1890:450))&&player.last!==tick){
        player.last=tick;moves.push([tick+(campaignMode(mode)?3:1),me,...move]);
      }
    }
    return {cap:room.cap,ai:room.ai,seed:start,me,players:players.map(p=>p.hero),ready:!!start,wait:Math.max(0,end-time),tick,moves:moves.slice(Math.max(0,offset))};
  };
}
const queue=createQueue(Date.now,()=>{try{return JSON.parse(readFileSync(new URL("../levels/current-level.json",import.meta.url),"utf8")).settings.multiplayerHordeCount??10}catch{return 10}});
export async function serveLobby(request,send){
  if(request.method!=="POST"||request.headers["content-type"]!=="application/json")return send(405,"Use JSON POST");
  let body="";
  for await(const chunk of request){
    body+=chunk;
    if(body.length>512)return send(413,"Request too large");
  }
  try{
    const result=queue(JSON.parse(body));
    send(result?200:400,JSON.stringify(result),"application/json");
  }catch{send(400,"Invalid request")}
}
