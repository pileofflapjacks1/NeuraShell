/**
 * Intent → OS sample format (matches Beach packages/intent-to-os JSON stream).
 * Computer-side only — never implant APIs.
 */

/** Which mouse button a click sample should fire (Telepathy-style 3-click surface). */
export type OsButton = "left" | "right" | "middle";

export type OsSample = {
  vx: number;
  vy: number;
  /** 0–1 click probability / confirm strength */
  click: number;
  /** unix seconds (Intent→OS) or ms — we send seconds for CLI compatibility */
  t: number;
  /** Defaults to left when omitted (backward compatible). */
  button?: OsButton;
};

export type OsActuateMode = "off" | "dry-run" | "live";

export type OsPreviewLine = {
  id: number;
  at: number;
  kind: "move" | "click" | "skip" | "post" | "error" | "info";
  text: string;
};

/**
 * Click strength the receiver treats as a click (Intent→OS `--click-threshold`
 * default). An accepted click is never emitted below this.
 */
export const OS_CLICK_MIN = 0.85;

export const DEFAULT_OS_ENDPOINT = "http://127.0.0.1:8765/intent";
export const DEFAULT_OS_WS_URL = "ws://127.0.0.1:8765/ws";
export const MAX_OS_PREVIEW = 48;
