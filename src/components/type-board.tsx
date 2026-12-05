"use client";

import { useEffect, useRef, useState } from "react";
import { useShellStore } from "@/lib/store";
import {
  keyIndexFromCursor,
  resolveTypeKey,
  TYPE_FLAT,
  TYPE_ROWS,
} from "@/lib/type-keys";
import { cn } from "@/lib/utils";

/**
 * Type board — QWERTY-ish grid with switch scan, auto-scan, and dwell-on-key.
 */
export function TypeBoard() {
  const mode = useShellStore((s) => s.mode);
  const typed = useShellStore((s) => s.typed);
  const appendTyped = useShellStore((s) => s.appendTyped);
  const backspaceTyped = useShellStore((s) => s.backspaceTyped);
  const switchIndex = useShellStore((s) => s.switchIndex);
  const setSwitchIndex = useShellStore((s) => s.setSwitchIndex);
  const safeMode = useShellStore((s) => s.safeMode);
  const cursor = useShellStore((s) => s.cursor);
  const lastIntent = useShellStore((s) => s.lastIntent);
  const dwellMs = useShellStore((s) => s.profile.dwellMs);
  const switchTimingMs = useShellStore((s) => s.profile.switchTimingMs);
  const armed = useShellStore((s) => s.armed);

  const [autoScan, setAutoScan] = useState(false);
  const [dwellProgress, setDwellProgress] = useState(0);
  const dwellKey = useRef<number | null>(null);
  const processedT = useRef<number | null>(null);

  const active = mode === "type";
  const highlight = active
    ? ((switchIndex % TYPE_FLAT.length) + TYPE_FLAT.length) % TYPE_FLAT.length
    : -1;
  const dwellIndex = active ? keyIndexFromCursor(cursor.x, cursor.y) : -1;

  const commit = (label: string) => {
    const kind = resolveTypeKey(label);
    if (kind === "backspace") backspaceTyped();
    else if (kind === "enter") appendTyped("\n");
    else if (kind === "space") appendTyped(" ");
    else appendTyped(kind);
  };

  useEffect(() => {
    if (!active || !autoScan) return;
    const id = window.setInterval(() => {
      setSwitchIndex(
        (useShellStore.getState().switchIndex + 1) % TYPE_FLAT.length
      );
    }, Math.max(300, switchTimingMs));
    return () => window.clearInterval(id);
  }, [active, autoScan, setSwitchIndex, switchTimingMs]);

  useEffect(() => {
    if (!active || !armed) {
      setDwellProgress(0);
      dwellKey.current = null;
      return;
    }
    if (dwellIndex < 0) return;
    if (dwellKey.current !== dwellIndex) {
      dwellKey.current = dwellIndex;
      setDwellProgress(0);
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / dwellMs);
      setDwellProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        const label = TYPE_FLAT[dwellIndex];
        if (label) commit(label);
        setDwellProgress(0);
        dwellKey.current = null;
      }
    }, 40);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, armed, dwellIndex, dwellMs, cursor.x, cursor.y]);

  useEffect(() => {
    if (!active || !armed) return;
    if (!lastIntent) return;
    if (lastIntent.t === processedT.current) return;
    const confirm =
      (lastIntent.type === "class_label" &&
        (lastIntent.label === "confirm" || lastIntent.label === "select")) ||
      (lastIntent.type === "synthetic" && lastIntent.name === "confirm");
    if (!confirm) return;
    processedT.current = lastIntent.t;
    const label = TYPE_FLAT[highlight];
    if (label) commit(label);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, armed, lastIntent, highlight]);

  let cellOffset = 0;

  return (
    <div
      className={cn(
        "rounded-xl border border-shell-border bg-shell-panel p-4",
        !active && "opacity-60"
      )}
      aria-label="Type board"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-shell-muted">
          Type board · scan · dwell under cursor · Enter confirms highlight
        </p>
        <label className="flex items-center gap-2 text-xs text-shell-muted">
          <input
            type="checkbox"
            checked={autoScan}
            onChange={(e) => setAutoScan(e.target.checked)}
            disabled={!active}
          />
          Auto-scan
        </label>
      </div>
      <div
        className="mb-3 min-h-14 whitespace-pre-wrap rounded-lg border border-shell-border bg-shell-bg px-3 py-2 font-mono text-lg text-shell-fg"
        aria-live="polite"
      >
        {typed || <span className="text-shell-muted">…</span>}
      </div>
      <div className="space-y-2">
        {TYPE_ROWS.map((row, ri) => {
          const rowStart = cellOffset;
          cellOffset += row.length;
          return (
            <div key={ri} className="flex flex-wrap justify-center gap-1.5">
              {row.map((k, ki) => {
                const cellIndex = rowStart + ki;
                const on = active && highlight === cellIndex;
                const under = active && dwellIndex === cellIndex;
                return (
                  <button
                    key={`${ri}-${k}-${cellIndex}`}
                    type="button"
                    onClick={() => {
                      setSwitchIndex(cellIndex);
                      commit(k);
                    }}
                    className={cn(
                      "shell-btn min-h-11 min-w-10 px-2 font-mono text-sm font-semibold sm:min-h-12 sm:min-w-11",
                      safeMode && "min-h-12 sm:min-h-14",
                      k === "␣" && "min-w-24 sm:min-w-28",
                      on && "border-cyan-400 bg-cyan-500/25 text-cyan-50",
                      under && !on && "border-amber-400/60 bg-amber-500/10",
                      !on && !under && "border-shell-border bg-shell-bg"
                    )}
                  >
                    {k}
                    {under && active && armed && dwellProgress > 0 ? (
                      <span className="ml-1 text-[10px] text-amber-200 tabular-nums">
                        {Math.round(dwellProgress * 100)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
