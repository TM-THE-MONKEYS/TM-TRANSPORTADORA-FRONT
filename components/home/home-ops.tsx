"use client"

import { useHomeOps } from "@/hooks/use-home-ops"
import { opsPhrase } from "@/lib/home/greeting"
import { incompleteReason } from "@/lib/home/incomplete"
import { PENDING_SEE_ALL } from "@/lib/home/pending-items"
import type { QuickAction } from "@/lib/home/quick-actions"
import { opsTodayStats } from "@/lib/home/today-stats"
import { HomeGreeting } from "./home-greeting"
import { HomeLayout } from "./home-layout"
import { NeedsYouList } from "./needs-you-list"
import { QuickActions } from "./quick-actions"
import { TodayStats } from "./today-stats"

type GreetingProps = { title: string; dateLabel: string; roleLabel: string }

/** Início do operador: fretes ativos + manutenção (sem Monitoramento, D4). */
export function OpsHome({ greeting, actions }: { greeting: GreetingProps; actions: QuickAction[] }) {
  const ops = useHomeOps()
  const d = ops.data

  return (
    <HomeLayout
      greeting={
        <HomeGreeting
          {...greeting}
          phrase={
            ops.isLoading
              ? null
              : ops.error || !d
                ? "Não foi possível ler os fretes agora."
                : opsPhrase({ ativos: d.counts.ativos, entregasHoje: d.counts.entregasHoje, naoIniciadas: d.counts.naoIniciadas, semMotorista: d.counts.semMotorista })
          }
        />
      }
      today={
        <TodayStats
          stats={d ? opsTodayStats(d.counts, d.maintenanceSoon) : []}
          isLoading={ops.isLoading}
          error={ops.error}
          onRetry={ops.retry}
          note={
            d?.truncated
              ? "Lista de fretes ativos incompleta (mais de 100 por status)."
              : ops.alertsUnavailable
                ? "Alertas de manutenção indisponíveis no momento."
                : null
          }
        />
      }
      main={
        <NeedsYouList
          items={d?.pending ?? []}
          seeAllHref={PENDING_SEE_ALL.ops}
          isLoading={ops.isLoading || (!ops.error && ops.alertsLoading)}
          error={ops.error}
          incomplete={incompleteReason({ unavailable: ops.alertsUnavailable, truncated: Boolean(d?.truncated) })}
          onRetry={ops.retry}
        />
      }
      side={<QuickActions actions={actions} />}
    />
  )
}
