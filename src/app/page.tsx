import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <>
      <section className="container mx-auto px-4 py-20 text-center sm:py-24 md:py-32">
        <div className="mx-auto max-w-3xl">

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            A Gestão Zootécnica do Seu Rebanho, Simplificada.
          </h1>

          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            Deixe as planilhas para trás. Nosso sistema ajuda você a controlar
            nascimentos, vacinas, estoque e o desempenho de cada animal de forma
            fácil, visual e acessível de qualquer lugar.
          </p>

          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Button asChild size="lg">
              <Link href="/signup">Começar Agora (Grátis)</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/demonstracao">Ver Demonstração</Link>
            </Button>
          </div>
        </div>


        <div className="mt-16 flow-root sm:mt-24">
          <div className="-m-2 rounded-xl bg-gray-900/5 p-2 ring-1 ring-inset ring-gray-900/10 lg:-m-4 lg:rounded-2xl lg:p-4">
            {/* SUBSTITUA a imagem abaixo pela sua. 
              Pode ser um screenshot do seu dashboard.
              Recomendo usar um site como "CleanShot" ou "Figma" para criar um belo mockup.
              A imagem deve estar na pasta /public.
            */}
            <Image
              src="/seu-dashboard-mockup.png" // Ex: /dashboard-em-tablet.png
              alt="Dashboard do aplicativo de gestão zootécnica"
              width={2432}
              height={1442}
              className="rounded-md shadow-2xl ring-1 ring-gray-900/10"
              priority // A imagem da Hero Section deve carregar primeiro
            />
          </div>
        </div>
      </section>

    </>
  );
}