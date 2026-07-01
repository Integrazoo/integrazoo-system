'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { GlobalAnimalSearch } from "@/components/global-animal-search"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { OfflineIndicator } from "@/components/offline-indicator"
import { OfflineSync } from "@/components/offline-sync"


export type DashboardPages = 'pesagens' | 'default' | 'cadastrar' | 'rebanho' | 'relatorios' | 'saidas' | 'reproducao' | 'sessao' | 'financeiro' | 'piquetes' | 'saude';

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
  saude: React.ReactNode,
}

// Reads the `?pagina` slot from the URL and renders the matching parallel
// route. Kept in its own component so it can sit behind a <Suspense> boundary
// (Next requires one around useSearchParams to avoid a CSR bailout).
function DashboardShell({ children, pesagens, rebanho, relatorios, cadastrar, saidas, reproducao, sessao, financeiro, piquetes, saude }: LayoutTypes) {

  const searchParams = useSearchParams()

  const dashboardPageMap: Record<DashboardPages, React.ReactNode> = {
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
    'saude': saude,
  }

  // Validate against the known slots — an unknown `?pagina=foo` falls back to
  // the default slot instead of rendering a blank <main>.
  const param = searchParams.get('pagina')
  const currentPage: DashboardPages =
    param && param in dashboardPageMap ? (param as DashboardPages) : 'default'

  return (
    <>
      <DashboardSidebar selectedPage={currentPage} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-16 z-49 flex h-14 items-center justify-between gap-6 border-b border-primary-light bg-sidebar px-4 py-2 sm:px-6">
          <SidebarTrigger className="size-10 [&_svg]:size-5!" />
          <GlobalAnimalSearch />
        </header>
        <main className="size-full max-h-full flex-1">
          {dashboardPageMap[currentPage]}
        </main>
      </div>
    </>
  )
}

export default function Layout(props: LayoutTypes) {
  return (
    <SidebarProvider>

      <ServiceWorkerRegister />
      <OfflineIndicator />
      <OfflineSync />

      <Suspense fallback={null}>
        <DashboardShell {...props} />
      </Suspense>

    </SidebarProvider>
  )
}