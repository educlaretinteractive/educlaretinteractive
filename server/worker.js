// Rattlebox Rally relay: each room passes every player's messages to the others. It knows nothing about the race.
import { DurableObject } from "cloudflare:workers";

const MAX_PLAYERS = 4, MAX_BYTES = 2048;

export class Room extends DurableObject {
  fetch() {
    const taken = this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment().id);
    const id = [0, 1, 2, 3].find((i) => !taken.includes(i));
    if (id === undefined || taken.length >= MAX_PLAYERS) return new Response("room full", { status: 409 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id });
    server.send(JSON.stringify({ t: "hi", id }));
    this.roster();
    return new Response(null, { status: 101, webSocket: client });
  }

  roster(gone) {
    const open = this.ctx.getWebSockets().filter((ws) => ws !== gone);
    const text = JSON.stringify({ t: "peers", ids: open.map((ws) => ws.deserializeAttachment().id).sort() });
    for (const ws of open) try { ws.send(text); } catch {}
  }

  webSocketMessage(from, raw) {
    if (typeof raw !== "string" || raw.length > MAX_BYTES) return from.close(1009, "too big");
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    msg.from = from.deserializeAttachment().id; // the server says who sent it, never the sender
    const text = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) if (ws !== from) try { ws.send(text); } catch {}
  }

  webSocketClose(ws) { this.roster(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.roster(ws); }
}

export default {
  fetch(request, env) {
    const code = new URL(request.url).pathname.match(/^\/room\/([A-Z]{4})$/);
    if (!code) return new Response("Rattlebox Rally relay");
    if (request.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(code[1])).fetch(request);
  },
};
