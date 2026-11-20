# Product

<!-- impeccable:product-schema 1 -->

## Register

product

## Platform

web

## Users

Cattle ranchers and farm owners managing their own herd. They work across two
contexts: at a desk (office/home, desktop) for review, registration, and
reporting; and on-site (barn, pasture, chute) on a phone, often with one hand
free and sometimes poor connectivity. Many are not highly technical and are
non-native to software-heavy tools. Portuguese-speaking (Brazil).

Their job: keep an accurate, trustworthy record of every animal — registration,
weighings, reproductive events, health events, and exits (sale/death/cull) —
and pull reports from it when they need to make or justify a decision.

A second confirmed audience: **consultants and veterinarians** (zootechnicians,
vets) who manage herds on behalf of their client ranchers. Today the data model
is one account = one herd, so a consultant serving several farms has no
multi-herd view; how they should be served is an open product decision (see
Capabilities and Constraints).

## Product Purpose

INTEGRAZOO is a livestock management system that replaces paper notebooks and
spreadsheets for tracking bovines through their lifecycle. It exists so a
rancher can record what happened to an animal the moment it happens, and later
trust that record completely — for herd decisions, sales, and compliance.

Success on a typical screen is **fast, confident data entry**: logging a
weighing, a health event, or a new animal in seconds, with zero ambiguity about
what was saved and to which animal. The data model is per-user and per-ear-tag,
so the interface must always make it obvious *which* animal and *which* user's
herd is in view.

## Positioning

**Simplicity, filed by ear tag.** INTEGRAZOO is a plain, free-to-start herd
ledger where everything — weighings, breeding, health, exits — hangs off the
animal's ear tag (brinco). It is for ranchers who find the large livestock
platforms too heavy. Chute-day batch entry and offline capture are supporting
proof of that simplicity, not the headline.

## Operating Context

- **Desk:** review, registration, imports/exports, reports and PDF output,
  financial margins. Desktop browser.
- **Chute / pasture:** phone, one hand, bright sun, weak or no signal. Chute-day
  batch sessions (`Sessão`) record many animals in one run; batch submissions
  are idempotent (`batch_commit`) so retries never duplicate records.
- **Offline:** a service worker keeps loaded herd data viewable offline
  (reads only); writes made offline go to an IndexedDB outbox and sync when the
  connection returns, with a local herd mirror for ear-tag search. An offline
  indicator shows the state.
- Records feed real decisions: sales, culling, vaccination compliance, and
  withdrawal periods (carência) before slaughter/sale.

## Capabilities and Constraints

- **Built:** herd registry with per-animal detail and lifecycle timeline;
  weighings with charts; reproduction (inseminação, monta, diagnóstico, parto)
  and dams/offspring genealogy; health events, sanitary protocols, compliance
  and reminders; paddocks and movements; exits (venda, finalizado, morte) with
  sale value; financial margin report; PDF reports; bulk import/export;
  dashboard stats; role-gated admin.
- **Identity:** ear tags are unique per user, not globally (composite key
  `earTag + userId`). Every record is scoped to the signed-in user's herd.
- **Terminology (pt-BR, use as-is):** brinco, rebanho, pesagem, matriz, parto,
  carência, piquete, saída, lote (today faked via the free-text `mark` field).
- **Known domain gaps** are tracked in `docs/DOMAIN-GAPS.md` (SISBOV, GTA,
  first-class lots, expected calving date, etc.). Do not present them as
  existing features.
- **Open decisions:**
  - Pricing and plans. Use is free during the current phase of the
    university extension project (stated once on the landing, never as a
    button label or a forever promise);
    `LIMITES_E_CUSTOS.md` sketches infrastructure limits and possible paid
    tiers, but no pricing is committed.
  - Multi-herd / team access for consultants and vets (and farm hands).

## Brand Commitments

Name: **INTEGRAZOO**. UI language: Brazilian Portuguese.

**Grounded · dependable · clear.** INTEGRAZOO should feel like reliable farm
equipment, not a flashy app — sturdy, legible, unfussy, the same every time.
Voice is plain and direct (Portuguese), never jargon-heavy or cute. It earns
trust through consistency and clarity, not decoration. Calm under daily use:
the tool a rancher reaches for a dozen times a day without thinking about it.

**Present the tool, don't sell it** (user, 2026-11-20). INTEGRAZOO is a
university extension project, free in its current phase. Public pages and
microcopy explain what the system does and how to use it, like an extension
guide (cartilha): no slogans, no urgency, no "grátis" in buttons, no "sem
cartão de crédito", no SaaS hero/feature-grid/CTA-band layouts.

## Anti-references

- **Generic AI/SaaS template** — no gradient hero-metric cards, no identical
  card grids, no purple gradients, no tiny tracked-uppercase eyebrows above
  every section. If it could be any SaaS dashboard, it's wrong.
- **Cluttered enterprise / legacy admin** — no dense gray spreadsheet panels,
  cramped toolbars, or old-government-software heaviness.
- **Cute / toy-like** — no childish mascots, playful illustrations, or anything
  that undercuts a working tool people rely on for money decisions.
- **Flashy / over-animated** — no bounce, no decorative motion, nothing that
  slows down data entry.

## Evidence on Hand

- Real product screenshots from the demo herd (`npm run seed:demo`):
  `public/dashboard-rebanho.png`, `public/dashboard-relatorios.png`,
  `public/dashboard-print.png`.
- Landing photography is Unsplash stock (herd/pasture), not the user's farms.
- **Absent — do not fabricate:** customers or farm names, user counts, herd
  sizes under management, testimonials or quotes, ratings, press, partner
  logos, benchmarks, and pricing.

## Product Principles

1. **Entry speed is the feature.** Optimize every primary screen for getting an
   accurate record in fast and confirming it landed. Fewer fields, smart
   defaults, clear save feedback. Latency and friction are bugs.
2. **Never lose track of the animal.** The ear tag and herd context must be
   unambiguous on every screen — selection, save, and report. Identity clarity
   beats visual flourish.
3. **Built for the chute, readable at the desk.** Works one-handed on a phone in
   bright light *and* dense enough to scan on a monitor. Touch targets, contrast,
   and type sizes serve both without two separate designs.
4. **Trust through consistency.** Same patterns, same labels, same feedback
   everywhere. Predictability is the personality — surprise is a defect.
5. **Earn every pixel.** No decoration that doesn't help the user record or
   read data. When in doubt, remove it.

## Accessibility & Inclusion

Target **WCAG 2.1 AA**: body text ≥4.5:1 contrast (large text ≥3:1), full
keyboard navigation, visible focus states, and a `prefers-reduced-motion`
alternative for every animation. Given outdoor and less-technical users, lean
toward the high-contrast, larger-target end of AA rather than the minimum, and
keep language plain.
