"use client";

import { useEffect, useState } from "react";
import {
  clearJournal,
  loadJournal,
  type JournalEntry,
  type JournalKind,
} from "@/lib/journal";
import { cn } from "@/lib/utils";

const KIND_COLOR: Record<JournalKind, string> = {
  arm: "text-emerald-300",
  disarm: "text-shell-muted",
  stop: "text-red-300",
  hold: "text-amber-200",
  release: "text-cyan-200",
  bridge: "text-violet-200",
  gym: "text-cyan-300",
  fitts: "text-sky-200",
  os: "text-orange-200",
  info: "text-shell-muted",
};

export function SessionJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);

  const refresh = () => setEntries(loadJournal());

  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, 2000);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "neurashell.journal.v1") refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("neurashell-journal", refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("neurashell-journal", refresh);
    };
  }, []);

  return (
    <section
      aria-labelledby="session-journal-heading"
      className="rounded-xl border border-shell-border bg-shell-panel p-4 sm:p-5"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="session-journal-heading"
          className="text-sm font-semibold tracking-wide text-shell-muted uppercase"
        >
          Session journal
        </h2>
        <button
          type="button"
          className="shell-btn shell-btn-ghost min-h-10 px-3 text-xs"
          onClick={() => {
            clearJournal();
            refresh();
          }}
        >
          Clear
        </button>
      </div>
      <p className="mb-3 text-xs text-shell-muted">
        Local-only log of ARM, STOP/HOLD, Bridge, gym, Fitts, OS. No cloud. No
        neural data.
      </p>
      <ul
        className="max-h-48 space-y-1 overflow-y-auto font-mono text-[11px] leading-relaxed"
        aria-live="polite"
      >
        {entries.length === 0 ? (
          <li className="text-shell-muted">No events yet this browser.</li>
        ) : (
          entries.map((e) => (
            <li key={e.id} className="flex gap-2">
              <span className="shrink-0 text-shell-muted tabular-nums">
                {new Date(e.at).toLocaleTimeString()}
              </span>
              <span
                className={cn(
                  "shrink-0 uppercase",
                  KIND_COLOR[e.kind] ?? "text-shell-muted"
                )}
              >
                {e.kind}
              </span>
              <span className="text-shell-fg/90">{e.text}</span>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
