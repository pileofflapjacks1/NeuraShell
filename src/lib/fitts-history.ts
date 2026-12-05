/**
 * Local Fitts session history — browser only, no cloud.
 */

import type { FittsSummary } from "./fitts";

const KEY = "neurashell.fittsHistory.v1";
export const FITTS_HISTORY_MAX = 12;

export type FittsHistoryEntry = {
  at: number;
  hitRate: number;
  meanThroughput: number | null;
  meanId: number | null;
  trials: number;
};

export function loadFittsHistory(): FittsHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is FittsHistoryEntry =>
          !!e &&
          typeof e === "object" &&
          typeof (e as FittsHistoryEntry).at === "number"
      )
      .slice(0, FITTS_HISTORY_MAX);
  } catch {
    return [];
  }
}

export function pushFittsHistory(
  summary: FittsSummary,
  trials: number
): FittsHistoryEntry[] {
  const entry: FittsHistoryEntry = {
    at: Date.now(),
    hitRate: summary.hitRate,
    meanThroughput: summary.meanThroughput,
    meanId: summary.meanId,
    trials,
  };
  const next = [entry, ...loadFittsHistory()].slice(0, FITTS_HISTORY_MAX);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* quota */
    }
  }
  return next;
}
