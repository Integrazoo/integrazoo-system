'use client'

import Link from 'next/link'
import { Users, PlusCircle,  Home, Weight, SquareX} from "lucide-react"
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

import { DashboardPages } from '@/app/dashboard/layout'

const menuItems = [
  { id: 'default', label: 'Dashboard', icon: Home },
  { id: 'rebanho', label: 'Rebanho', icon: Users },
  { id: 'pesagens', label: 'Pesagens', icon: Weight },
  { id: 'cadastrar', label: 'Cadastrar Animal', icon: PlusCircle },
  { id: 'reproducao', label: 'Reprodução', icon: Users },
  { id: 'saidas', label: 'Saídas', icon: SquareX },
]

export function DashboardSidebar({ selectedPage }: { selectedPage: DashboardPages }) {

  return (
    <Sidebar className="pt-18" >
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Escrituração Zootécnica</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                return (
                  <SidebarMenuItem key={item.id} >
                    <SidebarMenuButton
                      asChild
                      variant={selectedPage === item.id ? "selected" : "default"}
                    >
                      <Link href={`/dashboard?pagina=${item.id}`}>
                        <div className=" flex justify-start gap-2 align-middle items-center">
                          <item.icon className="h-4 w-4 text-base" />
                          <span className="text-base font-semibold">{item.label}</span>
                        </div>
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