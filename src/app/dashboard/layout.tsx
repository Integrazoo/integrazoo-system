// Em seu arquivo de layout da dashboard (ex: app/dashboard/layout.tsx)

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "@/components/dashboard-sidebar"

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
        <DashboardSidebar />

        <div className="flex flex-col">
        <SidebarTrigger className=""/>

        <SidebarInset>
          <main className="w-full">
            {children}
          </main>
        </SidebarInset>
        </div>
    </SidebarProvider>
  )
}