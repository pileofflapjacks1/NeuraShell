"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useShellStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  FITTS_DWELL_MS,
  FITTS_TIMEOUT_MS,
  FITTS_TRIAL_COUNT,
  hitRate,
  meanThroughput,
  nextFittsTarget,
  pointerInTarget,
  scoreFittsTrial,
  summarizeFitts,
  type FittsTarget,
  type FittsTrial,
} from "@/lib/fitts";
import {
  loadFittsHistory,
  pushFittsHistory,
  type FittsHistoryEntry,
} from "@/lib/fitts-history";

type Phase = "intro" | "running" | "done";

/**
 * Cursor Fitts slice — local ITR/throughput for point-and-dwell practice.
 * Does not replace the gesture gym ARM gate.
 */
export function FittsGym() {
  const hydrate = useShellStore((s) => s.hydrate);
  const setCalibrating = useShellStore((s) => s.setCalibrating);
  const setModeImmediate = useShellStore((s) => s.setModeImmediate);
  const completeFitts = useShellStore((s) => s.completeFitts);
  const cursor = useShellStore((s) => s.cursor);
  const lastIntent = useShellStore((s) => s.lastIntent);

  const [phase, setPhase] = useState<Phase>("intro");
  const [trialIndex, setTrialIndex] = useState(0);
  const [trials, setTrials] = useState<FittsTrial[]>([]);
  const [target, setTarget] = useState<FittsTarget | null>(null);
  const [startPos, setStartPos] = useState({ x: 0.5, y: 0.5 });
  const [startedAt, setStartedAt] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [dwellProgress, setDwellProgress] = useState(0);
  const [history, setHistory] = useState<FittsHistoryEntry[]>([]);
  const busyRef = useRef(false);
  const processedConfirm = useRef<number | null>(null);
  const seedRef = useRef(1);

  useEffect(() => {
    hydrate();
    setCalibrating(true);
    setModeImmediate("point", false);
    setHistory(loadFittsHistory());
    return () => setCalibrating(false);
  }, [hydrate, setCalibrating, setModeImmediate]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(id);
  }, [phase]);

  const finish = useCallback(
    (final: FittsTrial[]) => {
      const summary = summarizeFitts(final);
      completeFitts({
        throughput: summary.meanThroughput,
        hitRate: summary.hitRate,
        trials: final.length,
      });
      setHistory(pushFittsHistory(summary, final.length));
      setPhase("done");
    },
    [completeFitts]
  );

  const record = useCallback(
    (trial: FittsTrial) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setTrials((prev) => {
        const next = [...prev, trial];
        if (next.length >= FITTS_TRIAL_COUNT) {
          queueMicrotask(() => finish(next));
        } else {
          const pointer = useShellStore.getState().cursor;
          seedRef.current += 1;
          const nextTarget = nextFittsTarget(pointer, seedRef.current);
          setTarget(nextTarget);
          setStartPos({ ...pointer });
          setTrialIndex(next.length);
          setStartedAt(Date.now());
          setDeadline(Date.now() + FITTS_TIMEOUT_MS);
          setDwellProgress(0);
          queueMicrotask(() => {
            busyRef.current = false;
          });
        }
        return next;
      });
    },
    [finish]
  );

  useEffect(() => {
    if (phase !== "running" || !target || !deadline) return;
    if (now < deadline) return;
    record(
      scoreFittsTrial({
        start: startPos,
        target,
        mtMs: FITTS_TIMEOUT_MS,
        timedOut: true,
        selected: false,
      })
    );
  }, [deadline, now, phase, record, startPos, target]);

  const inside = target ? pointerInTarget(cursor, target) : false;

  useEffect(() => {
    if (phase !== "running" || !target || !inside) {
      setDwellProgress(0);
      return;
    }
    const dwellStart = Date.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - dwellStart) / FITTS_DWELL_MS);
      setDwellProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        record(
          scoreFittsTrial({
            start: startPos,
            target,
            mtMs: Date.now() - startedAt,
            timedOut: false,
            selected: true,
          })
        );
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [inside, phase, record, startPos, startedAt, target, trialIndex]);

  useEffect(() => {
    if (phase !== "running" || !target || !inside) return;
    if (!lastIntent) return;
    if (lastIntent.t === processedConfirm.current) return;
    const confirm =
      (lastIntent.type === "class_label" && lastIntent.label === "confirm") ||
      (lastIntent.type === "synthetic" &&
        (lastIntent.name === "confirm" || lastIntent.name === "enter"));
    if (!confirm) return;
    processedConfirm.current = lastIntent.t;
    record(
      scoreFittsTrial({
        start: startPos,
        target,
        mtMs: Date.now() - startedAt,
        timedOut: false,
        selected: true,
      })
    );
  }, [inside, lastIntent, phase, record, startPos, startedAt, target]);

  const start = () => {
    busyRef.current = false;
    processedConfirm.current = lastIntent?.t ?? null;
    const pointer = useShellStore.getState().cursor;
    seedRef.current = 1;
    const first = nextFittsTarget(pointer, seedRef.current);
    setTrials([]);
    setTrialIndex(0);
    setTarget(first);
    setStartPos({ ...pointer });
    setStartedAt(Date.now());
    setDeadline(Date.now() + FITTS_TIMEOUT_MS);
    setDwellProgress(0);
    setPhase("running");
  };

  const tp = meanThroughput(trials);
  const rate = hitRate(trials);
  const remainMs = Math.max(0, deadline - now);
  const summary = phase === "done" ? summarizeFitts(trials) : null;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Cursor Fitts
        </h1>
        <p className="mt-1 text-sm text-shell-muted">
          Scheduled small/medium/large targets at near/mid/far distances. Local
          Shannon bits/s — does <strong>not</strong> unlock ARM. Not a clinical
          score.
        </p>
      </div>

      {phase === "intro" && (
        <div className="space-y-3 rounded-xl border border-shell-border bg-shell-panel p-4">
          <p className="text-sm text-shell-fg/90">
            Move with arrows / WASD. Dwell (~{FITTS_DWELL_MS}ms) or Enter inside
            the target. {FITTS_TRIAL_COUNT} trials cycle width × distance.
          </p>
          <button
            type="button"
            className="shell-btn shell-btn-primary min-h-12 px-5"
            onClick={start}
          >
            Start Fitts slice
          </button>
          {history.length > 0 && (
            <div className="pt-2">
              <p className="mb-1 text-xs font-semibold text-shell-muted uppercase">
                Recent sessions
              </p>
              <ul className="space-y-0.5 text-xs text-shell-muted">
                {history.slice(0, 5).map((h) => (
                  <li key={h.at}>
                    {new Date(h.at).toLocaleString()} · hit{" "}
                    {Math.round(h.hitRate * 100)}%
                    {h.meanThroughput != null
                      ? ` · ${h.meanThroughput.toFixed(2)} b/s`
                      : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {phase === "running" && target && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 text-xs text-shell-muted">
            <span>
              Trial{" "}
              <strong className="text-shell-fg">
                {trialIndex + 1}/{FITTS_TRIAL_COUNT}
              </strong>
            </span>
            <span>
              Size{" "}
              <strong className="text-shell-fg tabular-nums">
                r={target.radius.toFixed(3)}
              </strong>
            </span>
            <span>
              Time left{" "}
              <strong className="text-shell-fg tabular-nums">
                {(remainMs / 1000).toFixed(1)}s
              </strong>
            </span>
            {tp != null && (
              <span>
                Running TP{" "}
                <strong className="text-cyan-300 tabular-nums">
                  {tp.toFixed(2)} b/s
                </strong>
              </span>
            )}
          </div>

          <div
            className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-shell-border bg-gradient-to-br from-zinc-950 to-zinc-900"
            aria-label="Fitts target canvas"
          >
            <div
              className={cn(
                "absolute rounded-full border-2 transition-colors",
                inside
                  ? "border-cyan-200 bg-cyan-400/35 ring-2 ring-cyan-300/40"
                  : "border-cyan-500/70 bg-cyan-600/25"
              )}
              style={{
                left: `${target.x * 100}%`,
                top: `${target.y * 100}%`,
                width: `${target.radius * 2 * 100}%`,
                height: `${target.radius * 2 * 100}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
            {inside && (
              <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded bg-black/50 px-2 py-0.5 text-[11px] text-cyan-100">
                Dwell {Math.round(dwellProgress * 100)}%
              </div>
            )}
            <div
              className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400/80"
              style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}
              aria-hidden
            />
          </div>
        </div>
      )}

      {phase === "done" && summary && (
        <div className="space-y-3 rounded-xl border border-shell-border bg-shell-panel p-4">
          <h2 className="text-lg font-semibold">Fitts results</h2>
          <p className="text-sm text-shell-fg/90">
            Hit rate{" "}
            <strong className="tabular-nums">{Math.round(rate * 100)}%</strong>
            {summary.meanThroughput != null ? (
              <>
                {" "}
                · mean TP{" "}
                <strong className="text-cyan-300 tabular-nums">
                  {summary.meanThroughput.toFixed(2)} b/s
                </strong>
              </>
            ) : (
              " · no successful hits"
            )}
            {summary.meanId != null ? (
              <>
                {" "}
                · mean ID{" "}
                <strong className="tabular-nums">
                  {summary.meanId.toFixed(2)}
                </strong>
              </>
            ) : null}
          </p>
          <ul className="grid gap-1 text-xs text-shell-muted sm:grid-cols-3">
            {summary.byRadius.map((b) => (
              <li
                key={b.radius}
                className="rounded-lg border border-shell-border bg-shell-bg px-2 py-1.5"
              >
                r={b.radius.toFixed(3)} · {b.hits} hits
                {b.meanTp != null ? ` · ${b.meanTp.toFixed(2)} b/s` : ""}
              </li>
            ))}
          </ul>
          <p className="text-xs text-shell-muted">
            Shannon Fitts ID = log₂(D/W + 1); TP = ID / MT. Local only — not a
            medical claim.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="shell-btn shell-btn-primary min-h-11 px-4"
              onClick={start}
            >
              Run again
            </button>
            <Link
              href="/gym?track=gesture"
              className="shell-btn shell-btn-secondary min-h-11 px-4 no-underline"
            >
              Gesture gym (ARM)
            </Link>
            <Link
              href="/"
              className="shell-btn shell-btn-ghost min-h-11 px-4 no-underline"
            >
              Back to shell
            </Link>
          </div>
        </div>
      )}

      {trials.length > 0 && phase !== "done" && (
        <ul className="space-y-1 text-xs text-shell-muted">
          {trials.map((t, i) => (
            <li key={`${t.target.id}-${i}`}>
              #{i + 1} {t.outcome} · r={t.target.radius.toFixed(3)}
              {t.throughput != null
                ? ` · ${t.throughput.toFixed(2)} b/s (ID ${t.idBits.toFixed(2)})`
                : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
