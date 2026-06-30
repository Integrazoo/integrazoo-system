import Image from "next/image";

const HERD =
  "https://images.unsplash.com/photo-1689041463820-dc81fe7f15d8?auto=format&fit=crop&w=2000&q=72";

export function ProofBand() {
  return (
    <section className="lp-photo relative isolate flex min-h-[clamp(440px,62vh,640px)] items-end overflow-hidden">
      <Image
        src={HERD}
        alt="Rebanho pastando ao amanhecer numa planície ampla, com a serra ao fundo"
        fill
        sizes="100vw"
        className="object-cover object-center"
        loading="lazy"
      />
      {/* readability scrim — guarantees light text clears 4.5:1 */}
      <div
        className="absolute inset-0 -z-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(4,50,31,0.10) 0%, rgba(4,50,31,0.08) 38%, rgba(4,50,31,0.82) 100%)",
        }}
        aria-hidden
      />
      <div className="relative mx-auto w-full max-w-6xl px-5 pb-12 pt-24 sm:px-8 sm:pb-16">
        <div className="lp-reveal max-w-2xl text-white">
          <h2
            className="lp-display text-[2rem] leading-[1.08] sm:text-[3rem]"
            style={{ textShadow: "0 1px 24px rgba(4,50,31,0.4)" }}
          >
            Do bezerro à venda, o histórico inteiro.
          </h2>
          <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-white/90">
            Cada peso, cada cria, cada vacina — sempre ligados ao animal certo.
            O rebanho cresce, muda de pasto, troca de dono. O registro continua.
          </p>
        </div>
      </div>
    </section>
  );
}
