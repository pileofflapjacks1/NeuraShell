"use client";

import { useEffect, useRef, useState } from "react";
import { useShellStore } from "@/lib/store";
import { suggestWords } from "@/lib/lexicon";
import {
  keyIndexFromCursor,
  resolveTypeKey,
  TYPE_FLAT,
  TYPE_ROWS,
} from "@/lib/type-keys";
import { cn } from "@/lib/utils";

/**
 * Type board — QWERTY-ish grid with scan, dwell, and local word prediction.
 * Suggestions are first-class low-DOF targets (1–4 / confirm).
 */
export function TypeBoard() {
  const mode = useShellStore((s) => s.mode);
  const typed = useShellStore((s) => s.typed);
  const appendTyped = useShellStore((s) => s.appendTyped);
  const backspaceTyped = useShellStore((s) => s.backspaceTyped);
  const applyTypedSuggestion = useShellStore((s) => s.applyTypedSuggestion);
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
  const suggestions = active ? suggestWords(typed, 4) : [];
  const suggestionFocus =
    suggestions.length > 0
      ? ((switchIndex % suggestions.length) + suggestions.length) %
        suggestions.length
      : -1;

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

  // Auto-scan: prefer cycling suggestions when present (low-DOF).
  useEffect(() => {
    if (!active || !autoScan) return;
    const n = suggestions.length > 0 ? suggestions.length : TYPE_FLAT.length;
    const id = window.setInterval(() => {
      setSwitchIndex((useShellStore.getState().switchIndex + 1) % n);
    }, Math.max(300, switchTimingMs));
    return () => window.clearInterval(id);
  }, [active, autoScan, setSwitchIndex, switchTimingMs, suggestions.length]);

  // Dwell on key under cursor (skipped while suggestion chips are the focus path
  // only if user is not dwelling — still allow dwell on keys).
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

  // Confirm: accept highlighted suggestion if any, else scan key.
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

    if (suggestions.length > 0 && suggestionFocus >= 0) {
      const word = suggestions[suggestionFocus];
      if (word) applyTypedSuggestion(word);
      return;
    }
    const label = TYPE_FLAT[highlight];
    if (label) commit(label);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, armed, lastIntent, highlight, suggestionFocus, suggestions]);

  // 1–4 while suggestions visible: jump + accept (via switch_binary already sets index;
  // also accept on number if we see switch with active while suggestions up — handled by
  // user pressing number then Enter; for one-shot, listen for switch_binary).
  useEffect(() => {
    if (!active || !armed || suggestions.length === 0) return;
    if (!lastIntent || lastIntent.type !== "switch_binary" || !lastIntent.active) return;
    if (lastIntent.t === processedT.current) return;
    const i = lastIntent.index;
    if (i < 0 || i >= suggestions.length) return;
    processedT.current = lastIntent.t;
    const word = suggestions[i];
    if (word) applyTypedSuggestion(word);
  }, [active, armed, lastIntent, suggestions, applyTypedSuggestion]);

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
          Type · scan · dwell · predictions (1–4) · Enter accepts highlight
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

      {suggestions.length > 0 && (
        <div
          className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="listbox"
          aria-label="Word suggestions"
        >
          {suggestions.map((word, i) => {
            const on = suggestionFocus === i;
            return (
              <button
                key={word}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => applyTypedSuggestion(word)}
                className={cn(
                  "shell-btn min-h-12 px-2 text-sm font-semibold",
                  safeMode && "min-h-14",
                  on
                    ? "border-emerald-400 bg-emerald-500/25 text-emerald-50 ring-2 ring-emerald-400/40"
                    : "border-shell-border bg-shell-bg"
                )}
              >
                <span className="mr-1 font-mono text-shell-muted">{i + 1}</span>
                {word}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        {TYPE_ROWS.map((row, ri) => {
          const rowStart = cellOffset;
          cellOffset += row.length;
          return (
            <div key={ri} className="flex flex-wrap justify-center gap-1.5">
              {row.map((k, ki) => {
                const cellIndex = rowStart + ki;
                const on =
                  active && suggestions.length === 0 && highlight === cellIndex;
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
