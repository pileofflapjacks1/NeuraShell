/**
 * Local session journal — ARM / HOLD / Bridge / gym / Fitts events.
 * Browser localStorage only. Not neural data. Not cloud.
 */

export const JOURNAL_KEY = "neurashell.journal.v1";
export const JOURNAL_MAX = 80;

export type JournalKind =
  | "arm"
  | "disarm"
  | "stop"
  | "hold"
  | "release"
  | "bridge"
  | "gym"
  | "fitts"
  | "os"
  | "info";

export type JournalEntry = {
  id: string;
  at: number;
  kind: JournalKind;
  text: string;
};

function canStore(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadJournal(): JournalEntry[] {
  if (!canStore()) return [];
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is JournalEntry =>
          !!e &&
          typeof e === "object" &&
          typeof (e as JournalEntry).id === "string" &&
          typeof (e as JournalEntry).at === "number" &&
          typeof (e as JournalEntry).text === "string"
      )
      .slice(0, JOURNAL_MAX);
  } catch {
    return [];
  }
}

export function appendJournal(
  kind: JournalKind,
  text: string,
  at = Date.now()
): JournalEntry[] {
  const entry: JournalEntry = {
    id: `${at}-${Math.random().toString(36).slice(2, 8)}`,
    at,
    kind,
    text: text.slice(0, 200),
  };
  const next = [entry, ...loadJournal()].slice(0, JOURNAL_MAX);
  if (canStore()) {
    try {
      window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("neurashell-journal"));
    } catch {
      /* quota */
    }
  }
  return next;
}

export function clearJournal(): void {
  if (!canStore()) return;
  try {
    window.localStorage.removeItem(JOURNAL_KEY);
  } catch {
    /* ignore */
  }
}
