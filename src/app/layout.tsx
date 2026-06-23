import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import { Toaster } from "@/components/ui/sonner";
import { Suspense } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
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
      <body className={`${inter.variable} antialiased h-svh`}>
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