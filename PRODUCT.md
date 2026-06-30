# Product

## Register

product

## Users

Cattle ranchers and farm owners managing their own herd. They work across two
contexts: at a desk (office/home, desktop) for review, registration, and
reporting; and on-site (barn, pasture, chute) on a phone, often with one hand
free and sometimes poor connectivity. Many are not highly technical and are
non-native to software-heavy tools. Portuguese-speaking (Brazil).

Their job: keep an accurate, trustworthy record of every animal — registration,
weighings, reproductive events, health events, and exits (sale/death/cull) —
and pull reports from it when they need to make or justify a decision.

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

## Brand Personality

**Grounded · dependable · clear.** INTEGRAZOO should feel like reliable farm
equipment, not a flashy app — sturdy, legible, unfussy, the same every time.
Voice is plain and direct (Portuguese), never jargon-heavy or cute. It earns
trust through consistency and clarity, not decoration. Calm under daily use:
the tool a rancher reaches for a dozen times a day without thinking about it.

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

## Design Principles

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
