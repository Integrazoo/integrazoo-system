import type { Metadata } from "next";
import { Inter, Bitter } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import { Toaster } from "@/components/ui/sonner";
import { Suspense } from "react";

// Exposed as --font-inter; globals.css maps Tailwind's --font-sans onto it.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Slab serif for display headings on marketing surfaces — a sturdy
// "field ledger" voice that contrasts with Inter on a serif/sans axis.
// Body/UI stays on Inter for continuity with the app.
const bitter = Bitter({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const TAGLINE = "Registro do rebanho bovino pelo brinco";
const DESCRIPTION =
  "Sistema de um projeto de extensão universitária para registrar pesagens, reprodução, saúde e saídas de cada bovino pelo número do brinco.";

export const metadata: Metadata = {
  metadataBase: new URL("https://integrazoo.vercel.app"),
  title: `INTEGRAZOO · ${TAGLINE}`,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "INTEGRAZOO",
    title: `INTEGRAZOO · ${TAGLINE}`,
    description: DESCRIPTION,
    images: [
      {
        url: "/dashboard-rebanho.png",
        width: 1280,
        height: 716,
        alt: "Tela Rebanho do INTEGRAZOO com a lista de bovinos por brinco",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${bitter.variable}`}>
      <meta name="google-site-verification" content="76WNlZ9X0zzIWObbpNzGVnFmTJ0PEx0O2AX0pJsh0MU" />
      <body className="antialiased h-svh">
        <Header></Header>
        <main className="flex justify-center align-middle pt-16  h-full">
          <Suspense>
            {children}
          </Suspense>
        </main>
        <Toaster />
      </body>
    </html>
  );
}