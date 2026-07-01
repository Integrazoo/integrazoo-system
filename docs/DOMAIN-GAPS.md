# INTEGRAZOO — Domain Gap Backlog

A planning document mapping what the herd-management domain needs for a real Brazilian beef/dairy operation against what the app actually models today. Grounded in `src/db/schema.ts` (the single source of truth) plus the `src/app/api/` and `src/lib/models/` surfaces.

> Status legend used throughout:
> - **not in schema** — no column/table exists; net-new work.
> - **partial** — some support exists but the domain concept is incomplete or faked.
> - **dormant column** — the column exists in schema but is never written/read by any feature.

---

## 1. Current domain coverage

INTEGRAZOO today is a single-user-scoped cattle ledger with a composite `(earTag, userId)` ownership model. Every animal and its event history belong to one rancher.

**Core entities (schema-confirmed):**

| Entity | Table | Notable today |
|--------|-------|---------------|
| Animal | `bovine` | sex, breed, status, `mark` (free-text), birth weight/date, **acquisition cost + date**, full parent fields (ear tag/name/breed for sire & dam), current paddock pointer |
| Weighings | `weighing` | timestamped weight series per animal |
| Disposals | `disposal` | reason (`venda`/`finalizado`/`morte`), **sale price, buyer, sale weight** |
| Reproduction | `reproductive_event` | inseminação / monta / diagnóstico / parto, result, bull ear tag |
| Health | `health_event` | type, product, dose, batch number, **withdrawal days (carência)**, next-due date, dormant `cost` |
| Sanitary protocols | `sanitary_protocol` | herd-wide vaccination/sanitary rules; interval **and** calendar schedules; audience + age windows; grace days |
| Paddocks | `paddock` | area (ha), forage type, active flag, unique name per user |
| Movements | `bovine_paddock_movement` | full move log (from/to paddock, reason, date) |
| Batch sessions | `batch_commit` | idempotency ledger for chute-day batch submissions |

**Already-built features (do NOT list these as gaps):**

- **Paddock rotation** — `paddock` + `bovine_paddock_movement` with `currentPaddockId` on the animal; full move log is read-side ready for residency-day reports.
- **Genealogy resolution** — `/api/bovinos/[earTag]/offspring` resolves dam/sire links and offspring within the herd, flagging which recorded parent tags exist as real animals.
- **Withdrawal-period (carência) recording** — `health_event.withdrawalDays` and `sanitary_protocol.withdrawalDays` are captured.
- **Vaccination-compliance engine** — `sanitary_protocol` + `compliance` / `aplicar` / `reminders` routes compute per-animal protocol compliance on read against health history.
- **Phase-1 financial margins** — `bovine.acquisitionCost` + `disposal.salePrice` → margin report (`/api/bovinos/relatorios/financeiro`) with overview, per-animal, per-lote (by `mark`), per-period rollups.
- **Batch chute-day sessions** — `batch_commit` idempotency keying for safe batch POSTs.

---

## 2. Gaps by area

### Identity & Traceability

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| SISBOV / electronic-tag identifier | not in schema | High | Buyers, exporters, and certified programs require the official SISBOV number; the visual `earTag` is not the traceability ID. | Add `bovine.sisbovId text` (nullable, unique per user); keep `earTag` as the management tag. |
| GTA (Guia de Trânsito Animal) records | not in schema | High | GTA is legally mandatory for any animal movement off-property in Brazil; there is no place to record one. | New `gta` table: number, issue/validity dates, origin/destination, vet, linked animals (or batch); link to `disposal` for sales. |
| `Lote` / batch as a first-class entity | partial (faked via `mark`) | High | Operations manage animals in lots (purchase lot, weaning lot, sale lot); today `bovine.mark` is free text and the financial report groups by it as a stand-in. | New `lot` table (id, name, type, userId); `bovine.lotId` FK; migrate `mark`-based grouping to it. |
| Structured mortality cause | partial | Medium | `disposal.reason = morte` records *that* an animal died but not *why*; mortality analysis (disease vs. predation vs. accident) is impossible. | Add `mortalityCauseEnum` + `disposal.mortalityCause` (only meaningful when reason=morte). |
| Animal photo / visual ID | not in schema | Low | Useful for field identification but not domain-critical. | `bovine.imageUrl text`. |

### Reproduction

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| Expected calving date (~283d projection) | not in schema | High | A cow confirmed pregnant has a predictable calving window; without it there is no parto planning or maternity-pen alerting. | Derive on read: `inseminação`/`monta` date + 283d, gated by a positive `diagnóstico de gestação`. Optionally persist `reproductive_event.expectedCalvingDate` for the confirming diagnosis. |
| Calf ↔ dam linkage at parto | partial | High | A `parto` event records the birth but does not create/link the calf to its mother; genealogy must then be back-filled by hand. | On `parto` POST, optionally create the calf `bovine` row with `motherEarTag` pre-filled (and sire from the breeding event), or prompt to link an existing calf. |
| Herd-level reproductive efficiency (taxa de prenhez / desmame) | not in schema (derivable) | High | Pregnancy rate and weaning rate are the headline KPIs of a cow-calf operation; currently no rollup exists. | Read-side report over `reproductive_event`: pregnancies confirmed / females exposed, calves weaned / cows exposed, by season. |
| Breeding season (estação de monta) | not in schema | Medium | Brazilian herds breed in defined seasons; efficiency metrics and open-day counts are meaningless without a season boundary. | New `breeding_season` table (start/end, name) or fields on a herd/farm record; tag events to a season. |
| Body condition score (ECC, 1–5/1–9) | not in schema | Medium | Drives breeding/culling decisions and is recorded at handling alongside weight. | Add `weighing.bodyConditionScore numeric` (captured at the same chute event) or a dedicated `body_condition` log. |
| Open days / calving interval | not in schema (derivable) | Medium | Reproductive performance per cow needs interval between calvings and days-open. | Derive from successive `parto` and breeding events per dam; no new column strictly required. |

### Health

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| Withdrawal-period sale guard (carência block) | partial | High | `withdrawalDays` is recorded but nothing warns/blocks when disposing an animal still inside its carência — a food-safety and legal exposure. | On disposal POST/UI, compute latest `health_event.date + withdrawalDays`; if `> disposal.date`, warn or block. Pure read-side over existing columns. |
| Health-event `cost` surfaced in reports | dormant column | High | `health_event.cost` exists but is "intentionally NOT surfaced in any report yet" — treatments/vaccines never enter any margin. | Sum `health_event.cost` per animal/lot/period into the financial report's reserved Phase-2 cost slot. |
| Disease / diagnosis registry | not in schema | Medium | `tratamento`/`exame` events capture product but not the diagnosed condition; outbreak tracking is impossible. | Add `health_event.diagnosis text` or a controlled disease enum/table. |
| Veterinarian / prescriber on record | not in schema | Low | Audits and prescription products expect a responsible vet. | `health_event.veterinarian text` (or FK to a contacts table). |

### Performance & Nutrition

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| Average daily gain (GMD/ADG) per animal & lot | not in schema (derivable) | High | Core performance metric; the weight series exists but no GMD rollup is computed. | Read-side: consecutive `weighing` rows → kg/day; aggregate by lot/paddock/period. |
| Target/projected slaughter weight & date | not in schema (derivable) | Medium | Finishing operations plan sale dates from current ADG vs. target. | Derive from ADG + a configurable target weight; optionally `bovine.targetWeightKg`. |
| Nutrition / supplementation / feed log | not in schema | Medium | Pasture + supplement is a real cost driver feeding into the cost ledger. | New `feed_event` / `supplementation` table linked to paddock or lot, with quantity & cost. |
| Paddock stocking rate / carrying capacity | partial | Medium | `paddock.areaHectares` exists and animals carry `currentPaddockId`, but no UA/ha stocking-rate report exists. | Read-side: count animals (× weight→UA factor) per paddock ÷ `areaHectares`. |
| Pasture residency-day / rotation cadence report | partial (data ready) | Low | The movement log was built "read-side ready" for this; the report itself is not built. | Read-side over `bovine_paddock_movement` (from/to + dates). |

### Financial

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| @ (arroba) pricing & carcass yield | not in schema | High | Brazilian cattle are sold per arroba (15 kg carcass) at a rendimento (carcass yield) %; sale price is currently a flat number with no @ math. | Add `disposal.pricePerArroba numeric`, `disposal.carcassYieldPct numeric`; derive arrobas = saleWeightKg × yield ÷ 15. |
| Full cost ledger (beyond acquisition) | partial | High | Margin today is only `salePrice − acquisitionCost`; health, feed, and operating costs never reduce margin. The report already reserves a cost slot. | Aggregate `health_event.cost` (+ future feed/operating costs) into `totalCost`; redefine margin = revenue − acquisition − operating. |
| Operating / overhead expense ledger | not in schema | Medium | Labor, fuel, infrastructure are not per-animal; a herd-level expense table is needed for true profitability. | New `expense` table (date, category, amount, optional lot/paddock allocation). |
| Inventory valuation (herd worth) | not in schema (derivable) | Low | Banks/owners want current herd value at market @. | Derive from live animals × current @ price; no schema change required beyond an @-price input. |

### Reporting & Compliance

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| GTA-driven movement/sale compliance trail | not in schema | High | Pairs with the GTA entity above — official movement reporting and audit export. | Depends on `gta` table; add a compliance/export view. |
| Reproductive-efficiency dashboard | not in schema (derivable) | Medium | Surfacing taxa de prenhez/desmame as a report (see Reproduction). | Read-side rollup; new report route. |
| Vaccination/sanitary campaign certificate export | partial | Medium | Compliance engine computes status; a printable per-campaign certificate (PDF, jsPDF already in stack) is not built. | Read-side over `sanitary_protocol` + `health_event`; render via existing jsPDF. |
| Government/herd-declaration export (e.g., annual rebanho declaration) | not in schema | Low | Some states require periodic herd-count declarations. | Read-side count export by category/age. |

### Multi-farm

| Gap | Status | Priority | Rationale | Implementation hint |
|-----|--------|----------|-----------|---------------------|
| Multiple fazendas / properties per user | not in schema | High | A rancher commonly runs several properties; today everything collapses under one `userId` with no property dimension, so paddocks, animals, and GTAs can't be scoped to a farm. | New `farm` table (name, IE/registration, location, userId); add `farmId` to `bovine`, `paddock`, `gta`. Large migration — plan early. |
| Per-farm reporting & inter-farm transfers | not in schema | Medium | Once farms exist, reports must scope by farm and movements between farms (which require a GTA) must be modeled. | Extend movement model to allow cross-farm transfers; scope all reports by `farmId`. |
| Property registration data (IE, INCRA/CAR) | not in schema | Low | Official identifiers appear on GTAs and declarations. | Fields on the `farm` table. |

---

## 3. Top features to build next (ranked)

| # | Feature | Why now | Builds on |
|---|---------|---------|-----------|
| 1 | **Withdrawal-period sale guard + health `cost` in margins** | Two High gaps that are pure read-side over columns that already exist (`health_event.withdrawalDays`, `health_event.cost`); food-safety + truthful profitability with near-zero migration cost. The financial report already reserves a `totalCost`/cost slot. | `disposal`, `health_event`, `/relatorios/financeiro` |
| 2 | **Expected calving date + calf↔dam linkage at parto** | The single biggest reproductive-management win for a cow-calf operation; closes the loop between breeding events and genealogy, which `/offspring` already resolves but never auto-populates. Mostly derivation (283d) + a write on `parto`. | `reproductive_event`, `bovine` genealogy fields, `/offspring` |
| 3 | **`Lote` / batch as a first-class entity** | Removes the `mark` free-text hack that the financial per-lote report is currently built on; unlocks reliable lot-level GMD, cost, and margin grouping. Touches many features, so doing it early avoids rework. | `bovine.mark`, `batch_commit`, financial per-lote rollup |
| 4 | **@ (arroba) pricing + carcass yield + full cost ledger** | Makes the financial module actually match how Brazilian cattle are priced and sold; combined with feature #1 it turns the margin report from "price diff" into real profitability per arroba. | `disposal` (salePrice/saleWeightKg), `acquisitionCost`, health `cost` |
| 5 | **Multiple fazendas/properties + GTA records** | The two structural gaps with the largest blast radius. A `farm` dimension and a `gta` table are foundational for legal compliance and for any multi-property rancher; best introduced before the data set grows and the migration gets painful. | `userId` ownership model, `disposal`, `bovine_paddock_movement` |

---

*Scope note: this is a backlog/planning document. No source files were modified in producing it.*
