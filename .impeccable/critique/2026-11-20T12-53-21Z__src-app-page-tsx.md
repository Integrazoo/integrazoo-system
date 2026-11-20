---
target: landing
total_score: 21
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Users\\pedro\\Desktop\\WebDev\\integrazoo\\INTEGRAZOO\\src\\app\\page.tsx"
target_fingerprint: "sha256:d6e99227ad0f336706dd816e9b0ca2192def06ef345510184ef4d42272dbb201"
target_path: "C:\\Users\\pedro\\Desktop\\WebDev\\integrazoo\\INTEGRAZOO\\src\\app\\page.tsx"
timestamp: 2026-11-20T12-53-21Z
slug: src-app-page-tsx
---
# Critique: landing (/) — 21/32 Acceptable (n/a: 7, 10)

## Heuristics
1 Visibility 3 · 2 Real world 2 (non-Brazilian imagery, sample-data errors) · 3 Control 3 · 4 Consistency 2 (header labels/font/wordmark) · 5 Error prevention 3 · 6 Recognition 3 · 7 n/a · 8 Aesthetic 3 · 9 Recovery/doubt 2 (no objection handling) · 10 n/a

## Specificity
Vocabulary and product details are specific (brinco chips, real screenshot, save toast); layout skeleton and stock imagery are generic. Proof band photo is a snowy volcanic peak + conifers (proof-band.tsx:3-4), alt text mismatched. Detector: CLI 0; browser TPs: contrast 4.3:1 capabilities.tsx:129, 3.8:1 closing.tsx:65, stragglers capabilities.tsx:87, built-for.tsx:63, built-for.tsx:88 (mobile). FPs: proof-band contrast (measured on placeholder gradient), overused-font Inter (intentional).

## Priority issues
- [P1] Stock imagery not Brazilian (proof-band.tsx:3-11, built-for.tsx:5-6). Fix: Brazilian pasture/Nelore or brinco-in-ear product image; fix alt. ($impeccable bolder)
- [P1] Sample-data errors and overclaims: 227-day gestation (capabilities.tsx:56-58), FMD vaccination 2025 (capabilities.tsx:72), "+38 kg em 90 dias", "lote inteiro", "fiscalização" (built-for.tsx:90) vs DOMAIN-GAPS. ($impeccable clarify)
- [P2] Header: "Fazer login"/"Registrar" vs "Entrar"/"Criar conta grátis"; globals.css:9 --font-sans -> undefined --font-geist-sans so body/header render system-ui (verified); three wordmark treatments. ($impeccable typeset, polish)
- [P2] A11y contradicts the "botões grandes, contraste alto" promise: 36px mobile header buttons, 20px footer links, faint focus rings, 4.3/3.8:1 small text. ($impeccable audit, harden)
- [P2] No reassurance at signup (closing.tsx:24-26): surface CSV import, CSV/PDF export, mobile/weak signal. ($impeccable onboard)

## Persona red flags
Jordan: Registrar vs Criar conta; jargon eyebrow; unreadable screenshot. Riley: gestation, FMD, alt mismatch, "grátis" terms. Casey: undersized header/footer targets, priority-loaded unreadable hero image. Nelore rancher: "não é pra mim", "posso trazer minha planilha?".

## Minor
Scroll-reveal ghosted H2 at fold, proof-band reveal never fires; Saídas dead band (capabilities.tsx:86); hero crop hides "Cadastrar Animal"; brinco notation #1004 vs chip; 3 taglines, no og:image; hardcoded #f6c455 closing.tsx:31; unused .lp-* CSS.

## Questions
Why is the biggest image a mountain? Lead with "traga sua planilha"? "Grátis para começar" — to what?
