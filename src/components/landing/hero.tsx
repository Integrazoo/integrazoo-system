import Link from "next/link";
import { SECTIONS, Shot } from "./guide";

/** The page's contents. Desktop shows it in the cover's right column; phones
 *  show it on white below Figure 1, so the first screen reaches the tool. */
function Contents({ placement }: { placement: "band" | "page" }) {
  const titleId = `lp-toc-title-${placement}`;
  return (
    <nav aria-labelledby={titleId} className={`lp-toc lp-toc-${placement}`}>
      <h2 id={titleId} className="lp-toc-title">
        Nesta página
      </h2>
      <ol>
        {SECTIONS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`}>
              <span aria-hidden="true" className="lp-tnum lp-toc-n">
                {i + 1}
              </span>
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Cover of the guide: title, what the system is and the two account actions
 * on the green band. Figure 1 (the real herd list) overlaps the band's lower
 * edge so the tool is visible in the first screen.
 */
export function Cover() {
  return (
    <>
      <section id="inicio" aria-labelledby="lp-title" className="lp-cover">
        <div className="lp-wrap lp-cover-grid">
          <div>
            <h1 id="lp-title" className="lp-title">
              Registro do rebanho com o INTEGRAZOO
            </h1>
            <p className="lp-byline">
              Guia do sistema · projeto de extensão universitária
            </p>
            <p className="lp-lead">
              O INTEGRAZOO é um sistema para anotar o que acontece com cada
              bovino: pesagens, partos, vacinas e saídas. Cada animal tem uma
              ficha identificada pelo número do brinco. Funciona no navegador
              do celular e do computador.
            </p>
            <div className="lp-actions">
              <Link href="/signup" className="lp-btn lp-btn-paper">
                Criar conta
              </Link>
              <Link href="/login" className="lp-band-link">
                Já tenho conta: entrar
              </Link>
            </div>
          </div>

          <Contents placement="band" />
        </div>
      </section>

      <div className="lp-wrap">
        <figure className="lp-fig lp-fig-lead">
          <div className="lp-shot">
            <Shot
              image={{ src: "/dashboard-rebanho.png", width: 1280, height: 716 }}
              mobile={{ src: "/dashboard-rebanho-m.png", width: 780, height: 736 }}
              alt="Tela Rebanho: lista de bovinos por número do brinco, com nome, status e sexo de cada animal"
              sizes="(max-width: 72rem) 100vw, 68rem"
              priority
            />
          </div>
          <figcaption>
            <span className="lp-fig-n">Figura 1.</span> Tela Rebanho, com a
            lista de animais por brinco, filtros e o cadastro. Dados de
            exemplo.
          </figcaption>
        </figure>

        <Contents placement="page" />
      </div>
    </>
  );
}
