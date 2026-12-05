/**
 * Actuate OS daily-driver checklist — pure blockers before live posts.
 * Computer-side only; never implant / medical.
 */

import { calibratedEnough } from "@/lib/gym";
import type { ActionMappings } from "@/lib/intents/mapping";

export const OS_RELAY_COMMAND = "pnpm os:relay";
export const OS_RELAY_DEFAULT_URL = "http://127.0.0.1:8765/intent";

export type OsChecklistInput = {
  armed: boolean;
  frozen: boolean;
  hold: boolean;
  safeMode: boolean;
  liveConfirmed: boolean;
  relayOk: boolean | null;
  lastGymAt: number | null | undefined;
  lastGymMissRate: number | null | undefined;
  mappings: ActionMappings | null | undefined;
  now?: number;
};

export type OsChecklistStep = {
  id: "relay" | "gym" | "session" | "arm" | "safe" | "live";
  label: string;
  pass: boolean;
  required: boolean;
  detail: string;
  href?: string;
};

export type OsChecklistResult = {
  steps: OsChecklistStep[];
  canLive: boolean;
  next: OsChecklistStep | null;
  summary: string;
};

export function computeOsChecklist(input: OsChecklistInput): OsChecklistResult {
  const now = input.now ?? Date.now();
  const gymOk = calibratedEnough(
    {
      lastGymAt: input.lastGymAt,
      lastGymMissRate: input.lastGymMissRate,
      mappings: input.mappings,
    },
    now
  );
  const clear = !input.frozen && !input.hold;
  const relayOk = input.relayOk === true;

  const steps: OsChecklistStep[] = [
    {
      id: "relay",
      label: "Local relay reachable",
      pass: relayOk,
      required: true,
      detail: relayOk
        ? "Probe OK — relay answered."
        : input.relayOk === false
          ? `Start ${OS_RELAY_COMMAND} then Probe.`
          : `Run ${OS_RELAY_COMMAND} in a terminal, then Probe.`,
    },
    {
      id: "gym",
      label: "Gym mapping current",
      pass: gymOk,
      required: true,
      detail: gymOk
        ? `click ← ${input.mappings?.click ?? "?"} ready.`
        : "Run /gym and accept a mapping before live.",
      href: "/gym",
    },
    {
      id: "session",
      label: "Not frozen",
      pass: clear,
      required: true,
      detail: clear
        ? "No STOP/HOLD freeze."
        : "RELEASE (Space) or clear STOP before live.",
    },
    {
      id: "arm",
      label: "Shell ARMED",
      pass: input.armed,
      required: true,
      detail: input.armed
        ? "Intent may actuate."
        : "ARM from Session Ready after gym + session.",
    },
    {
      id: "safe",
      label: "Safe confirm (if Safe mode)",
      pass: !input.safeMode || input.liveConfirmed,
      required: input.safeMode,
      detail: input.safeMode
        ? input.liveConfirmed
          ? "Live confirm acknowledged."
          : "Safe mode requires an explicit Confirm live."
        : "Safe mode off — confirm step skipped.",
    },
  ];

  const requiredOk = steps.filter((s) => s.required).every((s) => s.pass);
  const canLive = requiredOk;
  const next = steps.find((s) => s.required && !s.pass) ?? null;

  const summary = canLive
    ? "Ready for live OS posts."
    : next
      ? `Next: ${next.label} — ${next.detail}`
      : "Blocked from live OS.";

  return { steps, canLive, next, summary };
}

/** Derive /health URL from an /intent endpoint. */
export function healthUrlFromEndpoint(endpoint: string): string {
  try {
    const u = new URL(endpoint);
    u.pathname = "/health";
    u.search = "";
    u.hash = "";
    return u.toString();
  } catch {
    return "http://127.0.0.1:8765/health";
  }
}
