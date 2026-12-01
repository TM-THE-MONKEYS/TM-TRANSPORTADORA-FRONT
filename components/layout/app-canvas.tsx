import { cn } from "@/lib/utils"

type AppCanvasProps = {
  children: React.ReactNode
  className?: string
}

/**
 * Fundo neutro + tokens `--glass-*` para painéis `glass` / `glass-subtle`.
 * Bleed compensando o padding do `<main>` do `DashboardShell`.
 * Home (foto) NÃO usa isto — usa `glass-hero`.
 */
export function AppCanvas({ children, className }: AppCanvasProps) {
  return (
    <div
      className={cn(
        "app-canvas under-bar -mx-4 -mb-4 min-h-[calc(100dvh-2.75rem)] px-3 pb-3 md:-mx-6 md:-mb-6 md:px-4 md:pb-4 xl:px-5 xl:pb-5",
        className,
      )}
    >
      <div className="page-enter">{children}</div>
    </div>
  )
}
