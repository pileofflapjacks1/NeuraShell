import { describe, expect, it } from "vitest";
import {
  computeOsChecklist,
  healthUrlFromEndpoint,
  OS_RELAY_COMMAND,
} from "./checklist";
import { DEFAULT_MAPPINGS } from "@/lib/intents/mapping";

const base = {
  armed: true,
  frozen: false,
  hold: false,
  safeMode: true,
  liveConfirmed: true,
  relayOk: true as boolean | null,
  lastGymAt: Date.now(),
  lastGymMissRate: 0.1,
  mappings: DEFAULT_MAPPINGS,
};

describe("computeOsChecklist", () => {
  it("passes when every required step is green", () => {
    const r = computeOsChecklist(base);
    expect(r.canLive).toBe(true);
    expect(r.next).toBeNull();
    expect(r.summary).toMatch(/Ready for live/);
  });

  it("blocks on missing relay first", () => {
    const r = computeOsChecklist({ ...base, relayOk: false });
    expect(r.canLive).toBe(false);
    expect(r.next?.id).toBe("relay");
    expect(r.next?.detail).toContain(OS_RELAY_COMMAND);
  });

  it("blocks on stale gym before arm when both fail", () => {
    const r = computeOsChecklist({
      ...base,
      lastGymAt: null,
      mappings: { ...DEFAULT_MAPPINGS },
      armed: false,
    });
    expect(r.canLive).toBe(false);
    expect(r.next?.id).toBe("gym");
    expect(r.next?.href).toBe("/gym");
  });

  it("requires Safe confirm only when Safe mode is on", () => {
    const blocked = computeOsChecklist({
      ...base,
      safeMode: true,
      liveConfirmed: false,
    });
    expect(blocked.canLive).toBe(false);
    expect(blocked.next?.id).toBe("safe");

    const open = computeOsChecklist({
      ...base,
      safeMode: false,
      liveConfirmed: false,
    });
    expect(open.canLive).toBe(true);
  });

  it("blocks when frozen even if armed", () => {
    const r = computeOsChecklist({ ...base, frozen: true });
    expect(r.canLive).toBe(false);
    expect(r.next?.id).toBe("session");
  });
});

describe("healthUrlFromEndpoint", () => {
  it("maps /intent to /health", () => {
    expect(healthUrlFromEndpoint("http://127.0.0.1:8765/intent")).toBe(
      "http://127.0.0.1:8765/health"
    );
  });

  it("falls back on bad URLs", () => {
    expect(healthUrlFromEndpoint("not a url")).toBe(
      "http://127.0.0.1:8765/health"
    );
  });
});
