import { AppHeader } from "@/components/layout/app-header"
import { AppNavStrip } from "@/components/layout/app-nav-strip"
import { AppFooter } from "@/components/layout/app-footer"

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-0 z-30 h-[var(--bar-h)] px-2 md:px-3">
        <div className="liquid-bar overflow-hidden rounded-b-2xl border-t-0">
          <AppHeader />
          <AppNavStrip />
        </div>
      </div>
      <main className="flex-1 p-4 [--main-pad:1rem] md:p-6 md:[--main-pad:1.5rem]">{children}</main>
      <AppFooter />
    </div>
  )
}
