import { randomInt, randomUUID } from "node:crypto";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({length:6}, () => alphabet[randomInt(alphabet.length)]).join("");

// Lobby only. No player accounts, persistent storage or battle state.
export function createLobbies(now = Date.now) {
  const rooms = new Map();
  return function handle({action, code, token, horde}) {
    const time = now();
    for (const [key, players] of rooms) {
      for (const [id, player] of players) if (time - player.seen > 60000) players.delete(id);
      if (!players.size) rooms.delete(key);
    }
    if (action === "create" || action === "join") {
      if (!Number.isInteger(horde)||horde<1||horde>40) return {error:"Choose a horde first."};
      if (action === "create") {
        if (rooms.size >= 128) return {error:"All rooms are busy. Try again later."};
        do { code = newCode(); } while (rooms.has(code));
        rooms.set(code, new Map());
      }
      const players = rooms.get(code);
      if (!players) return {error:"Room not found. Check the code or create a room."};
      if (players.size >= 2) return {error:"This room is full."};
      token = randomUUID();
      players.set(token, {horde, seen:time});
    }
    const players = rooms.get(code);
    if (!players?.has(token)) return {error:"Your room expired. Join again or create a new one."};
    if (action === "leave") {
      players.delete(token);
      if (!players.size) rooms.delete(code);
      return {left:true};
    }
    players.get(token).seen = time;
    const peer = [...players.keys()].find(id => id !== token);
    return {code, token, peer:players.get(peer)?.horde ?? null};
  };
}

const handle = createLobbies();
export async function serveLobby(request, send) {
  const reply = result => send(200, JSON.stringify(result), "application/json");
  if (request.method !== "POST" || request.headers["content-type"] !== "application/json")
    return send(405, "Use a JSON POST");
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 512) return send(413, "Request too large");
  }
  try {
    const data = JSON.parse(body);
    if (!["create","join","poll","leave"].includes(data?.action)) return send(400, "Unknown action");
    reply(handle(data));
  } catch { send(400, "Invalid room request"); }
}
