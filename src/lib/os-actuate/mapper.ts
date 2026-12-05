import type { GestureId, IntentEvent } from "@/lib/intents/types";
import {
  DEFAULT_MAPPINGS,
  gestureFromIntent,
  type ActionMappings,
} from "@/lib/intents/mapping";
import { OS_CLICK_MIN, type OsButton, type OsSample } from "./types";

export type OsMapOpts = {
  clickThreshold?: number;
  mappings?: ActionMappings;
};

/**
 * Map shell intent vocabulary → Intent→OS sample.
 * - velocity → move
 * - mappings.click gesture → left click (gym remap)
 * - class_label click_right / right → right click
 * - class_label click_middle / middle → middle click
 */
export function intentToOsSample(
  event: IntentEvent,
  opts?: OsMapOpts
): OsSample | null {
  const clickThreshold = opts?.clickThreshold ?? 0.65;
  const mappings = opts?.mappings ?? DEFAULT_MAPPINGS;
  const tSec = event.t > 1e12 ? event.t / 1000 : event.t;

  if (event.type === "velocity_2d") {
    return {
      vx: clamp(event.vx, -1, 1),
      vy: clamp(event.vy, -1, 1),
      click: 0,
      t: tSec,
    };
  }

  const button = buttonFromIntent(event);
  if (button === "right" || button === "middle") {
    const strength = clickStrength(event, clickThreshold);
    if (strength <= 0) return null;
    return { vx: 0, vy: 0, click: strength, button, t: tSec };
  }

  const via = gestureFromIntent(event);
  if (via && via === mappings.click) {
    const strength = clickStrength(event, clickThreshold);
    if (strength <= 0) return null;
    return { vx: 0, vy: 0, click: strength, button: "left", t: tSec };
  }

  return null;
}

/** Direct multi-button labels (Telepathy left/right/middle). */
export function buttonFromIntent(event: IntentEvent): OsButton | null {
  if (event.type !== "class_label") return null;
  const label = event.label.toLowerCase();
  if (
    label === "click_right" ||
    label === "right" ||
    label === "right_click"
  ) {
    return "right";
  }
  if (
    label === "click_middle" ||
    label === "middle" ||
    label === "middle_click"
  ) {
    return "middle";
  }
  if (label === "click_left" || label === "left" || label === "left_click") {
    return "left";
  }
  return null;
}

function clickStrength(event: IntentEvent, clickThreshold: number): number {
  if (event.type === "class_label") {
    // Once the shell threshold accepts the gesture, emit a strength the
    // receiver also accepts. Otherwise 0.65–0.85 clicks in the shell only.
    if (event.confidence < clickThreshold) return 0;
    return Math.min(1, Math.max(event.confidence, OS_CLICK_MIN));
  }
  if (event.type === "switch_binary" && event.active) return 0.9;
  if (event.type === "synthetic") return 0.9;
  return 0;
}

export function mappingGestureForSample(
  event: IntentEvent,
  mappings: ActionMappings = DEFAULT_MAPPINGS
): GestureId | null {
  if (buttonFromIntent(event) === "right" || buttonFromIntent(event) === "middle") {
    return null;
  }
  const via = gestureFromIntent(event);
  if (via && via === mappings.click) return via;
  return null;
}

export function formatOsPreview(
  sample: OsSample,
  mode: "dry-run" | "live",
  posted?: boolean,
  via?: GestureId | null,
  clickMapsTo?: GestureId
): { kind: "move" | "click" | "post"; text: string } {
  const moving = Math.hypot(sample.vx, sample.vy) > 0.02;
  const viaBit = via ? ` via ${via}` : "";
  const mapBit = clickMapsTo ? ` (click←${clickMapsTo})` : "";
  const button = sample.button ?? "left";
  if (sample.click >= OS_CLICK_MIN) {
    const btn =
      button === "left" ? "CLICK" : button === "right" ? "RCLICK" : "MCLICK";
    return {
      kind: posted ? "post" : "click",
      text: `${mode === "live" && posted ? "LIVE " : ""}${btn}${viaBit}${mapBit} click=${sample.click.toFixed(2)}`,
    };
  }
  if (moving) {
    return {
      kind: posted ? "post" : "move",
      text: `${mode === "live" && posted ? "LIVE " : ""}move vx=${sample.vx.toFixed(2)} vy=${sample.vy.toFixed(2)}${mapBit}`,
    };
  }
  return {
    kind: "move",
    text: `${mode} idle vx=${sample.vx.toFixed(2)} vy=${sample.vy.toFixed(2)}${mapBit}`,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
