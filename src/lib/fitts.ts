/**
 * Fitts' law helpers for in-shell cursor gym.
 * Local research metrics only — not clinical claims, not implant software.
 *
 * Shannon form: ID = log2(D/W + 1), throughput TP = ID / MT (bits/s).
 */

export const FITTS_TRIAL_COUNT = 12;
export const FITTS_TIMEOUT_MS = 8000;
/** Normalized target radius (fraction of canvas). Default / medium. */
export const FITTS_TARGET_RADIUS = 0.055;
/** Small / medium / large radii — cycles across the schedule. */
export const FITTS_RADIUS_STEPS = [0.035, 0.055, 0.08] as const;
/** Near / mid / far distances from pointer. */
export const FITTS_DIST_STEPS = [0.22, 0.36, 0.5] as const;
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
  /** Schedule band for summaries */
  band?: "near-small" | "mid" | "far-large" | "mixed";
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

export type FittsSummary = {
  hitRate: number;
  meanThroughput: number | null;
  meanId: number | null;
  meanMtSec: number | null;
  byRadius: Array<{ radius: number; hits: number; meanTp: number | null }>;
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

export function summarizeFitts(trials: FittsTrial[]): FittsSummary {
  const hits = trials.filter((t) => t.outcome === "hit");
  const meanTp = meanThroughput(trials);
  const meanId =
    hits.length > 0
      ? hits.reduce((a, t) => a + t.idBits, 0) / hits.length
      : null;
  const meanMtSec =
    hits.length > 0
      ? hits.reduce((a, t) => a + (t.mtSec ?? 0), 0) / hits.length
      : null;

  const byRadius = FITTS_RADIUS_STEPS.map((radius) => {
    const group = hits.filter(
      (t) => Math.abs(t.target.radius - radius) < 0.001
    );
    const mean =
      group.length > 0
        ? group.reduce((a, t) => a + (t.throughput as number), 0) / group.length
        : null;
    return { radius, hits: group.length, meanTp: mean };
  });

  return {
    hitRate: hitRate(trials),
    meanThroughput: meanTp,
    meanId,
    meanMtSec,
    byRadius,
  };
}

/**
 * Scheduled target: trial index picks radius + distance band so ID varies.
 * Deterministic given `seed` / trialIndex for tests.
 */
export function nextFittsTarget(
  pointer: { x: number; y: number },
  seed: number,
  radius = FITTS_TARGET_RADIUS
): FittsTarget {
  const trialIndex = Math.max(0, seed - 1);
  const scheduledRadius =
    FITTS_RADIUS_STEPS[trialIndex % FITTS_RADIUS_STEPS.length] ?? radius;
  const dist =
    FITTS_DIST_STEPS[Math.floor(trialIndex / FITTS_RADIUS_STEPS.length) %
      FITTS_DIST_STEPS.length] ?? FITTS_DIST_STEPS[1];

  const margin = scheduledRadius + 0.08;
  const angles = [0.35, 1.1, 2.0, 2.7, 3.6, 4.4, 5.2, 5.9];
  const angle = angles[Math.abs(seed) % angles.length]!;

  let x = pointer.x + Math.cos(angle) * dist;
  let y = pointer.y + Math.sin(angle) * dist;
  x = clamp(x, margin, 1 - margin);
  y = clamp(y, margin, 1 - margin);

  // If clamping collapsed the reach, try the opposite angle, then corners.
  if (distance2d(pointer, { x, y }) < scheduledRadius * 2.5) {
    x = clamp(pointer.x - Math.cos(angle) * dist, margin, 1 - margin);
    y = clamp(pointer.y - Math.sin(angle) * dist, margin, 1 - margin);
  }
  if (distance2d(pointer, { x, y }) < scheduledRadius * 2.5) {
    const corners = [
      { x: margin, y: margin },
      { x: 1 - margin, y: margin },
      { x: margin, y: 1 - margin },
      { x: 1 - margin, y: 1 - margin },
    ];
    let best = corners[0]!;
    let bestD = -1;
    for (const c of corners) {
      const d = distance2d(pointer, c);
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    }
    x = best.x;
    y = best.y;
  }

  const band =
    scheduledRadius <= 0.04
      ? "near-small"
      : scheduledRadius >= 0.07
        ? "far-large"
        : "mid";

  return {
    id: `fitts-${seed}`,
    x,
    y,
    radius: scheduledRadius,
    band,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
