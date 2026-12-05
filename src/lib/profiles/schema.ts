import {
  isGestureId,
  type GestureId,
  type ShellMode,
} from "@/lib/intents/types";
import {
  DEFAULT_MAPPINGS,
  sanitizeMappings,
  type ActionMappings,
} from "@/lib/intents/mapping";

/**
 * Local profile shape — Neurabridge-friendly field names documented below.
 *
 * Mapping notes (for optional Bridge later):
 * - confidenceThreshold → Bridge filter min confidence
 * - dwellMs → dwell select timing for continuous intent
 * - switchTimingMs → switch scan period
 * - defaultMode → session mode after connect
 * - safeMode → raise confirm thresholds / larger targets
 * - calibratedAt → last successful calibration wizard finish (ISO)
 * - mappings / lastGymAt → gym slice remaps one action (click) onto a wizard gesture
 */
export interface ShellProfile {
  version: "0.1.0" | "0.2.0" | "0.3.0";
  name: string;
  defaultMode: ShellMode;
  dwellMs: number;
  confidenceThreshold: number;
  safeMode: boolean;
  switchTimingMs: number;
  switchCount: 2 | 3 | 4;
  calibratedAt: string | null;
  updatedAt: string;
  mappings: ActionMappings;
  lastGymAt?: number;
  lastGymMissRate?: number;
  gymRemap?: { from: GestureId; to: GestureId; reason: string };
  /** Last Fitts cursor slice mean throughput (bits/s). Practice only. */
  lastFittsThroughput?: number;
  lastFittsAt?: number;
  lastFittsHitRate?: number;
}

export const DEFAULT_PROFILE: ShellProfile = {
  version: "0.3.0",
  name: "Default",
  defaultMode: "idle",
  dwellMs: 600,
  confidenceThreshold: 0.65,
  safeMode: true,
  switchTimingMs: 900,
  switchCount: 4,
  calibratedAt: null,
  updatedAt: new Date(0).toISOString(),
  mappings: { ...DEFAULT_MAPPINGS },
};

export function isShellProfile(value: unknown): value is ShellProfile {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  const versionOk = p.version === "0.1.0" || p.version === "0.2.0" || p.version === "0.3.0";
  return (
    versionOk &&
    typeof p.name === "string" &&
    typeof p.dwellMs === "number" &&
    typeof p.confidenceThreshold === "number" &&
    typeof p.safeMode === "boolean" &&
    typeof p.switchTimingMs === "number" &&
    typeof p.defaultMode === "string"
  );
}

export function sanitizeProfile(raw: Partial<ShellProfile> & { name?: string }): ShellProfile {
  const modes: ShellMode[] = ["point", "click", "type", "switch", "idle"];
  const defaultMode = modes.includes(raw.defaultMode as ShellMode)
    ? (raw.defaultMode as ShellMode)
    : DEFAULT_PROFILE.defaultMode;
  const switchCount = ([2, 3, 4] as const).includes(raw.switchCount as 2 | 3 | 4)
    ? (raw.switchCount as 2 | 3 | 4)
    : DEFAULT_PROFILE.switchCount;

  const calibratedAt =
    raw.calibratedAt === null
      ? null
      : typeof raw.calibratedAt === "string"
        ? raw.calibratedAt
        : DEFAULT_PROFILE.calibratedAt;

  const lastGymAt =
    typeof raw.lastGymAt === "number" && Number.isFinite(raw.lastGymAt) && raw.lastGymAt > 0
      ? raw.lastGymAt
      : undefined;
  const lastGymMissRate =
    typeof raw.lastGymMissRate === "number" && Number.isFinite(raw.lastGymMissRate)
      ? clamp(raw.lastGymMissRate, 0, 1)
      : undefined;

  const lastFittsThroughput =
    typeof raw.lastFittsThroughput === "number" &&
    Number.isFinite(raw.lastFittsThroughput) &&
    raw.lastFittsThroughput >= 0
      ? Math.min(raw.lastFittsThroughput, 40)
      : undefined;
  const lastFittsAt =
    typeof raw.lastFittsAt === "number" &&
    Number.isFinite(raw.lastFittsAt) &&
    raw.lastFittsAt > 0
      ? raw.lastFittsAt
      : undefined;
  const lastFittsHitRate =
    typeof raw.lastFittsHitRate === "number" && Number.isFinite(raw.lastFittsHitRate)
      ? clamp(raw.lastFittsHitRate, 0, 1)
      : undefined;

  return {
    version: "0.3.0",
    name: (raw.name ?? DEFAULT_PROFILE.name).slice(0, 64),
    defaultMode,
    dwellMs: clamp(Number(raw.dwellMs ?? DEFAULT_PROFILE.dwellMs), 100, 5000),
    confidenceThreshold: clamp(
      Number(raw.confidenceThreshold ?? DEFAULT_PROFILE.confidenceThreshold),
      0,
      1
    ),
    safeMode: Boolean(raw.safeMode ?? DEFAULT_PROFILE.safeMode),
    switchTimingMs: clamp(
      Number(raw.switchTimingMs ?? DEFAULT_PROFILE.switchTimingMs),
      200,
      5000
    ),
    switchCount,
    calibratedAt,
    updatedAt: new Date().toISOString(),
    mappings: sanitizeMappings(raw.mappings),
    lastGymAt,
    lastGymMissRate,
    gymRemap: sanitizeGymRemap(raw.gymRemap),
    lastFittsThroughput,
    lastFittsAt,
    lastFittsHitRate,
  };
}

function sanitizeGymRemap(
  raw: ShellProfile["gymRemap"] | unknown
): ShellProfile["gymRemap"] {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  if (!isGestureId(r.from) || !isGestureId(r.to)) return undefined;
  return {
    from: r.from,
    to: r.to,
    reason: String(r.reason ?? "gym").slice(0, 160),
  };
}

function clamp(n: number, min: number, max: number) {
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}
