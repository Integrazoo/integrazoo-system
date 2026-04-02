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
        onSuccess: () => {
          router.push("/");
        },
      },
    });
    router.push("/");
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={""} alt={user.name || "User"} />
                    <AvatarFallback>
                      {user.name ? (
                        user.name.substring(0, 2).toUpperCase()
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user.name}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link href="/profile">
                    <User className="mr-2 h-4 w-4" />
                    <span>Perfil</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link href="/dashboard">
                    <LayoutGrid className="mr-2 h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="cursor-pointer text-red-500"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
