"use client";

import { useState } from "react";
import { BadgeCheck, ChevronsUpDown, DatabaseBackup, LogOut, User } from "lucide-react";

import { AccountBackupDialog } from "@/components/account/account-backup-dialog";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { clearOfflineData } from "@/lib/offline/outbox";

function UserAvatar({
  name,
  image,
  className,
}: {
  name?: string;
  image?: string;
  className?: string;
}) {
  return (
    <Avatar className={className}>
      {image && <AvatarImage src={image} alt={name ?? "User"} />}
      <AvatarFallback className="rounded-lg bg-primary text-xs font-bold text-primary-foreground">
        {name ? (
          name.substring(0, 2).toUpperCase()
        ) : (
          <User className="h-4 w-4" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}

export function NavUser({}) {
  const { isMobile } = useSidebar();
  const router = useRouter();

  const [backupOpen, setBackupOpen] = useState(false);

  const { data: session, isPending } = authClient.useSession();
  const user = isPending ? undefined : session?.user;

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
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="rounded-lg hover:bg-primary-light/60 data-[state=open]:bg-primary-light data-[state=open]:text-primary"
            >
              <UserAvatar
                name={user?.name}
                image={user?.image ?? undefined}
                className="h-8 w-8 rounded-lg"
              />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold text-ink">
                  {user?.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {user?.email}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg border-primary-light"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <UserAvatar
                  name={user?.name}
                  image={user?.image ?? undefined}
                  className="h-8 w-8 rounded-lg"
                />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{user?.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user?.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <BadgeCheck className="h-4 w-4" />
                Perfil
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setBackupOpen(true)}>
                <DatabaseBackup className="h-4 w-4" />
                Backup dos dados
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <AccountBackupDialog open={backupOpen} onOpenChange={setBackupOpen} />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
