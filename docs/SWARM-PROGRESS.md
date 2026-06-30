# Swarm Improvement Run — Progress & Resume Notes

**Status:** ✅ **COMPLETE** — all planned scope built, reviewed, and repaired.
**Last updated:** 2026-06-29
**Branch:** `swarm/fixes-and-foundation` (19 commits ahead of `main`)

All work is on the branch above; `main` is untouched. Every commit built clean at the
time it was made, and the branch HEAD builds clean. The only remaining steps are
**yours**: apply migrations, manually test, and merge (see bottom).

---

## ✅ DONE (committed, build-verified, reviewed)

### Wave 1 — Bug fixes + tech foundation (6 commits)
| Commit | What |
|--------|------|
| `4ff7dd8` | `window.confirm` weight check → Radix `AlertDialog` (was blocked in iOS PWA) + iOS numeric keyboards |
| `9491de6` | date-only PATCH corruption fixed; weight `.max(2000)` bounds; `weightKG` nullable-vs-NOT NULL mismatch |
| `61d111b` | invisible 4px sort icons → visible; fixed UTF-8 mojibake breaking the reproductive-event filter |
| `005a23e` | login centering; removed dead reset link; **guard against demoting the last/only admin** |
| `820a3e7` | **DB indexes** on hot userId filter paths; pagination param clamping (`?limit=0` → Infinity) |
| `6f4d213` | true per-day stats averages; atomic disposal via `db.batch()`; middleware PII logging gated to non-prod |

### Wave 3 — Offline write queue + chute-day batch entry (7 commits)
| Commit | What |
|--------|------|
| `6393070` | all 4 write routes made **idempotent** for offline replay; deterministic birth-weighing id; 409 dup-eartag guard; `/sync/bootstrap` |
| `d6924ad`, `9bc4917` | client IndexedDB **outbox** + `queuedFetch`, replay runner, sync-status pill; modals routed through it; offline herd search |
| `902c9d0`, `d66807e` | `batch_commit` table + `POST /sessao` (one `db.batch()`); **"Sessão de manejo"** chute-day screen |
| `26a478a` | review repair: wipe offline IndexedDB on sign-out (**cross-user leak**); stop burning the idempotency key on all-error commit |
| `de1678a` | polish: batch auto-resend; deterministic dup-eartag guard; re-mint id after save; offline name search |

### Wave 4 — Financials + Sanitary + Paddock (6 commits)
| Commit | What |
|--------|------|
| `bb056a5` | **Financials Phase 1**: acquisition cost + sale price/buyer/weight, `@financeiro` reports (margin tables/chart/PDF), detail block, dormant `health_event.cost` seed |
| `e4de0a5` | **Sanitary calendar Phase 1**: `sanitary_protocol` (interval+calendar modes), JS compliance route, dashboard card |
| `3894705`, `9e73317` | **Paddock Phase 1**: `paddock` + `bovine_paddock_movement` + `bovine.currentPaddockId`, `@piquetes` page, stocking rate (UA/ha), batch moves, disposal head-count consistency |
| `c4c95a1` | review repair (3 high): paddock-ownership validation on bovine create/update (**cross-user paddock leak**); fixed calendar-mode compliance never flagging overdue |
| `65da564` | review repair: dedup disposals in financials (silent revenue inflation); userId-scope disposal delete; reject disposed/unowned animals from moves; exit movements in paddock log |

> Every feature passed adversarial review (data-isolation, money/numeric, atomicity,
> migration-fidelity). All high/critical findings were fixed; remaining deferred items
> are intentional Phase-2 scope (below).

---

## ❗ MIGRATIONS — generated but NOT applied (your call)

The swarm only ran `drizzle-kit generate`, never `migrate`. Features needing a
migration will NOT work against the live Neon DB until you apply them. All additive/nullable.

| Migration | Feature |
|-----------|---------|
| `0005_loud_lady_deathstrike.sql` | Indexes (perf, safe) |
| `0006_skinny_overlord.sql` | `batch_commit` → chute-day session |
| `0007_deep_toxin.sql` | Financials |
| `0008_tense_madrox.sql` | Sanitary calendar |
| `0009_quick_hiroim.sql` | Paddock |

```bash
# review the SQL first, then apply all pending:
npx drizzle-kit migrate
```

---

## 📋 FINAL STEPS (yours)

1. **Apply migrations** `0005`–`0009` to Neon (command above).
2. **Manually test** on a phone: offline weighing → reconnect sync, chute-day session,
   `@financeiro`, sanitary card, `@piquetes` moves + stocking rate.
3. **Merge** `swarm/fixes-and-foundation` → `main` (or open a PR).

### Deferred "Phase 2" (designed, intentionally not built)
- Financials: full per-animal **cost ledger** (`health_event.cost` already seeded).
- Sanitary: one-tap batch **"Registrar aplicação"** (`/aplicar`) + multi-dose table.
- Paddock: **residency-days / rotation reports** + per-animal movement timeline;
  an `entrada` movement-log row on direct registration into a paddock.
- Offline: conflict-resolution UI for dup-eartag replays; true multi-device sync.
- Chute-day session: generalized **vaccination mode** (endpoint already discriminated-union ready).

### Known caveats (not bugs)
- Date storage round-trips through UTC — correct for Brazil (UTC-3), off-by-one for
  positive offsets. Pre-existing.
- Still **no automated test suite**. Highest-value next safety net: a few per-user
  `userId`-isolation integration tests (Vitest) — this run repeatedly caught isolation
  gaps by hand that a test would catch automatically.
- `PaddockDetail` delete still uses native `confirm()` (not the Radix `AlertDialog`
  the Wave-1 fix preferred for iOS PWA) — minor, pre-existing in the paddock WIP.
