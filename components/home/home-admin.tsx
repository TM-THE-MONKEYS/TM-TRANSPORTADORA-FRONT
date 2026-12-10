"use client"

import { useMemo } from "react"
import { MonitorUpdatedAt } from "@/components/dashboard/monitor-updated-at"
import { useFleetMonitor } from "@/hooks/use-fleet-monitor"
import { countFreights } from "@/lib/home/freights"
import { adminPhrase } from "@/lib/home/greeting"
import { incompleteReason, monitorIncompleteNote } from "@/lib/home/incomplete"
import { adminPendingItems, PENDING_SEE_ALL } from "@/lib/home/pending-items"
import type { QuickAction } from "@/lib/home/quick-actions"
import { adminTodayStats } from "@/lib/home/today-stats"
import { FleetStrip } from "./fleet-strip"
import { HomeGreeting } from "./home-greeting"
import { HomeLayout } from "./home-layout"
import { NeedsYouList } from "./needs-you-list"
import { QuickActions } from "./quick-actions"
import { TodayStats } from "./today-stats"

type GreetingProps = { title: string; dateLabel: string; roleLabel: string }

/** Início do admin: reusa o hook do Monitoramento (mesmo cache SWR). */
export function AdminHome({ greeting, actions }: { greeting: GreetingProps; actions: QuickAction[] }) {
  const monitor = useFleetMonitor()

  const freightCounts = useMemo(() => countFreights(monitor.freights, new Date()), [monitor.freights])
  const stats = useMemo(() => adminTodayStats(monitor.counts, freightCounts), [monitor.counts, freightCounts])
  const pending = useMemo(
    () =>
      adminPendingItems({
        trucks: monitor.items,
        freights: monitor.freights,
        drivers: monitor.drivers,
        now: new Date(),
      }),
    [monitor.items, monitor.freights, monitor.drivers],
  )

  // Contagens e pendências dependem de fretes, motoristas e alertas: espera
  // a primeira carga deles em vez de mostrar zeros (e "Tudo em dia") falsos.
  const isLoading = monitor.isLoading || (!monitor.error && monitor.detailsLoading)
  const note = monitorIncompleteNote({
    hasError: Boolean(monitor.error),
    detailsUnavailable: monitor.detailsUnavailable,
    freightsTruncated: monitor.freightsTruncated,
    driversTruncated: monitor.driversTruncated,
  })
  const incomplete = incompleteReason({
    unavailable: monitor.detailsUnavailable,
    truncated: monitor.freightsTruncated || monitor.driversTruncated || monitor.totalTrucks > monitor.items.length,
  })

  return (
    <HomeLayout
      greeting={
        <HomeGreeting
          {...greeting}
          phrase={isLoading ? null : monitor.error ? "Não foi possível ler a frota agora." : adminPhrase(monitor.counts)}
          aside={
            <MonitorUpdatedAt
              lastUpdated={monitor.lastUpdated}
              isValidating={monitor.isValidating}
              onRefresh={monitor.refresh}
            />
          }
        />
      }
      today={
        <TodayStats
          stats={stats}
          isLoading={isLoading}
          error={monitor.error}
          onRetry={monitor.refresh}
          note={note}
        />
      }
      main={
        <NeedsYouList
          items={pending}
          seeAllHref={PENDING_SEE_ALL.admin}
          isLoading={isLoading}
          error={monitor.error}
          incomplete={incomplete}
          onRetry={monitor.refresh}
        />
      }
      side={<QuickActions actions={actions} />}
      footer={
        <FleetStrip
          items={monitor.items}
          total={monitor.counts.total - monitor.counts.inativos}
          isLoading={monitor.isLoading}
          error={monitor.error}
          onRetry={monitor.refresh}
        />
      }
    />
  )
}
