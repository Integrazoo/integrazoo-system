"use client";

import Link from "next/link";
import { Users, PlusCircle, Home, Weight, SquareX, Heart, BarChart2, ClipboardList, DollarSign, Map } from "lucide-react";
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

const menuItems = [
  { id: "default",    label: "Relatórios",       icon: BarChart2  },
  { id: "rebanho",    label: "Rebanho",           icon: Users      },
  { id: "cadastrar",  label: "Cadastrar Animal",  icon: PlusCircle },
  { id: "pesagens",   label: "Pesagens",          icon: Weight     },
  { id: "piquetes",   label: "Piquetes",          icon: Map        },
  { id: "sessao",     label: "Sessão de manejo",  icon: ClipboardList },
  { id: "reproducao", label: "Reprodução",        icon: Heart      },
  { id: "saidas",     label: "Saídas",            icon: SquareX    },
  { id: "financeiro", label: "Financeiro",        icon: DollarSign },
];

export function DashboardSidebar({
  selectedPage,
}: {
  selectedPage: DashboardPages;
}) {
  return (
    <Sidebar className="pt-15 border-r border-[#d4eddf]">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-[#7a9085]">
            Escrituração Zootécnica
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = selectedPage === item.id;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className="rounded-lg text-[#4a6059] font-medium hover:bg-[#e4f5ec] hover:text-[#1e3129] data-[active=true]:bg-[#DFF6EA] data-[active=true]:text-[#008754] data-[active=true]:font-semibold"
                    >
                      <Link href={`/dashboard?pagina=${item.id}`}>
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span className="text-[13.5px]">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-[#d4eddf]">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
