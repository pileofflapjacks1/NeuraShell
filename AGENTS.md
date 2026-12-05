# AGENTS.md — NeuraShell

You are working on **NeuraShell only** unless the user asks to edit another suite repo.

## Product

Computer-side **control plane** for high-bandwidth intent users.  
**Shipped:** 0.7.0 — OS daily path, Fitts gym, multi-click on 0.6.1 safety harden. See `SHIP.md`, `CHANGELOG.md`, `docs/WHAT-IS-NEURASHELL.md`.

Not implant software. Not medical. Not Neuralink-affiliated.  
Not Binder (TCG). Not NFA (flow). Not Beach (catalog).

## Boundaries (0.7.0)

- Simulator-first: synthetic + keyboard always work.
- Undo timeline lists the stack newest first (mode, typed character, click target, safe mode). UNDO, ⌘Z / Ctrl+Z, and the newest row each pop one entry. No redo, no skip-to-older. ARM, OS live, and Bridge link changes stay off the stack.
- Optional Bridge: soft WS / BroadcastChannel only. Badge is connecting until `onopen`, then open, or lost. Loss while armed HOLDs and drops live OS to dry-run. Keyboard and synthetic work with no Bridge.
- Intent vocab: `velocity_2d` | `class_label` | `switch_binary` | `synthetic`.
- Gestures (wizard/gym): `dwell` | `key` | `switch` | `confirm`.
- Outputs: `ui_only` + optional `os_mouse` (dry-run / local POST + WS relay).
- Actuate OS: dry-run default; live needs ARM + Safe confirm + gym mapping; STOP → dry-run. Checklist + `pnpm os:smoke`; multi-click left/right/middle.
- `/gym` Gesture track gates ARM; Cursor Fitts is practice-only (local bits/s).
- Session Ready is a **hard ARM gate** (gym freshness required; no score bypass). `arm()` no-ops if `!canArm`.
- Freeze UI, calibration, record/replay — all in scope as shipped.
- Do **not** add implant SDKs, medical features, accounts, monorepo merges, or cloud neural data without explicit ask.

## Layout

```
src/app/           / /demo /calibrate /gym /a11y /settings
src/components/    panic, freeze, session-ready, actuate-os, …
src/lib/intents/   adapters + recording + gesture mapping
src/lib/gym.ts     slice scoring / freshness
src/lib/fitts.ts   Cursor Fitts ITR helpers
src/lib/os-actuate/  Intent→OS samples + checklist
src/lib/profiles/  local JSON (mappings + gym stamp)
src/lib/store.ts   Zustand
docs/              WHAT-IS-NEURASHELL.md
SHIP.md            MVP ship checklist
CHANGELOG.md
```

## Commands

```bash
pnpm dev
pnpm test
pnpm build
pnpm os:relay   # optional local OS live POST + WS target
pnpm os:smoke   # health + sample posts (relay must be up)
```

## Commits

Author: Joe \<pileofflapjacks1@gmail.com\>

## Beach

Listing already live. Re-seed from `LISTING.md` + `neurabeach-manifest.json` when version or demo URL changes.
