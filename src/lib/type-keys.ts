/** Flattened QWERTY-ish type board layout helpers. */

export const TYPE_ROWS: string[][] = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
  ["␣", ".", ",", "⌫", "↵"],
];

export const TYPE_FLAT = TYPE_ROWS.flat();

export function resolveTypeKey(
  label: string
): string | "backspace" | "enter" | "space" {
  if (label === "␣") return "space";
  if (label === "⌫") return "backspace";
  if (label === "↵") return "enter";
  return label;
}

/** Map normalized cursor (0–1) onto the flattened key index. */
export function keyIndexFromCursor(
  x: number,
  y: number,
  count = TYPE_FLAT.length
): number {
  const cols = 10;
  const rows = Math.ceil(count / cols);
  const col = Math.min(cols - 1, Math.max(0, Math.floor(x * cols)));
  const row = Math.min(rows - 1, Math.max(0, Math.floor(y * rows)));
  return Math.min(count - 1, Math.max(0, row * cols + col));
}
