// Local development counterpart of quick-match.php on the web host.
export function createQueue(now=Date.now){
  const roll=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
  const rooms=new Set();
  return ({mode,action,token,hero,move,state,order,offset=0})=>{
    const cap=mode==="campaign"?2:mode==="gem"?6:mode==="showdown"?10:0;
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
        if(time>=q.end)q.start=q.end;
      }
      if(!q.players.some(p=>time-p.seen<=12000)||time>q.end+330000){rooms.delete(q);continue}
      if(q.mode!==mode)continue;
      if(!q.start)open=q;
      if(q.players.some(p=>p.token===token))room=q;
    }
    if(!room){
      if(action!=="queue"||(!open&&rooms.size>=64))return null;
      const second=time+roll(7000,8800)+15000;
      room=open??{mode,ai:0,waves:[[time+15000,roll(2,3)],[second,roll(2,4)],[second+roll(5000,time+28900-second),roll(1,3)]],end:time+29000,start:0,players:[],moves:[]};
      rooms.add(room);
      room.players.push({token,hero,seen:time});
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
        if(time-p.seen>5500&&!p.bot){p.bot=true;moves.push([tick+1,i])}
      });
      if(action==="sync"&&Array.isArray(move)&&move.length===2&&move.every(n=>Number.isInteger(n)&&Math.abs(n)<=(mode==='gem'?150:450))&&player.last!==tick){
        player.last=tick;moves.push([tick+1,me,...move]);
      }
    }
    if(start&&mode==="campaign"&&action==="sync"){
      if(me===0&&typeof state==="string"&&state.length<=110000)room.state=state;
      if(me===1&&Array.isArray(order)&&order.length===4&&order.every(Number.isFinite))room.order=order;
    }
    return {state:me===1?room.state:undefined,order:me===0?room.order:undefined,ai:room.ai,seed:start,me,players:players.map(p=>p.hero),ready:!!start,wait:Math.max(0,end-time),tick,moves:moves.slice(Math.max(0,offset))};
  };
}
const queue=createQueue();
export async function serveLobby(request,send){
  if(request.method!=="POST"||request.headers["content-type"]!=="application/json")return send(405,"Use JSON POST");
  let body="";
  for await(const chunk of request){
    body+=chunk;
    if(body.length>131072)return send(413,"Request too large");
  }
  try{
    const result=queue(JSON.parse(body));
    send(result?200:400,JSON.stringify(result),"application/json");
  }catch{send(400,"Invalid request")}
}
