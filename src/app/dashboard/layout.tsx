'use client'
import { useSearchParams } from 'next/navigation'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Suspense } from 'react';


export type DashboardPages = 'pesagens' | 'default' | 'cadastrar' | 'rebanho' | 'relatorios';

type LayoutTypes = {
  children: React.ReactNode,
  pesagens: React.ReactNode,
  rebanho: React.ReactNode,
  relatorios: React.ReactNode,
  cadastrar: React.ReactNode
}

export default function Layout({ children, pesagens, rebanho, relatorios, cadastrar }: LayoutTypes) {

  const searchParams = useSearchParams()

  const currentPage = (searchParams.get('pagina') as DashboardPages) || 'default'

  const dashboardPageMap = {
    'default': children,
    'pesagens': pesagens,
    'rebanho': rebanho,
    'relatorios': relatorios,
    'cadastrar': cadastrar
  }

  return (
    <SidebarProvider>

      <DashboardSidebar selectedPage={currentPage} />

      <div className="w-full">
        <SidebarTrigger className="" />
        <main className="w-full">
          {dashboardPageMap[currentPage]}
        </main>
      </div>


    </SidebarProvider>
  )
}