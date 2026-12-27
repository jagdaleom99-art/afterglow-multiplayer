const WebSocket = require("ws");
const PORT = process.env.PORT || 2567;
const wss = new WebSocket.Server({ port: PORT });
const publicWorld = { players: new Map(), bond: 12, memories: [] };
const MAX_PLAYERS = 40;

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}
function snapshot() {
  return {
    type: "state",
    bond: publicWorld.bond,
    players: [...publicWorld.players.values()].map(p => ({
      id: p.id, name: p.name, role: p.role, x: p.x, z: p.z, rot: p.rot
    }))
  };
}
function broadcast(obj) {
  for (const p of publicWorld.players.values()) send(p.ws, obj);
}
function broadcastState() {
  const state = snapshot();
  for (const p of publicWorld.players.values()) send(p.ws, { ...state, you: p.id });
}

wss.on("connection", ws => {
  let player = null;

  ws.on("message", raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }

    if (m.type === "public_join") {
      if (player) return;
      if (publicWorld.players.size >= MAX_PLAYERS) {
        return send(ws, { type: "error", message: "The public world is full. Please try again shortly." });
      }
      player = {
        id: require("crypto").randomUUID(),
        name: String(m.name || "Player").slice(0, 18),
        role: String(m.role || m.name || "Player").slice(0, 18),
        x: Math.random() * 8 - 4,
        z: Math.random() * 8 - 4,
        rot: 0,
        ws
      };
      publicWorld.players.set(player.id, player);
      send(ws, { type: "joined", room: "PUBLIC", id: player.id, public: true });
      broadcast({ type: "event", text: player.name + " entered AFTERGLOW ♡", bond: publicWorld.bond });
      broadcastState();
      return;
    }

    if (!player) return;
    if (m.type === "move") {
      player.x = Math.max(-105, Math.min(105, Number(m.x) || 0));
      player.z = Math.max(-105, Math.min(105, Number(m.z) || 0));
      player.rot = Number(m.rot) || 0;
      broadcastState();
    } else if (m.type === "memory") {
      publicWorld.bond = Math.min(100, publicWorld.bond + 2);
      publicWorld.memories.push({
        text: String(m.text || "Shared memory").slice(0, 120),
        by: player.name,
        at: Date.now()
      });
      if (publicWorld.memories.length > 500) publicWorld.memories.shift();
      broadcast({ type: "event", text: player.name + " saved a shared memory. Bond +2 ♡", bond: publicWorld.bond });
      broadcastState();
    } else if (m.type === "event") {
      broadcast({ type: "event", text: String(m.text || "A little moment together").slice(0, 100) });
    }
  });

  ws.on("close", () => {
    if (!player) return;
    publicWorld.players.delete(player.id);
    broadcast({ type: "event", text: player.name + " left the world." });
    broadcastState();
  });
});

console.log("AFTERGLOW public multiplayer server listening on", PORT);
