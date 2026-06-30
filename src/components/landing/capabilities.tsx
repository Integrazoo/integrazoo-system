import { Scale, Syringe, Baby, ArrowRightLeft, TrendingUp } from "lucide-react";
import { BrincoChip } from "./marks";

export function Capabilities() {
  return (
    <section className="bg-white">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="lp-reveal max-w-2xl">
          <h2 className="lp-display text-3xl text-[var(--lp-ink)] sm:text-[2.6rem]">
            Tudo que acontece com o rebanho fica registrado.
          </h2>
          <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-[var(--lp-ink)]/75">
            Um histórico por animal, organizado pelo brinco. O que você anota no
            curral vira relatório na hora de decidir ou justificar uma venda.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Pesagens — wide cell with a real weight-gain curve */}
          <article className="lp-reveal lp-cell sm:col-span-2 lg:row-span-2">
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="lp-icon"><Scale aria-hidden /></span>
                <h3 className="font-semibold text-[var(--lp-ink)]">Pesagens</h3>
              </div>
              <BrincoChip number="85215" tone="mint" />
            </header>
            <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-1">
              <p className="lp-tnum lp-display text-5xl leading-none text-[var(--lp-ink)]">
                412<span className="ml-1 text-2xl text-[var(--lp-ink)]/65">kg</span>
              </p>
              <p className="lp-tnum inline-flex items-center gap-1.5 pb-1 text-sm font-semibold text-[var(--lp-green-700)]">
                <TrendingUp className="size-4" aria-hidden /> +38 kg em 90 dias
              </p>
            </div>
            <WeightCurve />
            <p className="mt-4 text-sm leading-relaxed text-[var(--lp-ink)]/65">
              Cada pesagem entra com data e vira curva de ganho. Veja o
              desempenho de um animal ou compare o lote inteiro.
            </p>
          </article>

          {/* Reprodução — event timeline */}
          <article className="lp-reveal lp-cell">
            <header className="flex items-center gap-2.5">
              <span className="lp-icon"><Baby aria-hidden /></span>
              <h3 className="font-semibold text-[var(--lp-ink)]">Reprodução</h3>
            </header>
            <ol className="mt-5 space-y-0">
              <TimelineRow label="Inseminação" date="18/01/2025" />
              <TimelineRow label="Diagnóstico: prenhe" date="18/02/2025" accent />
              <TimelineRow label="Parto — bezerro 88311" date="02/09/2025" last />
            </ol>
            <p className="mt-5 text-sm leading-relaxed text-[var(--lp-ink)]/65">
              Inseminação, monta, diagnóstico e parto — ligados à mãe e à cria,
              sem confundir os animais.
            </p>
          </article>

          {/* Saúde — recent events */}
          <article className="lp-reveal lp-cell">
            <header className="flex items-center gap-2.5">
              <span className="lp-icon"><Syringe aria-hidden /></span>
              <h3 className="font-semibold text-[var(--lp-ink)]">Saúde</h3>
            </header>
            <ul className="mt-4 space-y-2.5 text-sm">
              <HealthRow name="Febre aftosa" kind="Vacinação" date="03/03/2025" />
              <HealthRow name="Vermífugo" kind="Vermifugação" date="10/02/2025" />
            </ul>
          </article>

          {/* Saídas — a real exit row, full-width closer */}
          <article className="lp-reveal lp-cell sm:col-span-2 lg:col-span-3">
            <header className="flex items-center gap-2.5">
              <span className="lp-icon"><ArrowRightLeft aria-hidden /></span>
              <h3 className="font-semibold text-[var(--lp-ink)]">Saídas</h3>
            </header>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <p className="order-2 max-w-[52ch] text-sm leading-relaxed text-[var(--lp-ink)]/70 sm:order-1">
                Venda, descarte ou morte: a saída fecha o histórico e some das
                listas ativas — sem apagar o registro.
              </p>
              <div className="order-1 flex shrink-0 items-center justify-between gap-4 rounded-lg border border-[var(--lp-ink)]/10 bg-[var(--lp-paper)] px-3.5 py-2.5 sm:order-2 sm:min-w-[260px]">
                <div className="flex items-center gap-2.5">
                  <BrincoChip number="123555" tone="amber" />
                  <span className="lp-pill lp-pill-vendido">Vendido</span>
                </div>
                <span className="lp-tnum text-sm font-semibold text-[var(--lp-ink)]">R$ 4.250</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function TimelineRow({
  label,
  date,
  accent,
  last,
}: {
  label: string;
  date: string;
  accent?: boolean;
  last?: boolean;
}) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && (
        <span className="absolute left-[5px] top-3 h-full w-px bg-[var(--lp-ink)]/12" aria-hidden />
      )}
      <span
        className="relative mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-white"
        style={{ background: accent ? "var(--lp-green)" : "color-mix(in oklch, var(--lp-ink) 28%, transparent)" }}
        aria-hidden
      />
      <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-[var(--lp-ink)]">{label}</span>
        <span className="lp-tnum shrink-0 text-xs text-[var(--lp-ink)]/65">{date}</span>
      </div>
    </li>
  );
}

function HealthRow({ name, kind, date }: { name: string; kind: string; date: string }) {
  return (
    <li className="flex items-center justify-between gap-2 border-b border-[var(--lp-ink)]/8 pb-2.5 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="truncate font-medium text-[var(--lp-ink)]">{name}</p>
        <p className="text-xs text-[var(--lp-ink)]/65">{kind}</p>
      </div>
      <span className="lp-tnum shrink-0 text-xs text-[var(--lp-ink)]/65">{date}</span>
    </li>
  );
}

/** A real-shaped weight-gain curve (area + line). Plausible product data,
 *  not a decorative flourish. */
function WeightCurve() {
  const pts = [12, 28, 24, 40, 52, 48, 66, 78, 92];
  const w = 480;
  const h = 96;
  const max = 100;
  const step = w / (pts.length - 1);
  const coords = pts.map((p, i) => [i * step, h - (p / max) * h]);
  const line = coords.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="mt-6 h-24 w-full"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="lp-wc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#008754" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#008754" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#lp-wc)" />
      <path d={line} fill="none" stroke="#008754" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {coords.slice(-1).map(([x, y]) => (
        <circle key="last" cx={x} cy={y} r="4" fill="#008754" stroke="#fff" strokeWidth="2" />
      ))}
    </svg>
  );
}
