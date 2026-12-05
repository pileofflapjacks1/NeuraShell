#!/usr/bin/env node
/**
 * Local relay for NeuraShell "Actuate OS" live mode.
 *
 * - POST /intent  — browser posts { vx, vy, click, t, button? }
 * - GET  /health  — Shell Probe
 * - WS   /ws      — Intent→OS (or any client) receives NDJSON text frames
 *
 * Usage:
 *   pnpm os:relay
 *   # then: python -m intent_to_os --source websocket --ws-url ws://127.0.0.1:8765/ws --dry-run
 *
 * Computer-side only. Not implant software. Not a medical device.
 */

import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 8765);
const HOST = process.env.HOST || "127.0.0.1";

/** @type {Set<import('node:net').Socket>} */
const wsClients = new Set();
let postCount = 0;

function sendWs(socket, text) {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // text, fin
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  try {
    socket.write(Buffer.concat([header, payload]));
  } catch {
    wsClients.delete(socket);
  }
}

function broadcast(sample) {
  const line = JSON.stringify(sample);
  process.stdout.write(line + "\n");
  for (const client of wsClients) {
    sendWs(client, line);
  }
}

function acceptWs(req, socket, head) {
  const key = req.headers["sec-websocket-key"];
  if (!key || typeof key !== "string") {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: websocket\r\n" +
      "Connection: Upgrade\r\n" +
      `Sec-WebSocket-Accept: ${accept}\r\n` +
      "\r\n"
  );
  if (head?.length) socket.unshift(head);
  wsClients.add(socket);
  socket.on("close", () => wsClients.delete(socket));
  socket.on("error", () => wsClients.delete(socket));
  // Ignore inbound frames (clients are receive-only for this relay).
  socket.on("data", () => {});
  sendWs(
    socket,
    JSON.stringify({
      ok: true,
      service: "neurashell-os-intent-relay",
      hello: true,
      t: Date.now() / 1000,
    })
  );
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && (req.url === "/" || req.url === "/health")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: true,
        service: "neurashell-os-intent-relay",
        posts: postCount,
        wsClients: wsClients.size,
      })
    );
    return;
  }

  if (req.method === "POST" && (req.url === "/intent" || req.url === "/")) {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const body = Buffer.concat(chunks).toString("utf8");
        const sample = JSON.parse(body || "{}");
        postCount += 1;
        broadcast(sample);
        res.writeHead(204);
        res.end();
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

server.on("upgrade", (req, socket, head) => {
  const path = req.url?.split("?")[0];
  if (path === "/ws" || path === "/intent") {
    acceptWs(req, socket, head);
    return;
  }
  socket.destroy();
});

server.listen(PORT, HOST, () => {
  console.error(
    `[neurashell-os-relay] POST  http://${HOST}:${PORT}/intent`
  );
  console.error(
    `[neurashell-os-relay] GET   http://${HOST}:${PORT}/health`
  );
  console.error(
    `[neurashell-os-relay] WS    ws://${HOST}:${PORT}/ws  (Intent→OS --source websocket)`
  );
  console.error(
    `Smoke: pnpm os:smoke · Live pointer: python -m intent_to_os --source websocket --ws-url ws://${HOST}:${PORT}/ws`
  );
  console.error("Ctrl+C to stop. Computer-side only.");
});
