import Link from "next/link"
import { ArrowRight, TriangleAlert } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import type { MonitorState, MonitorTruck } from "@/lib/fleet/monitor-status"
import { MONITOR_STATE_TONE, statusDotClass } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"
import { HOME_FOCUS, HomeBlockError, HomeSection } from "./home-ui"

export const FLEET_STRIP_LIMIT = 8

const SHORT_STATE: Record<MonitorState, string> = {
  em_viagem: "Em viagem",
  aguardando_inicio: "Não iniciada",
  parado: "Parado",
  manutencao: "Em manutenção",
  inativo: "Inativo",
}

/** "Frota agora" (só admin, D4): até 8 caminhões, atenção e em viagem primeiro. */
export function FleetStrip({
  items,
  total,
  isLoading,
  error,
  onRetry,
  delay = 220,
}: {
  items: MonitorTruck[]
  total: number
  isLoading?: boolean
  error?: unknown
  onRetry: () => void
  delay?: number
}) {
  const visible = items.filter((i) => i.state !== "inativo").slice(0, FLEET_STRIP_LIMIT)
  return (
    <HomeSection
      id="fleet"
      title="Frota agora"
      delay={delay}
      action={
        <Link
          href="/dashboard"
          className={cn(
            "-mr-2 -mt-2.5 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:underline",
            HOME_FOCUS,
          )}
        >
          Ver monitoramento
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex gap-2 overflow-hidden lg:grid lg:grid-cols-4" aria-busy="true" aria-label="Carregando frota">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[5.25rem] w-[12.5rem] shrink-0 rounded-2xl bg-foreground/10 lg:w-auto" />
          ))}
        </div>
      ) : error ? (
        <HomeBlockError message="Não foi possível carregar a frota." onRetry={onRetry} />
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum caminhão ativo cadastrado.</p>
      ) : (
        <>
          <ul
            className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto p-1 [scrollbar-width:thin] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:p-0"
            aria-label={`${visible.length} de ${total} caminhões`}
          >
            {visible.map((item) => {
              const tone = MONITOR_STATE_TONE[item.state]
              return (
                <li key={item.truck.id} className="w-[12.5rem] shrink-0 snap-start lg:w-auto">
                  <Link
                    href={`/dashboard/frota/${item.truck.id}`}
                    className={cn("glass-subtle glass-interactive flex h-full flex-col gap-1.5 px-3.5 py-3", HOME_FOCUS)}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold tracking-wide tabular-nums">{item.truck.plate}</span>
                      {item.flags.length > 0 ? (
                        <TriangleAlert className="size-3.5 shrink-0 text-status-warning" aria-label="Com aviso" />
                      ) : null}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-medium">
                      <span className={cn("size-2 shrink-0 rounded-full", statusDotClass(tone))} aria-hidden />
                      {SHORT_STATE[item.state]}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {item.driverName ?? (item.state === "em_viagem" ? "Motorista não informado" : "Sem viagem")}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          {total > visible.length ? (
            <p className="text-xs text-muted-foreground">
              Mostrando {visible.length} de {total}. O restante está no Monitoramento.
            </p>
          ) : null}
        </>
      )}
    </HomeSection>
  )
}
