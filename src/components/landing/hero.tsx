import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { BrincoChip } from "./marks";

export function Hero() {
  return (
    <section className="lp-hero-wash relative overflow-hidden">
      <div className="mx-auto w-full max-w-6xl px-5 pb-4 pt-14 sm:px-8 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="lp-rise text-sm font-semibold text-[var(--lp-green-700)]" style={{ ["--lp-d" as string]: 0 }}>
            Escrituração zootécnica
          </p>
          <h1
            className="lp-display lp-rise mt-3 text-balance text-[var(--lp-ink)]"
            style={{
              fontSize: "clamp(2.4rem, 6vw, 4.25rem)",
              ["--lp-d" as string]: 1,
            }}
          >
            Todo o seu rebanho,{" "}
            <span className="text-[var(--lp-green)]">animal por animal.</span>
          </h1>
          <p
            className="lp-rise mx-auto mt-6 max-w-[52ch] text-lg leading-relaxed text-[var(--lp-ink)]/80 sm:text-xl"
            style={{ ["--lp-d" as string]: 2 }}
          >
            INTEGRAZOO guarda o registro de cada bovino — pesagens, reprodução,
            saúde e saídas — pelo número do brinco. Anote no curral, confira na
            mesa, decida com dados.
          </p>

          <div
            className="lp-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
            style={{ ["--lp-d" as string]: 3 }}
          >
            <Button asChild size="lg" className="h-12 w-full px-7 text-base sm:w-auto">
              <Link href="/signup">Começar grátis</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 w-full px-7 text-base sm:w-auto">
              <Link href="/login">Entrar</Link>
            </Button>
          </div>

          <p
            className="lp-rise mt-5 text-sm text-[var(--lp-ink)]/70"
            style={{ ["--lp-d" as string]: 4 }}
          >
            Grátis para começar · Funciona no celular, mesmo sem sinal
          </p>
        </div>

        {/* Product, shown on real herd data */}
        <div
          className="lp-rise relative mx-auto mt-14 max-w-5xl sm:mt-20"
          style={{ ["--lp-d" as string]: 5 }}
        >
          <div className="lp-frame">
            <div className="lp-frame-bar">
              <span className="lp-frame-dot" style={{ background: "#e6685f" }} />
              <span className="lp-frame-dot" style={{ background: "#f1b42f" }} />
              <span className="lp-frame-dot" style={{ background: "#41b883" }} />
              <span className="lp-tnum ml-3 truncate rounded-md bg-[var(--lp-paper)] px-2.5 py-1 text-xs text-[var(--lp-ink)]/65">
                app.integrazoo.com.br/dashboard
              </span>
            </div>
            <Image
              src="/dashboard-print.png"
              alt="Lista de bovinos do INTEGRAZOO mostrando brinco, status, sexo e nascimento de cada animal"
              width={2432}
              height={1442}
              className="block h-auto w-full"
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
            />
          </div>

          {/* Ear-tag identity motif — a single accent overhanging the bottom-left
              corner, over the screenshot's empty pagination area. */}
          <div className="lp-pop absolute -bottom-5 -left-3 hidden p-3 sm:block">
            <p className="mb-2 text-xs font-medium text-[var(--lp-ink)]/65">Animal em foco</p>
            <BrincoChip number="85215" tone="mint" />
          </div>
        </div>
      </div>
    </section>
  );
}
