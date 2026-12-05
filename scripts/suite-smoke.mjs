#!/usr/bin/env node
/**
 * Suite smoke checklist — NeuraShell soft Bridge path.
 *
 * Probes optional Neurabridge at ws://127.0.0.1:7711 and prints the
 * Shell → Bridge → Binder (or Intent→OS) walkthrough.
 *
 * Usage: pnpm suite:smoke
 *
 * Computer-side only. Not implant software.
 */

import http from "node:http";

const BRIDGE_WS = process.env.BRIDGE_WS_URL || "ws://127.0.0.1:7711";
const OS_HEALTH = process.env.OS_RELAY_URL || "http://127.0.0.1:8765/health";

function probeHttp(url) {
  return new Promise((resolve) => {
    try {
      const u = new URL(url);
      const req = http.get(
        { hostname: u.hostname, port: u.port, path: u.pathname, timeout: 800 },
        (res) => {
          res.resume();
          resolve(res.statusCode >= 200 && res.statusCode < 500);
        }
      );
      req.on("error", () => resolve(false));
      req.on("timeout", () => {
        req.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

function probeWs(url) {
  return new Promise((resolve) => {
    // Prefer Node's built-in WebSocket when present (Node 22+).
    const WS = globalThis.WebSocket;
    if (!WS) {
      resolve({ ok: false, detail: "no WebSocket in this Node" });
      return;
    }
    let settled = false;
    const done = (ok, detail) => {
      if (settled) return;
      settled = true;
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      resolve({ ok, detail });
    };
    let ws;
    try {
      ws = new WS(url);
    } catch (e) {
      resolve({ ok: false, detail: String(e) });
      return;
    }
    const timer = setTimeout(() => done(false, "timeout"), 1200);
    ws.addEventListener("open", () => {
      clearTimeout(timer);
      done(true, "open");
    });
    ws.addEventListener("error", () => {
      clearTimeout(timer);
      done(false, "error");
    });
  });
}

async function main() {
  console.error("NeuraShell suite smoke — soft deps only\n");

  const bridge = await probeWs(BRIDGE_WS);
  const osOk = await probeHttp(OS_HEALTH);

  console.error(
    `Bridge  ${BRIDGE_WS}  → ${bridge.ok ? "OK (" + bridge.detail + ")" : "absent (" + bridge.detail + ")"}`
  );
  console.error(
    `OS relay ${OS_HEALTH} → ${osOk ? "OK" : "absent (pnpm os:relay)"}`
  );
  console.error("");
  console.error("Walkthrough (manual):");
  console.error("  1. Optional: cd neurabridge && npm run service   # :7711");
  console.error("  2. pnpm dev  → /  → Try Bridge (or Start synthetic)");
  console.error("  3. /gym Gesture → accept → ARM");
  console.error("  4. Actuate OS: pnpm os:relay → Probe → Live");
  console.error("  5. Optional Binder: open NeuraBinder → Neurabridge settings");
  console.error("  6. STOP always HOLDs agency; Bridge loss while armed HOLDs + dry-run");
  console.error("");

  // Exit 0 even if Bridge is down — smoke documents the path; soft dep.
  if (!bridge.ok && !osOk) {
    console.error(
      "Neither Bridge nor OS relay is up. Shell keyboard/synthetic still works."
    );
  } else if (bridge.ok) {
    console.error("Bridge reachable — Shell Try Bridge should go connecting → open.");
  }
  if (osOk) {
    console.error("OS relay reachable — run pnpm os:smoke for sample posts.");
  }
  console.error("\nsuite-smoke: done (non-fatal soft probes).");
}

main().catch((e) => {
  console.error("suite-smoke FAIL", e);
  process.exit(1);
});
