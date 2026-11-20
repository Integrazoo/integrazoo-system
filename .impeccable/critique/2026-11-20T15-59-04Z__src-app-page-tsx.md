---
target: landing
total_score: 26
max_score: 36
na_heuristics: 9
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Users\\pedro\\Desktop\\WebDev\\integrazoo\\INTEGRAZOO\\src\\app\\page.tsx"
target_fingerprint: "sha256:6f2651a36595dcc6a57754f55cc21b74f33693ca95c1fecda0cd1a0d59888713"
target_path: "C:\\Users\\pedro\\Desktop\\WebDev\\integrazoo\\INTEGRAZOO\\src\\app\\page.tsx"
timestamp: 2026-11-20T15-59-04Z
slug: src-app-page-tsx
---
# Critique: landing (/) — 26/36 Good (n/a: 9)

Method: dual-agent (design review + detector/browser), isolated.

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | TOC good; no current-section indicator or back-to-contents on ~9-screen mobile page |
| 2 | Match System / Real World | 3 | Plain pt-BR; "CSV", "fila", "Sessão de manejo" unexplained (guide.tsx:186–190, 224, 248) |
| 3 | User Control and Freedom | 3 | Anchors land below header; no back-to-top/contents |
| 4 | Consistency and Standards | 3 | h2 titles 14px off body column; Figura 4 framed differently; "Já tenho conta: entrar" vs "Entrar" |
| 5 | Error Prevention | 3 | Honest offline/one-herd limits; silent on data visibility and after-phase |
| 6 | Recognition Rather Than Recall | 3 | TOC on cover; desktop screenshots unrecognizable on phone |
| 7 | Flexibility and Efficiency | 3 | Header Entrar + logged-in redirect sufficient |
| 8 | Aesthetic and Minimalist Design | 3 | Restrained; Criar conta/Entrar ×4, "gratuito" ×2 |
| 9 | Error Recovery | n/a | No error states on page |
| 10 | Help and Documentation | 2 | No contact/support, no CSV format guidance |
| **Total** | | **26/36** | **Good (72%)** |

## Design Specificity Verdict
Grounded: section rail, "Figura N." captions labelled "Dados de exemplo", definition lists, honest FAQ — the cartilha brief executed. All feature claims verified against code. One borrowed SaaS move: full-bleed green band with screenshot overlapping its edge.
Static detect: exit 0, no findings. Overlay: 5 (1920px) / 7 (390px): low-contrast ×1 real (.lp-toc-n 4.29:1, landing.css:151); straggler ×3/×5 real-cosmetic (text-wrap: pretty only on p, landing.css:20; figcaption/dd miss it); overused-font = false positive (Inter is system font per DESIGN.md).

## Overall Impression
Desktop is near-finished and the voice is disciplined. It falls short for the main reader — a producer on a phone: cover taller than the screen, unreadable figures, no answer to who's behind it / who sees the herd.

## What's Working
1. Honest copy; nothing fabricated.
2. Accessibility fundamentals: #006e43 band = 6.34:1, visible focus, lang pt-BR, clean h1→h2, alt text, no overflow at 320px.
3. Reading typography: 17px/1.7 body, ~66ch, Bitter headings.

## Priority Issues
- [P1] Mobile: first screen shows no tool (cover 936–1022px; Figura 1 below 844px fold) and Figuras 1/2/4 are desktop captures at ~350px (UI text ~3–5px). Fix: <picture> mobile captures/crops below 40rem; collapse "Nesta página" into <details> or move below Figura 1. Command: adapt.
- [P1] No contact/support path; no "who sees my data" / "what if the project ends". Fix: two FAQ entries (point to CSV/PDF export) + contact line in Como começar and footer. Command: clarify.
- [P2] Figura 3 (guia-sessao.png) shows empty queue, disabled save, scrollbar, logged-in button; Figura 4 (dashboard-relatorios.png) clips charts, off-palette purple, "444.3 kg" (app locale bug); both <2x density. Fix: reshoot at 2x with data, hidden scrollbars; fix app decimal separator. Command: polish.
- [P2] Accessibility floor: .lp-toc-n 4.29:1; TOC links 38px and logo 32px (<44px); headings read "1O que é" (guide.tsx:25–26, hero.tsx:46–47); stragglers. Fix: ≥82% white, min-height 44px, aria-hidden number span, text-wrap pretty on figcaption/dd. Command: audit.
- [P3] .lp-h2 gap 0.75rem (landing.css:201) overrides subgrid column gap (:193) → titles at x=362 vs body x=376, number 186px from title; "gratuito" stated twice (guide.tsx:99, 132–133) vs PRODUCT.md "once"; Criar conta/Entrar ×4. Fix: column-gap 2.5rem, right-align rail number, keep free statement in FAQ only, replace footer pair with contact line. Command: layout.

## Persona Red Flags
- Rancher from technician's WhatsApp link: all-green first screen, Figura 1 unreadable, technician absent, OG image unreadable as thumbnail.
- Jordan: CSV/fila/Sessão de manejo unexplained; no one to ask.
- Riley: Figura 3 contradicts caption; "444.3"; no import format/LGPD/deletion/farm-hand info; lazy figures blank until load.
- Casey: header CTA out of thumb reach; TOC links 38px; ~1.0 MB at 400kbps (dev build).

## Minor Observations
- DESIGN.md: document landing exceptions (Bitter h2s; #006e43 band).
- 13px footer copyright; no skip link; sizes 54rem vs 888px render (~3%); no print stylesheet.

## Questions to Consider
1. Does it work forwarded on WhatsApp or printed?
2. Shorter band, Figura 1 below like other figures?
3. Does omitting all contact cost more trust than it saves?
