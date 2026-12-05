#!/usr/bin/env node
/**
 * Smoke the Actuate OS local loop without a browser.
 *
 * 1. Probe GET /health
 * 2. POST move + left/right/middle click samples
 * 3. Exit 0 if relay answers
 *
 * Usage (terminal A): pnpm os:relay
 *         (terminal B): pnpm os:smoke
 *
 * Computer-side only.
 */

const BASE = process.env.OS_RELAY_URL || "http://127.0.0.1:8765";

async function main() {
  const healthUrl = `${BASE.replace(/\/$/, "")}/health`;
  const intentUrl = `${BASE.replace(/\/$/, "")}/intent`;

  let health;
  try {
    const res = await fetch(healthUrl, { method: "GET" });
    health = await res.json();
    if (!res.ok || !health.ok) throw new Error(`health HTTP ${res.status}`);
  } catch (e) {
    console.error(`[os-smoke] FAIL health: ${e.message || e}`);
    console.error(`[os-smoke] Start relay first: pnpm os:relay`);
    process.exit(1);
  }
  console.error(`[os-smoke] health OK`, health);

  const samples = [
    { vx: 0.2, vy: -0.1, click: 0, t: Date.now() / 1000 },
    { vx: 0, vy: 0, click: 0.9, button: "left", t: Date.now() / 1000 },
    { vx: 0, vy: 0, click: 0.9, button: "right", t: Date.now() / 1000 },
    { vx: 0, vy: 0, click: 0.9, button: "middle", t: Date.now() / 1000 },
    { vx: 0, vy: 0, click: 0, t: Date.now() / 1000 },
  ];

  for (const sample of samples) {
    const res = await fetch(intentUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sample),
    });
    if (!res.ok && res.status !== 204) {
      console.error(`[os-smoke] FAIL post HTTP ${res.status}`, sample);
      process.exit(1);
    }
    console.error(
      `[os-smoke] posted`,
      sample.button
        ? `${sample.button} click=${sample.click}`
        : `move vx=${sample.vx} vy=${sample.vy}`
    );
  }

  console.error(
    `[os-smoke] OK — relay accepted ${samples.length} samples. Pair Intent→OS on ws://127.0.0.1:8765/ws for a live pointer.`
  );
}

main().catch((e) => {
  console.error("[os-smoke] FAIL", e);
  process.exit(1);
});
