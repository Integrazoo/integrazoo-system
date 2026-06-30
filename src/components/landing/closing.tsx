import Link from "next/link";
import { EarTag } from "./marks";

export function Closing() {
  return (
    <>
      <section
        className="relative isolate overflow-hidden"
        style={{
          background:
            "radial-gradient(120% 130% at 85% 0%, var(--lp-green-700) 0%, var(--lp-green-deep) 60%)",
        }}
      >
        {/* oversized ear-tag watermark — the motif at full volume */}
        <EarTag
          className="pointer-events-none absolute -right-10 -top-16 h-80 w-80 text-white/[0.06] sm:-right-4"
          style={{ ["--lp-hole" as string]: "transparent" }}
        />
        <div className="relative mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="max-w-2xl">
            <h2 className="lp-display text-balance text-[2.2rem] leading-[1.06] text-white sm:text-[3.2rem]">
              Comece a registrar o seu rebanho hoje.
            </h2>
            <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-[var(--lp-mint)]">
              Grátis para começar. Sem cartão, sem planilha. Só o histórico de
              cada animal, no lugar certo.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--lp-amber)] px-8 text-base font-semibold text-[var(--lp-green-deep)] transition-colors hover:bg-[#f6c455] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--lp-amber)]/50"
              >
                Criar conta grátis
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-md border border-white/30 px-8 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/40"
              >
                Já tenho conta
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--lp-ink)]/10 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <span className="flex items-center gap-2">
              <EarTag className="h-6 w-6 text-[var(--lp-green)]" style={{ ["--lp-hole" as string]: "#fff" }} />
              <span className="lp-display text-lg font-bold tracking-tight text-[var(--lp-green)]">
                INTEGRAZOO
              </span>
            </span>
            <p className="mt-2 max-w-[40ch] text-sm text-[var(--lp-ink)]/70">
              Escrituração zootécnica, do jeito do produtor.
            </p>
          </div>
          <nav className="flex items-center gap-6 text-sm font-medium text-[var(--lp-ink)]/70">
            <Link href="/login" className="hover:text-[var(--lp-green)]">Entrar</Link>
            <Link href="/signup" className="hover:text-[var(--lp-green)]">Criar conta</Link>
          </nav>
        </div>
        <div className="border-t border-[var(--lp-ink)]/8">
          <p className="mx-auto w-full max-w-6xl px-5 py-5 text-xs text-[var(--lp-ink)]/60 sm:px-8">
            © {new Date().getFullYear()} INTEGRAZOO · Gestão zootécnica
          </p>
        </div>
      </footer>
    </>
  );
}
