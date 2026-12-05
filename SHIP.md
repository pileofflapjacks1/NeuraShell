# Ship — NeuraShell

**Current:** 0.7.2 word prediction + low-DOF + suite smoke · 2026-12-05  
**Previous:** 0.7.1 Fitts depth + type board + journal · 2026-12-05  

## 0.7.2

- [x] `pnpm test` green
- [x] `pnpm build` green
- [x] Word predictions on type board (1–4 / Enter) with undo
- [x] Switch confirm selects lit option
- [x] `pnpm suite:smoke` soft Bridge + OS probe + walkthrough
- [x] Version artifacts at 0.7.2

```bash
git tag -a v0.7.2 -m "NeuraShell 0.7.2 word prediction + low-DOF + suite smoke"
git push origin v0.7.2
```

## Version lock

| Artifact | Version |
|----------|---------|
| `package.json` | `0.7.2` |
| `neurabeach-manifest.json` | `0.7.2` |
| `LISTING.md` | `0.7.2` |

## After ship

- Next: suite Binder E2E when Bridge is local; faster re-gym  
- Later: PWA, custom domain  
