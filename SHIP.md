# Ship — NeuraShell

**Current:** 0.7.0 OS daily path + Fitts + multi-click · 2026-12-05  
**Previous:** 0.6.1 safety gates + keyboard sim · 2026-12-04  

## 0.7.0

- [x] `pnpm test` green
- [x] `pnpm build` green
- [x] `CHANGELOG.md` 0.7.0
- [x] `package.json`, `LISTING.md`, `neurabeach-manifest.json` at 0.7.0
- [x] Actuate OS checklist + auto `/health` probe + `pnpm os:smoke`
- [x] Relay WS `ws://127.0.0.1:8765/ws` for Intent→OS
- [x] Cursor Fitts track (practice only; Gesture gym still ARM gate)
- [x] Multi-click left/right/middle (R / M keys) + demo dry-run step

Tag when you want it:

```bash
git tag -a v0.7.0 -m "NeuraShell 0.7.0 OS daily path + Fitts + multi-click"
git push origin v0.7.0
```

---

## 0.6.1

- [x] `pnpm test` green
- [x] `pnpm build` green
- [x] `CHANGELOG.md` 0.6.1
- [x] `package.json`, `LISTING.md`, `neurabeach-manifest.json` at 0.6.1
- [x] Safety: STOP/HOLD/session stop/Bridge loss → OS dry-run + zero sample; ARM needs delivering session; shared click threshold
- [x] Keyboard sim: focused controls, modifier chords, no stuck velocity on blur

Tag when you want it:

```bash
git tag -a v0.6.1 -m "NeuraShell 0.6.1 safety gates + keyboard sim"
git push origin v0.6.1
```

---

## Version lock

| Artifact | Version |
|----------|---------|
| `package.json` | `0.7.0` |
| `neurabeach-manifest.json` | `0.7.0` |
| `LISTING.md` | `0.7.0` |
| Beach catalog part | `0.7.0` |
| Beach seed (catalog) | keep in sync on Beach deploys |

**Do not bump** for cosmetic docs-only fixes unless you re-list on Beach.

---

## Suggested git tag

```bash
git tag -a v0.7.0 -m "NeuraShell 0.7.0 OS daily path + Fitts + multi-click"
git push origin v0.7.0
```

---

## After ship (non-blocking)

- Beach `seed:sync` after version bump  
- Tag + push `v0.7.0`  
- Next candidates: Fitts depth, type-mode upgrade, session journal  
- Later only if demanded: PWA, custom domain  
