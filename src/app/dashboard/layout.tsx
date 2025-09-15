// Em seu arquivo de layout da dashboard (ex: app/dashboard/layout.tsx)

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
        <DashboardSidebar />

        <div className="w-full">
        <SidebarTrigger className=""/>
        <main className="w-full">
          {children}
        </main>
        </div>
    </SidebarProvider>
  )
}