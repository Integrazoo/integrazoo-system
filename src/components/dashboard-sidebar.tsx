'use client'

import { usePathname } from 'next/navigation' // 1. Import usePathname
import Link from 'next/link' // Import the Link component
import { BarChart3, Users, PlusCircle, Settings, Home } from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar"

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, href: "/dashboard" },
  { id: 'rebanho', label: 'Rebanho', icon: Users, href: "/dashboard/rebanho" },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3, href: "/dashboard/relatorios" },
  { id: 'cadastrar', label: 'Cadastrar Animal', icon: PlusCircle, href: "/dashboard/cadastrar" },
]

export function DashboardSidebar() {

  const pathname = usePathname()

  return (
    <Sidebar className="pt-18" variant='floating'>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Escrituração Zootécnica</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = item.href === '/dashboard' 
                  ? pathname === item.href 
                  : pathname.startsWith(item.href);

                return (
                  <SidebarMenuItem key={item.id} >
                    <SidebarMenuButton
                      asChild
                      variant={isActive ? "selected" : "default"}
                      className="justify-start gap-2"
                    >
                      <Link href={item.href} className='!text-base font-normal' >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}