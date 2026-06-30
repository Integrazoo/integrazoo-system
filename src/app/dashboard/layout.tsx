'use client'
import { useSearchParams } from 'next/navigation'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { GlobalAnimalSearch } from "@/components/global-animal-search"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { OfflineIndicator } from "@/components/offline-indicator"
import { OfflineSync } from "@/components/offline-sync"


export type DashboardPages = 'pesagens' | 'default' | 'cadastrar' | 'rebanho' | 'relatorios' | 'saidas' | 'reproducao' | 'sessao' | 'financeiro' | 'piquetes';

type LayoutTypes = {
  children: React.ReactNode,
  pesagens: React.ReactNode,
  rebanho: React.ReactNode,
  relatorios: React.ReactNode,
  cadastrar: React.ReactNode,
  saidas: React.ReactNode,
  reproducao: React.ReactNode,
  sessao: React.ReactNode,
  financeiro: React.ReactNode,
  piquetes: React.ReactNode,
}

export default function Layout({ children, pesagens, rebanho, relatorios, cadastrar, saidas, reproducao, sessao, financeiro, piquetes }: LayoutTypes) {

  const searchParams = useSearchParams()

  const currentPage = (searchParams.get('pagina') as DashboardPages) || 'default'

  const dashboardPageMap = {
    'default': children,
    'pesagens': pesagens,
    'rebanho': rebanho,
    'relatorios': relatorios,
    'cadastrar': cadastrar,
    'saidas': saidas,
    'reproducao' : reproducao,
    'sessao': sessao,
    'financeiro': financeiro,
    'piquetes': piquetes,
  }

  return (
    <SidebarProvider>

      <ServiceWorkerRegister />
      <OfflineIndicator />
      <OfflineSync />

      <DashboardSidebar selectedPage={currentPage} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-16 z-49 flex h-14 items-center justify-between gap-6 border-b border-primary-light bg-sidebar px-4 py-2 sm:px-6">
          <SidebarTrigger className="size-10 [&_svg]:size-5!" />
          <GlobalAnimalSearch />
        </header>
        <main className="size-full max-h-full flex-1 py-3 pb-0">
          {dashboardPageMap[currentPage]}
        </main>
      </div>


    </SidebarProvider>
  )
}