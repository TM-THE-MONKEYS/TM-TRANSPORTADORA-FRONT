import { Route } from "lucide-react"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

type NoTrechoMarkProps = {
  /** "light" sobre foto escura; "default" sobre o fundo do tema. */
  tone?: "default" | "light"
  className?: string
}

/** Marca do produto: ícone de rota + "No Trecho" + "por The Monkeys". */
export function NoTrechoMark({ tone = "default", className }: NoTrechoMarkProps) {
  const light = tone === "light"
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          light
            ? "bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm"
            : "bg-primary text-primary-foreground shadow-sm",
        )}
        aria-hidden
      >
        <Route className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block text-lg font-bold tracking-tight",
            light ? "text-white" : "text-foreground",
          )}
        >
          {siteConfig.name}
        </span>
        <span className={cn("block text-xs", light ? "text-white/65" : "text-muted-foreground")}>
          por {siteConfig.company}
        </span>
      </span>
    </div>
  )
}
