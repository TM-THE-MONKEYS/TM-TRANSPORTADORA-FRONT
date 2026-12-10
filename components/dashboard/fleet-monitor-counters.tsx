"use client"

import { AlertTriangle, CirclePause, LayoutGrid, Truck, type LucideIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import type { MonitorFilter } from "@/lib/fleet/monitor-status"
import { statusDotClass, statusTextClass, type StatusTone } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"

type Counts = { emViagem: number; parados: number; atencao: number; inativos: number; total: number }

const TILES: { filter: MonitorFilter; label: string; key: Exclude<keyof Counts, "inativos">; tone: StatusTone; icon: LucideIcon }[] = [
  { filter: "em_viagem", label: "Em viagem", key: "emViagem", tone: "success", icon: Truck },
  { filter: "parados", label: "Parados", key: "parados", tone: "danger", icon: CirclePause },
  { filter: "atencao", label: "Atenção", key: "atencao", tone: "warning", icon: AlertTriangle },
  { filter: "todos", label: "Total", key: "total", tone: "neutral", icon: LayoutGrid },
]

/** Contadores clicáveis: filtram a grade (mesma lista, nunca divergem). */
export function FleetMonitorCounters({
  counts,
  value,
  onChange,
  isLoading,
}: {
  counts: Counts
  value: MonitorFilter
  onChange: (filter: MonitorFilter) => void
  isLoading?: boolean
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TILES.map(({ filter, label, key, tone, icon: Icon }) => {
        const active = value === filter
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(filter)}
            className={cn(
              "glass glass-interactive flex items-center gap-3 p-3 text-left md:p-4",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active && "ring-2 ring-primary/60",
            )}
          >
            <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", statusDotClass(tone))} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-xs font-medium text-muted-foreground">
                <Icon className={cn("h-3.5 w-3.5 shrink-0", statusTextClass(tone))} aria-hidden />
                {label}
              </p>
              {isLoading ? (
                <Skeleton className="mt-1 h-7 w-10 bg-foreground/10" />
              ) : (
                <p className="text-2xl font-semibold leading-tight tabular-nums">
                  {counts[key]}
                  {key === "total" && counts.inativos > 0 ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {counts.inativos} {counts.inativos === 1 ? "inativo" : "inativos"}
                    </span>
                  ) : null}
                </p>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
