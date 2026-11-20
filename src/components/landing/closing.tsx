import { EarTag } from "./marks";

export function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap lp-footer-grid">
        <div>
          <span className="flex items-center gap-2">
            <span
              className="grid size-8 place-items-center rounded-lg bg-[var(--lp-green)] text-white"
              style={{ ["--lp-hole" as string]: "var(--lp-green)" }}
            >
              <EarTag className="size-5" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[var(--lp-ink)]">
              INTEGRAZOO
            </span>
          </span>
          <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-[var(--lp-ink)]/80">
            Sistema de registro do rebanho bovino, desenvolvido em um projeto
            de extensão universitária.
          </p>
        </div>
        <a href="#inicio" className="lp-footer-link -mx-3 self-start text-[15px] font-medium text-[var(--lp-ink)]/85 sm:self-auto">
          Voltar ao início da página
        </a>
      </div>
      <div className="lp-wrap">
        <p className="lp-footer-copy">© {new Date().getFullYear()} INTEGRAZOO</p>
      </div>
    </footer>
  );
}
