const WebSocket = require("ws");
const crypto = require("crypto");
const PORT = process.env.PORT || 2567;
const wss = new WebSocket.Server({port:PORT});
const rooms = new Map();
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))}
function state(room){return {type:"state",you:null,bond:room.bond,players:[...room.players.values()].map(p=>({id:p.id,name:p.name,role:p.role,x:p.x,z:p.z,rot:p.rot}))}}
function broadcast(room,obj){for(const p of room.players.values())send(p.ws,obj)}
wss.on("connection",ws=>{
 let current=null,player=null;
 ws.on("message",raw=>{
  let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==="create"||m.type==="join"){
   let code=(m.room||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
   if(m.type==="create"){do{code=crypto.randomBytes(3).toString("hex").toUpperCase()}while(rooms.has(code));rooms.set(code,{players:new Map(),bond:12,memories:[]})}
   let room=rooms.get(code);if(!room)return send(ws,{type:"error",message:"Room not found. Ask your partner to create a room first."});
   if(room.players.size>=2)return send(ws,{type:"error",message:"This private room already has two players."});
   player={id:crypto.randomUUID(),name:String(m.name||m.role||"Player").slice(0,18),role:String(m.role||"Player").slice(0,12),x:0,z:0,rot:0,ws};room.players.set(player.id,player);current=room;
   send(ws,{type:m.type==="create"?"created":"joined",room:code,id:player.id});
   let s=state(room);for(const p of room.players.values())send(p.ws,{...s,you:p.id});
   if(room.players.size===2)broadcast(room,{type:"event",text:"You are together in your private world. Your shared adventure begins! 💗",bond:room.bond});
   return;
  }
  if(!current||!player)return;
  if(m.type==="move"){player.x=Math.max(-95,Math.min(95,Number(m.x)||0));player.z=Math.max(-95,Math.min(95,Number(m.z)||0));player.rot=Number(m.rot)||0;let s=state(current);for(const p of current.players.values())send(p.ws,{...s,you:p.id})}
  if(m.type==="memory"){current.bond=Math.min(100,current.bond+2);current.memories.push({text:String(m.text||"Shared memory"),at:Date.now()});broadcast(current,{type:"event",text:"Shared memory saved. Bond +2 💗",bond:current.bond})}
  if(m.type==="event")broadcast(current,{type:"event",text:String(m.text||"A little moment together").slice(0,100)});
 });
 ws.on("close",()=>{if(current&&player){current.players.delete(player.id);broadcast(current,{type:"event",text:player.name+" left the world."});if(current.players.size===0){for(const [code,r] of rooms)if(r===current)rooms.delete(code)}}});
});
console.log("AFTERGLOW multiplayer server listening on",PORT);
