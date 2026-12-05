"use client";

import { useEffect, useState } from "react";
import { IntentHost } from "@/components/intent-host";
import { DisclaimerBanner } from "@/components/disclaimer-banner";
import { PanicBar } from "@/components/panic-bar";
import { FreezeOverlay } from "@/components/freeze-overlay";
import { ShellNav } from "@/components/shell-nav";
import { GymSession } from "@/components/gym-session";
import { FittsGym } from "@/components/fitts-gym";
import { cn } from "@/lib/utils";

type Track = "gesture" | "fitts";

export default function GymPage() {
  const [track, setTrack] = useState<Track>("gesture");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("track");
    if (q === "fitts" || q === "gesture") setTrack(q);
  }, []);

  const select = (next: Track) => {
    setTrack(next);
    const url = new URL(window.location.href);
    url.searchParams.set("track", next);
    window.history.replaceState({}, "", url.pathname + url.search);
  };

  return (
    <div className="flex min-h-full flex-col">
      <IntentHost />
      <DisclaimerBanner />
      <PanicBar />
      <FreezeOverlay />
      <ShellNav active="/gym" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-4">
        <div
          className="mb-4 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Gym track"
        >
          <button
            type="button"
            role="tab"
            aria-selected={track === "gesture"}
            className={cn(
              "shell-btn min-h-11 px-4 text-sm",
              track === "gesture" ? "shell-btn-primary" : "shell-btn-secondary"
            )}
            onClick={() => select("gesture")}
          >
            Gesture (ARM gate)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={track === "fitts"}
            className={cn(
              "shell-btn min-h-11 px-4 text-sm",
              track === "fitts" ? "shell-btn-primary" : "shell-btn-secondary"
            )}
            onClick={() => select("fitts")}
          >
            Cursor Fitts
          </button>
        </div>
        {track === "gesture" ? <GymSession /> : <FittsGym />}
      </main>
    </div>
  );
}
