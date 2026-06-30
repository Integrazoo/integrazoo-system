import type { Metadata } from "next";
import { Inter, Bitter } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import { Toaster } from "@/components/ui/sonner";
import { Suspense } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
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

export const metadata: Metadata = {
  title: "INTEGRAZOO",
  description: "Gestão zootécnica de forma simplificada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="">
      <meta name="google-site-verification" content="76WNlZ9X0zzIWObbpNzGVnFmTJ0PEx0O2AX0pJsh0MU" />
      <body className={`${inter.variable} ${bitter.variable} antialiased h-svh`}>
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