'use client'

import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Users, PlusCircle, Settings, Home } from "lucide-react"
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

import { Dispatch, SetStateAction } from 'react'
import { DashboardPages } from '@/app/dashboard/layout'

const menuItems = [
  { id: 'default', label: 'Dashboard', icon: Home },
  { id: 'rebanho', label: 'Rebanho', icon: Users },
  { id: 'pesagens', label: 'Pesagens', icon: PlusCircle },
  { id: 'cadastrar', label: 'Cadastrar Animal', icon: PlusCircle },
]

export function DashboardSidebar({ selectedPage }: { selectedPage: DashboardPages }) {

  const pathname = usePathname()

  const router = useRouter();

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
                      <Link href={`?pagina=${item.id}`}>
                        <div className=" flex justify-start gap-2 align-middle items-center">
                          <item.icon className="h-4 w-4" />
                          {item.label}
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