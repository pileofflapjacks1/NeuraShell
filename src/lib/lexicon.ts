/**
 * Tiny local lexicon for type-board word prediction.
 * Computer-side only — no network, no cloud neural data.
 */

/** High-frequency English words useful for short messages / demos. */
export const LEXICON: readonly string[] = [
  "a",
  "about",
  "after",
  "again",
  "all",
  "also",
  "and",
  "any",
  "are",
  "as",
  "at",
  "back",
  "be",
  "because",
  "been",
  "before",
  "being",
  "between",
  "both",
  "but",
  "by",
  "call",
  "can",
  "come",
  "could",
  "day",
  "did",
  "do",
  "does",
  "done",
  "down",
  "each",
  "even",
  "every",
  "first",
  "for",
  "from",
  "get",
  "give",
  "go",
  "good",
  "had",
  "has",
  "have",
  "he",
  "help",
  "her",
  "here",
  "him",
  "his",
  "how",
  "i",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "just",
  "know",
  "like",
  "look",
  "make",
  "me",
  "more",
  "most",
  "my",
  "need",
  "new",
  "no",
  "not",
  "now",
  "of",
  "on",
  "one",
  "only",
  "or",
  "other",
  "our",
  "out",
  "over",
  "own",
  "people",
  "please",
  "right",
  "said",
  "same",
  "see",
  "she",
  "should",
  "so",
  "some",
  "still",
  "such",
  "take",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "time",
  "to",
  "too",
  "two",
  "up",
  "us",
  "use",
  "very",
  "want",
  "was",
  "way",
  "we",
  "well",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "will",
  "with",
  "work",
  "would",
  "yes",
  "you",
  "your",
  // BCI / a11y flavor (still generic English)
  "hello",
  "thanks",
  "thank",
  "stop",
  "hold",
  "ready",
  "arm",
  "click",
  "open",
  "close",
  "next",
  "previous",
  "select",
  "confirm",
  "cancel",
  "message",
  "home",
  "settings",
];

/** Current incomplete word at the end of `typed` (letters only). */
export function currentPrefix(typed: string): string {
  const m = typed.match(/[a-zA-Z]+$/);
  return m ? m[0].toLowerCase() : "";
}

/**
 * Rank lexicon matches for a prefix. Exact prefix first, then shorter words.
 * Returns up to `limit` completions (full words, not just suffixes).
 */
export function suggestWords(
  typed: string,
  limit = 4,
  lexicon: readonly string[] = LEXICON
): string[] {
  const prefix = currentPrefix(typed);
  if (!prefix || prefix.length < 1) return [];

  const hits = lexicon.filter(
    (w) => w.startsWith(prefix) && w.length > prefix.length
  );
  hits.sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length;
    return a.localeCompare(b);
  });

  // Prefer unique; if prefix itself is a word and we have room, skip echoing it.
  const out: string[] = [];
  for (const w of hits) {
    if (out.length >= limit) break;
    out.push(w);
  }
  return out;
}

/** Replace the trailing prefix with `word` (+ trailing space). */
export function applySuggestion(typed: string, word: string): string {
  const prefix = currentPrefix(typed);
  if (!prefix) return (typed + word + " ").slice(0, 200);
  return (typed.slice(0, typed.length - prefix.length) + word + " ").slice(0, 200);
}
