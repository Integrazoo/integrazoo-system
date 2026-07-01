"use client";

import Link from "next/link";
import { Users, PlusCircle, Home, Weight, SquareX, Heart, ClipboardList, DollarSign, Map, Syringe, type LucideIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from "@/components/ui/sidebar";

import { DashboardPages } from "@/app/dashboard/layout";
import { NavUser } from "./sidebar-user";

type MenuItem = { id: DashboardPages; label: string; icon: LucideIcon };

// Grouped into plain-language clusters so a non-technical user can scan to the
// right area instead of reading a flat list of nine items.
const menuGroups: { label?: string; items: MenuItem[] }[] = [
  {
    items: [
      { id: "default", label: "Início", icon: Home },
    ],
  },
  {
    label: "Animais",
    items: [
      { id: "rebanho", label: "Rebanho", icon: Users },
      { id: "cadastrar", label: "Cadastrar Animal", icon: PlusCircle },
      { id: "pesagens", label: "Pesagens", icon: Weight },
      { id: "piquetes", label: "Piquetes", icon: Map },
    ],
  },
  {
    label: "Manejo",
    items: [
      { id: "sessao", label: "Sessão de manejo", icon: ClipboardList },
      { id: "saude", label: "Saúde", icon: Syringe },
      { id: "reproducao", label: "Reprodução", icon: Heart },
    ],
  },
  {
    label: "Gestão",
    items: [
      { id: "saidas", label: "Saídas", icon: SquareX },
      { id: "financeiro", label: "Financeiro", icon: DollarSign },
    ],
  },
];

export function DashboardSidebar({
  selectedPage,
}: {
  selectedPage: DashboardPages;
}) {
  return (
    <Sidebar className="border-r border-primary-light pt-16">
      <SidebarContent>
        {menuGroups.map((group, i) => (
          <SidebarGroup key={`group-${i}`}>
            {group.label && (
              <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = selectedPage === item.id;
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.label}
                        className="h-11 rounded-lg font-medium text-foreground hover:bg-primary-light/60 hover:text-ink data-[active=true]:bg-primary-light data-[active=true]:font-semibold data-[active=true]:text-primary"
                      >
                        <Link href={`/dashboard?pagina=${item.id}`}>
                          <item.icon className="size-4 shrink-0" />
                          <span className="text-sm">{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t border-primary-light">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
