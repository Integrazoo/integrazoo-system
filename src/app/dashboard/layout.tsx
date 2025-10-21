'use client'
import { useSearchParams } from 'next/navigation'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"


export type DashboardPages = 'pesagens' | 'default' | 'cadastrar' | 'rebanho' | 'relatorios' | 'saidas';

type LayoutTypes = {
  children: React.ReactNode,
  pesagens: React.ReactNode,
  rebanho: React.ReactNode,
  relatorios: React.ReactNode,
  cadastrar: React.ReactNode,
  saidas: React.ReactNode,
}

export default function Layout({ children, pesagens, rebanho, relatorios, cadastrar, saidas }: LayoutTypes) {

  const searchParams = useSearchParams()

  const currentPage = (searchParams.get('pagina') as DashboardPages) || 'default'

  const dashboardPageMap = {
    'default': children,
    'pesagens': pesagens,
    'rebanho': rebanho,
    'relatorios': relatorios,
    'cadastrar': cadastrar,
    'saidas': saidas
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