import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import { Toaster } from "@/components/ui/sonner";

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
    <html lang="en" className="">
      <body className={`${inter.variable} antialiased h-svh`}>
        <Header></Header>
        <main className="flex justify-center align-middle pt-16  h-full">
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  );
}