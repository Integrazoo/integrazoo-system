import Image from "next/image";
import { Check, Sun, Monitor } from "lucide-react";
import { BrincoChip } from "./marks";

const PASTURE =
  "https://images.unsplash.com/photo-1715798637010-8a4f27a0950f?auto=format&fit=crop&w=1400&q=74";

export function BuiltFor() {
  return (
    <section className="bg-[var(--lp-paper)]">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-16">
        <div className="lp-reveal">
          <h2 className="lp-display text-3xl text-[var(--lp-ink)] sm:text-[2.6rem]">
            Feito para o curral e para a mesa.
          </h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[var(--lp-ink)]/75">
            A mesma ferramenta no celular embaixo do sol e no computador de
            casa. Botões grandes, contraste alto e confirmação na hora — para
            você anotar com uma mão livre e ter certeza de que salvou.
          </p>

          <dl className="mt-8 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-2 font-semibold text-[var(--lp-ink)]">
                <Sun className="size-4 text-[var(--lp-green)]" aria-hidden /> No curral
              </dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-[var(--lp-ink)]/70">
                Registre a pesagem ou a vacina na hora, no celular — mesmo sem
                sinal. Sincroniza sozinho quando a internet volta.
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 font-semibold text-[var(--lp-ink)]">
                <Monitor className="size-4 text-[var(--lp-green)]" aria-hidden /> Na mesa
              </dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-[var(--lp-ink)]/70">
                Revise o rebanho inteiro, filtre por status e gere relatórios em
                PDF para a venda ou a fiscalização.
              </dd>
            </div>
          </dl>
        </div>

        <div className="lp-reveal relative">
          <div className="lp-photo aspect-[3/2] overflow-hidden rounded-2xl border border-[var(--lp-ink)]/10">
            <Image
              src={PASTURE}
              alt="Vacas pastando em campo verde sombreado por árvores"
              width={1400}
              height={933}
              sizes="(max-width: 1024px) 100vw, 560px"
              className="block h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          {/* Save-confirmation moment: proof that the record landed */}
          <div className="lp-pop absolute -bottom-5 left-4 right-4 mx-auto max-w-sm p-3.5 sm:left-auto sm:-right-4 sm:w-[300px]">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--lp-green)] text-white">
                <Check className="size-4" aria-hidden strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-[var(--lp-ink)]">Pesagem salva</p>
                <div className="mt-1.5 flex items-center gap-2 text-sm text-[var(--lp-ink)]/65">
                  <BrincoChip number="85215" tone="mint" />
                  <span className="lp-tnum font-semibold text-[var(--lp-ink)]">412 kg</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
