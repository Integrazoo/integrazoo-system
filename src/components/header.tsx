"use client";

import Link from "next/link";
import { Plus, User, LogOut, LayoutGrid } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { authClient } from "@/lib/auth-client";
import { Skeleton } from "./ui/skeleton";
import { useRouter } from "next/navigation";
import { clearOfflineData } from "@/lib/offline/outbox";

const Header: React.FC = () => {
  const router = useRouter();

  const {
    data: session,
    isPending, //loading state
    error,
    refetch, //refetch the session
  } = authClient.useSession();

  const user = session?.user;

  const handleSignOut = () => {
    authClient.signOut({
      fetchOptions: {
        onSuccess: async () => {
          // Wipe offline herd mirror + outbox so this device doesn't leak
          // one user's data to the next login on a shared device.
          await clearOfflineData();
          router.push("/");
        },
      },
    });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between h-16 px-4 md:px-6 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <Link href="/" className="flex items-center gap-2">
        <span className="text-lg font-bold tracking-tight text-primary">
          INTEGRAZOO
        </span>
      </Link>

      <div className="flex items-center gap-4">
        {isPending ? (
          <Skeleton className="h-10 w-10 rounded-full" />
        ) : user ? (
          // --- If user is logged in ---
          <div className="flex  gap-8">
            {session?.user?.role === "ADMIN" && (
              <Button variant={"outline"}>
                <Link href={"/admin"}>Admin</Link>
              </Button>
            )}
            <Button>
              <Link href={"/dashboard"}>Painel de Gestão</Link>
            </Button>
          </div>
        ) : (
          // --- If user is NOT logged in ---
          <div className="flex gap-2">
            <Button variant={"default"} asChild>
              <Link href="/login">Fazer login</Link>
            </Button>
            <Button variant={"outline"} asChild>
              <Link href="/signup">Registrar</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
