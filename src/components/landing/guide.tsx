import Link from "next/link";
import Image, { getImageProps } from "next/image";
import type { ReactNode } from "react";

/** Sections of the guide, in reading order. The cover's contents list is
 *  built from this, so titles and anchors stay in one place. */
export const SECTIONS = [
  { id: "o-que-e", title: "O que é" },
  { id: "ficha", title: "A ficha do animal" },
  { id: "registros", title: "O que dá para registrar" },
  { id: "curral", title: "No curral e no escritório" },
  { id: "relatorios", title: "Relatórios e planilhas" },
  { id: "comecar", title: "Como começar" },
  { id: "perguntas", title: "Perguntas frequentes" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  const index = SECTIONS.findIndex((s) => s.id === id);
  const { title } = SECTIONS[index];
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="lp-sec">
      <h2 id={`${id}-t`} className="lp-h2">
        <span aria-hidden="true" className="lp-sec-n lp-tnum">
          {index + 1}
        </span>
        <span>{title}</span>
      </h2>
      <div className="lp-sec-body">{children}</div>
    </section>
  );
}

type Raster = { src: string; width: number; height: number };

/** Screenshot. With `mobile`, phones (below 40rem) get a capture of the
 *  phone layout instead of a desktop capture shrunk past legibility. */
export function Shot({
  image,
  mobile,
  alt,
  sizes,
  priority = false,
}: {
  image: Raster;
  mobile?: Raster;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const className = "block h-auto w-full";
  if (!mobile) {
    return (
      <Image {...image} alt={alt} sizes={sizes} priority={priority} className={className} />
    );
  }
  const common = { alt, priority, className };
  const {
    props: { srcSet: wideSet, sizes: wideSizes },
  } = getImageProps({ ...common, ...image, sizes });
  const { props: narrow } = getImageProps({
    ...common,
    ...mobile,
    sizes: "calc(100vw - 2.5rem)",
  });
  return (
    <picture>
      <source
        media="(min-width: 40rem)"
        srcSet={wideSet}
        sizes={wideSizes}
        width={image.width}
        height={image.height}
      />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is in props */}
      <img {...narrow} />
    </picture>
  );
}

function Figure({
  n,
  image,
  mobile,
  alt,
  phone = false,
  children,
}: {
  n: number;
  image: Raster;
  mobile?: Raster;
  alt: string;
  phone?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className={phone ? "lp-fig lp-fig-phone" : "lp-fig"}>
      <div className={phone ? "lp-shot lp-shot-phone" : "lp-shot"}>
        <Shot
          image={image}
          mobile={mobile}
          alt={alt}
          sizes={phone ? "16rem" : "(max-width: 72rem) 100vw, 56rem"}
        />
      </div>
      <figcaption>
        <span className="lp-fig-n">Figura {n}.</span> {children}
      </figcaption>
    </figure>
  );
}

const RECORDS: { term: string; body: string }[] = [
  {
    term: "Pesagens",
    body: "Peso e data de cada pesagem. A ficha mostra a evolução do peso em gráfico.",
  },
  {
    term: "Reprodução",
    body: "Inseminação, monta, diagnóstico de gestação e parto. As crias ficam ligadas à mãe e ao pai na genealogia.",
  },
  {
    term: "Saúde",
    body: "Vacinação, vermifugação, tratamento, exame e consulta veterinária, com produto, dose, lote e período de carência. Os protocolos sanitários mostram quais animais estão com manejo pendente.",
  },
  {
    term: "Piquetes",
    body: "Cadastro dos piquetes e registro de cada mudança de piquete.",
  },
  {
    term: "Saídas",
    body: "Venda, finalizado ou morte, com a data. Na venda, também o valor, o peso e o comprador.",
  },
  {
    term: "Financeiro",
    body: "Margem de cada animal vendido, calculada a partir do custo de aquisição e do valor de venda.",
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Quanto custa?",
    a: "Nada, nesta fase. O INTEGRAZOO é mantido por um projeto de extensão universitária, e o uso é gratuito durante esta fase do projeto.",
  },
  {
    q: "Preciso instalar algum programa?",
    a: "Não. O sistema abre no navegador do celular ou do computador, com a mesma conta.",
  },
  {
    q: "Funciona sem internet?",
    a: "Em parte. O que já foi aberto continua visível, e as anotações feitas sem sinal são enviadas quando a conexão voltar. Para entrar na conta e carregar o rebanho pela primeira vez, é preciso estar conectado.",
  },
  {
    q: "Quem pode ver os dados do meu rebanho?",
    a: "Quem entra com o seu e-mail e a sua senha. Outras contas não veem os seus animais. A equipe do projeto, que administra o sistema, também consegue consultar as contas e os animais cadastrados.",
  },
  {
    q: "Um técnico pode acompanhar vários produtores?",
    a: "Hoje cada conta guarda um rebanho. Para acompanhar várias propriedades, é preciso uma conta para cada uma.",
  },
  {
    q: "E se o projeto acabar?",
    a: "Os dados podem ser baixados a qualquer momento: a lista do rebanho em CSV e os relatórios em PDF. Os mesmos arquivos servem para levar o rebanho para outra ferramenta. Como o sistema está em fase inicial, vale guardar uma cópia de tempos em tempos.",
  },
];

export function Guide() {
  return (
    <div className="lp-wrap lp-guide">
      <Section id="o-que-e">
        <div className="lp-prose">
          <p>
            O INTEGRAZOO substitui o caderno de campo e a planilha no registro
            do rebanho bovino. Ele foi desenvolvido em um projeto de extensão
            universitária para produtores e para os técnicos que os
            acompanham: extensionistas, veterinários, zootecnistas e
            estudantes.
          </p>
          <p>
            Cada conta guarda um rebanho, e os registros de uma conta não
            aparecem para as outras.
          </p>
        </div>
      </Section>

      <Section id="ficha">
        <div className="lp-prose">
          <p>
            Todo animal é cadastrado pelo número do brinco. Na ficha ficam os
            dados de identificação (sexo, raça, nascimento, pai e mãe) e tudo
            o que foi anotado para aquele animal, em ordem de data.
          </p>
          <p>
            O número do brinco não se repete dentro do mesmo rebanho, então
            cada pesagem, vacina ou parto fica ligado ao animal certo. Para
            achar um animal, basta buscar pelo brinco ou pelo nome.
          </p>
        </div>
        <Figure
          n={2}
          image={{ src: "/guia-ficha.png", width: 2560, height: 1600 }}
          mobile={{ src: "/guia-ficha-m.png", width: 780, height: 1218 }}
          alt="Ficha da fêmea Preciosa, brinco 1003: sexo, status e raça, idade, peso atual de 358 kg, ganho por dia e os botões Registrar pesagem e Registrar saúde"
        >
          Ficha de um animal: identificação, peso atual, ganho por dia e,
          abaixo, as seções com os registros. Dados de exemplo.
        </Figure>
      </Section>

      <Section id="registros">
        <p className="lp-prose-p">
          Cada tipo de registro tem o seu formulário. Tudo o que for salvo
          aparece na ficha do animal.
        </p>
        <dl className="lp-dl">
          {RECORDS.map(({ term, body }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="curral">
        <div className="lp-split">
          <div className="lp-prose">
            <p>
              No curral, a Sessão de manejo é a tela para pesar vários animais
              em sequência: digita-se o brinco, depois o peso, e passa-se ao
              próximo. As pesagens vão formando uma fila, guardada no próprio
              aparelho, e são enviadas todas de uma vez no final. Se o envio
              for repetido, nenhum registro sai duplicado.
            </p>
            <p>
              Sem sinal de internet, os dados já abertos continuam visíveis, e
              o que for anotado fica salvo no celular até a conexão voltar.
            </p>
            <p>
              No escritório, a mesma conta serve para cadastrar animais,
              conferir o histórico e tirar relatórios. Não é preciso instalar
              nada: o sistema abre no navegador.
            </p>
          </div>
          <Figure
            n={3}
            phone
            image={{ src: "/guia-sessao.png", width: 780, height: 1872 }}
            alt="Sessão de manejo no celular: campos Brinco e Peso, botão Adicionar à fila e quatro pesagens na fila (brincos 1008, 1007, 1005 e 1003), com 4 entradas, peso total de 1.457 kg e o botão Finalizar e salvar"
          >
            Sessão de manejo no celular, com quatro pesagens na fila antes do
            envio. Dados de exemplo.
          </Figure>
        </div>
      </Section>

      <Section id="relatorios">
        <div className="lp-prose">
          <p>
            A tela Relatórios resume o rebanho: total de animais, peso médio e
            composição por status e por faixa etária. O resumo pode ser
            exportado em PDF.
          </p>
          <p>
            Se o rebanho já está numa planilha, ela pode ser importada no
            formato CSV, que o Excel e o Google Planilhas salvam, com uma
            linha por animal. A lista do rebanho também pode ser baixada em
            CSV a qualquer momento.
          </p>
        </div>
        <Figure
          n={4}
          image={{ src: "/dashboard-relatorios.png", width: 2000, height: 1490 }}
          mobile={{ src: "/dashboard-relatorios-m.png", width: 780, height: 964 }}
          alt="Tela Relatórios: total de animais, peso médio do rebanho ativo, por fêmea e por macho, e o botão Exportar PDF"
        >
          Tela Relatórios, com o resumo do rebanho e a exportação em PDF.
          Dados de exemplo.
        </Figure>
      </Section>

      <Section id="comecar">
        <ol className="lp-steps">
          <li>
            <span className="lp-step-n lp-tnum">1</span>
            <p>Crie uma conta com nome, e-mail e senha.</p>
          </li>
          <li>
            <span className="lp-step-n lp-tnum">2</span>
            <p>Cadastre os animais, um a um ou importando uma planilha CSV.</p>
          </li>
          <li>
            <span className="lp-step-n lp-tnum">3</span>
            <p>
              Anote os manejos conforme acontecem: pesagens, vacinas, partos e
              saídas.
            </p>
          </li>
        </ol>
        <div className="lp-actions">
          <Link href="/signup" className="lp-btn lp-btn-green">
            Criar conta
          </Link>
          <Link href="/login" className="lp-btn lp-btn-line">
            Entrar
          </Link>
        </div>
      </Section>

      <Section id="perguntas">
        <dl className="lp-faq">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
