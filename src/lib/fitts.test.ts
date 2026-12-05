import { describe, expect, it } from "vitest";
import {
  distance2d,
  FITTS_RADIUS_STEPS,
  fittsId,
  hitRate,
  meanThroughput,
  nextFittsTarget,
  pointerInTarget,
  scoreFittsTrial,
  summarizeFitts,
} from "./fitts";

describe("fittsId", () => {
  it("is 1 bit when D equals W", () => {
    expect(fittsId(1, 1)).toBeCloseTo(1, 5);
  });

  it("grows with distance", () => {
    expect(fittsId(4, 1)).toBeGreaterThan(fittsId(1, 1));
  });
});

describe("scoreFittsTrial", () => {
  const target = { id: "t", x: 0.8, y: 0.5, radius: 0.05 };
  const start = { x: 0.2, y: 0.5 };

  it("scores a hit with throughput = ID / MT", () => {
    const trial = scoreFittsTrial({
      start,
      target,
      mtMs: 1000,
      timedOut: false,
      selected: true,
    });
    expect(trial.outcome).toBe("hit");
    expect(trial.mtSec).toBe(1);
    expect(trial.throughput).toBeCloseTo(trial.idBits, 5);
  });

  it("marks timeout without throughput", () => {
    const trial = scoreFittsTrial({
      start,
      target,
      mtMs: 8000,
      timedOut: true,
      selected: false,
    });
    expect(trial.outcome).toBe("timeout");
    expect(trial.throughput).toBeNull();
  });
});

describe("aggregates", () => {
  it("averages hit throughput only", () => {
    const target = { id: "t", x: 0.7, y: 0.5, radius: 0.05 };
    const start = { x: 0.3, y: 0.5 };
    const hit = scoreFittsTrial({
      start,
      target,
      mtMs: 500,
      timedOut: false,
      selected: true,
    });
    const miss = scoreFittsTrial({
      start,
      target,
      mtMs: 500,
      timedOut: true,
      selected: false,
    });
    expect(meanThroughput([hit, miss])).toBeCloseTo(hit.throughput!, 5);
    expect(hitRate([hit, miss])).toBe(0.5);
  });

  it("summarizeFitts breaks down by radius", () => {
    const start = { x: 0.5, y: 0.5 };
    const trials = FITTS_RADIUS_STEPS.map((radius, i) =>
      scoreFittsTrial({
        start,
        target: { id: `t${i}`, x: 0.8, y: 0.5, radius },
        mtMs: 1000,
        timedOut: false,
        selected: true,
      })
    );
    const s = summarizeFitts(trials);
    expect(s.byRadius).toHaveLength(3);
    expect(s.byRadius.every((b) => b.hits === 1)).toBe(true);
    expect(s.meanId).not.toBeNull();
  });
});

describe("nextFittsTarget", () => {
  it("stays on canvas and away from pointer", () => {
    const pointer = { x: 0.5, y: 0.5 };
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const t = nextFittsTarget(pointer, seed);
      expect(t.x).toBeGreaterThan(0.05);
      expect(t.x).toBeLessThan(0.95);
      expect(distance2d(pointer, t)).toBeGreaterThan(t.radius);
    }
  });

  it("cycles radius across the schedule", () => {
    const pointer = { x: 0.5, y: 0.5 };
    const a = nextFittsTarget(pointer, 1);
    const b = nextFittsTarget(pointer, 2);
    const c = nextFittsTarget(pointer, 3);
    expect(new Set([a.radius, b.radius, c.radius]).size).toBe(3);
  });

  it("pointerInTarget respects radius", () => {
    const t = { id: "t", x: 0.5, y: 0.5, radius: 0.1 };
    expect(pointerInTarget({ x: 0.55, y: 0.5 }, t)).toBe(true);
    expect(pointerInTarget({ x: 0.8, y: 0.5 }, t)).toBe(false);
  });
});
