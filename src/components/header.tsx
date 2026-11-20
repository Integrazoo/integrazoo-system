"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { Skeleton } from "./ui/skeleton";
import { EarTag } from "@/components/landing/marks";

const Header: React.FC = () => {
  const {
    data: session,
    isPending, //loading state
  } = authClient.useSession();

  const user = session?.user;

  return (
    <header className="fixed left-0 right-0 top-0 z-50 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:px-6">
      <Link
        href="/"
        aria-label="INTEGRAZOO, página inicial"
        className="flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground [--lp-hole:var(--color-primary)]">
          <EarTag className="size-5" />
        </span>
        {/* Wordmark: Bitter, same treatment as the landing footer. Hidden on
            very narrow phones so the two CTAs keep full-size targets. */}
        <span className="font-display text-lg font-extrabold tracking-tight text-ink max-[359px]:sr-only">
          INTEGRAZOO
        </span>
      </Link>

      <div className="flex items-center gap-3">
        {isPending ? (
          <Skeleton className="h-10 w-28 rounded-md" />
        ) : user ? (
          // --- If user is logged in ---
          <div className="flex items-center gap-2 sm:gap-3">
            {session?.user?.role === "ADMIN" && (
              <Button variant="outline" asChild>
                <Link href="/admin">Admin</Link>
              </Button>
            )}
            <Button asChild className="hover:bg-primary-dark">
              <Link href="/dashboard">Painel de Gestão</Link>
            </Button>
          </div>
        ) : (
          // --- If user is NOT logged in ---
          // Same labels as the landing CTAs. h-11 keeps a 44px touch target
          // on phones; a solid outline replaces the faint 50% focus ring.
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              asChild
              className="h-11 px-3 focus-visible:ring-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-4"
            >
              <Link href="/login">Entrar</Link>
            </Button>
            <Button
              asChild
              className="h-11 px-3.5 hover:bg-primary-dark focus-visible:ring-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5"
            >
              <Link href="/signup">Criar conta</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
