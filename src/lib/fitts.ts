/**
 * Fitts' law helpers for in-shell cursor gym.
 * Local research metrics only — not clinical claims, not implant software.
 *
 * Shannon form: ID = log2(D/W + 1), throughput TP = ID / MT (bits/s).
 */

export const FITTS_TRIAL_COUNT = 8;
export const FITTS_TIMEOUT_MS = 8000;
/** Normalized target radius (fraction of canvas min-dimension). */
export const FITTS_TARGET_RADIUS = 0.055;
/** Cursor must stay inside target this long to count a dwell hit. */
export const FITTS_DWELL_MS = 400;

export type FittsTarget = {
  id: string;
  /** Center x in 0–1 canvas space */
  x: number;
  /** Center y in 0–1 canvas space */
  y: number;
  /** Radius in 0–1 canvas space (same units as x/y for ID calc) */
  radius: number;
};

export type FittsTrialOutcome = "hit" | "timeout" | "miss_click";

export type FittsTrial = {
  target: FittsTarget;
  start: { x: number; y: number };
  /** Movement time seconds (hit only) */
  mtSec: number | null;
  /** Index of difficulty bits */
  idBits: number;
  /** Throughput bits/s when hit */
  throughput: number | null;
  outcome: FittsTrialOutcome;
};

/** Shannon Fitts index of difficulty (bits). */
export function fittsId(distance: number, width: number): number {
  const d = Math.max(0, distance);
  const w = Math.max(1e-6, width);
  return Math.log2(d / w + 1);
}

/** Euclidean distance in the same unit space as FittsTarget. */
export function distance2d(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Target width = diameter in the same normalized space. */
export function targetWidth(target: FittsTarget): number {
  return target.radius * 2;
}

export function pointerInTarget(
  pointer: { x: number; y: number },
  target: FittsTarget
): boolean {
  return distance2d(pointer, target) <= target.radius;
}

export function scoreFittsTrial(opts: {
  start: { x: number; y: number };
  target: FittsTarget;
  mtMs: number;
  timedOut: boolean;
  selected: boolean;
}): FittsTrial {
  const width = targetWidth(opts.target);
  const d = distance2d(opts.start, opts.target);
  const idBits = fittsId(d, width);

  if (opts.timedOut) {
    return {
      target: opts.target,
      start: opts.start,
      mtSec: null,
      idBits,
      throughput: null,
      outcome: "timeout",
    };
  }

  if (!opts.selected) {
    return {
      target: opts.target,
      start: opts.start,
      mtSec: null,
      idBits,
      throughput: null,
      outcome: "miss_click",
    };
  }

  const mtSec = Math.max(opts.mtMs, 1) / 1000;
  const throughput = idBits / mtSec;
  return {
    target: opts.target,
    start: opts.start,
    mtSec,
    idBits,
    throughput,
    outcome: "hit",
  };
}

export function meanThroughput(trials: FittsTrial[]): number | null {
  const hits = trials.filter((t) => t.outcome === "hit" && t.throughput != null);
  if (!hits.length) return null;
  return hits.reduce((a, t) => a + (t.throughput as number), 0) / hits.length;
}

export function hitRate(trials: FittsTrial[]): number {
  if (!trials.length) return 0;
  return trials.filter((t) => t.outcome === "hit").length / trials.length;
}

/**
 * Place a target away from the current pointer so ID stays meaningful.
 * Deterministic given `seed` for tests.
 */
export function nextFittsTarget(
  pointer: { x: number; y: number },
  seed: number,
  radius = FITTS_TARGET_RADIUS
): FittsTarget {
  const margin = radius + 0.08;
  const angles = [0.35, 1.1, 2.0, 2.7, 3.6, 4.4, 5.2, 5.9];
  const dists = [0.28, 0.36, 0.44, 0.52];
  const angle = angles[Math.abs(seed) % angles.length]!;
  const dist = dists[Math.abs(seed * 3) % dists.length]!;

  let x = pointer.x + Math.cos(angle) * dist;
  let y = pointer.y + Math.sin(angle) * dist;
  x = clamp(x, margin, 1 - margin);
  y = clamp(y, margin, 1 - margin);

  // If clamping collapsed distance, push to opposite quadrant.
  if (distance2d(pointer, { x, y }) < radius * 3) {
    x = clamp(1 - pointer.x, margin, 1 - margin);
    y = clamp(1 - pointer.y, margin, 1 - margin);
  }

  return {
    id: `fitts-${seed}`,
    x,
    y,
    radius,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
