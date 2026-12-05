import { describe, expect, it } from "vitest";
import { formatOsPreview, intentToOsSample } from "./mapper";
import { DEFAULT_MAPPINGS } from "@/lib/intents/mapping";
import { OS_CLICK_MIN } from "./types";

describe("intentToOsSample", () => {
  it("maps velocity_2d", () => {
    const s = intentToOsSample({
      type: "velocity_2d",
      vx: 0.5,
      vy: -0.2,
      t: 1_700_000_000_000,
    });
    expect(s).toMatchObject({ vx: 0.5, vy: -0.2, click: 0 });
    expect(s!.t).toBeCloseTo(1_700_000_000, 0);
  });

  it("maps confirm class_label to left click", () => {
    const s = intentToOsSample(
      { type: "class_label", label: "confirm", confidence: 0.9, t: 1000 },
      { clickThreshold: 0.65 }
    );
    expect(s?.click).toBe(0.9);
    expect(s?.button).toBe("left");
  });

  it("lifts an accepted click to a strength the receiver accepts", () => {
    const s = intentToOsSample(
      { type: "class_label", label: "confirm", confidence: 0.7, t: 1000 },
      { clickThreshold: 0.65 }
    );
    expect(s?.click).toBe(OS_CLICK_MIN);
  });

  it("ignores low confidence confirm", () => {
    const s = intentToOsSample(
      { type: "class_label", label: "confirm", confidence: 0.2, t: 1000 },
      { clickThreshold: 0.65 }
    );
    expect(s).toBeNull();
  });

  it("maps click_right and click_middle labels", () => {
    const right = intentToOsSample(
      { type: "class_label", label: "click_right", confidence: 1, t: 1000 },
      { clickThreshold: 0.65 }
    );
    expect(right).toMatchObject({ click: 1, button: "right" });

    const middle = intentToOsSample(
      { type: "class_label", label: "click_middle", confidence: 1, t: 1000 },
      { clickThreshold: 0.65 }
    );
    expect(middle).toMatchObject({ click: 1, button: "middle" });
  });

  it("after accepted gym remap, mapper emits the new gesture id", () => {
    const mappings = { ...DEFAULT_MAPPINGS, click: "switch" as const };
    const viaSwitch = intentToOsSample(
      { type: "switch_binary", index: 1, active: true, t: 1000 },
      { mappings }
    );
    expect(viaSwitch?.click).toBeGreaterThanOrEqual(0.85);

    const viaOldConfirm = intentToOsSample(
      { type: "class_label", label: "confirm", confidence: 0.95, t: 1000 },
      { mappings }
    );
    expect(viaOldConfirm).toBeNull();

    const preview = formatOsPreview(viaSwitch!, "dry-run", false, "switch", "switch");
    expect(preview.text).toMatch(/via switch/);
    expect(preview.text).toMatch(/click←switch/);
  });
});

describe("formatOsPreview", () => {
  it("labels clicks", () => {
    const f = formatOsPreview({ vx: 0, vy: 0, click: 0.9, t: 1 }, "dry-run");
    expect(f.kind).toBe("click");
    expect(f.text).toContain("CLICK");
  });

  it("labels right and middle clicks", () => {
    expect(
      formatOsPreview({ vx: 0, vy: 0, click: 0.9, button: "right", t: 1 }, "dry-run")
        .text
    ).toContain("RCLICK");
    expect(
      formatOsPreview({ vx: 0, vy: 0, click: 0.9, button: "middle", t: 1 }, "dry-run")
        .text
    ).toContain("MCLICK");
  });
});
