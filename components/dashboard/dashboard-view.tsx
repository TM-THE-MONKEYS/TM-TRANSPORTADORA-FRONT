"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AppCanvas } from "@/components/layout/app-canvas"
import { PageHeader } from "@/components/shared/page-header"
import { QueryErrorState } from "@/components/shared/query-error-state"
import { StatusFilterChips } from "@/components/shared/status-filter-chips"
import { ListSearchField } from "@/components/shared/list-search-field"
import { EntityFilterSelect } from "@/components/shared/entity-filter-select"
import { useTenant } from "@/components/providers/tenant-provider"
import { FleetMonitorCounters } from "@/components/dashboard/fleet-monitor-counters"
import { FleetMonitorGrid, FleetMonitorGridSkeleton } from "@/components/dashboard/fleet-monitor-grid"
import { FleetMapSlot } from "@/components/dashboard/fleet-map-slot"
import { MonitorUpdatedAt } from "@/components/dashboard/monitor-updated-at"
import { useFleetMonitor } from "@/hooks/use-fleet-monitor"
import { usePermission } from "@/hooks/use-permission"
import {
  MONITOR_FILTERS,
  countMonitor,
  MONITOR_FILTER_LABELS,
  matchesMonitorFilter,
  matchesMonitorSearch,
  parseMonitorFilter,
  type MonitorFilter,
} from "@/lib/fleet/monitor-status"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { statusDotClass, type StatusTone } from "@/lib/ui/status-colors"

const FILTER_TONE: Partial<Record<MonitorFilter, StatusTone>> = {
  em_viagem: "success",
  parados: "danger",
  atencao: "warning",
}

/** Monitoramento (admin): caminhões e viagens agora. */
export function DashboardView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filter = parseMonitorFilter(searchParams.get("estado"))
  const [search, setSearch] = useState("")
  const [branch, setBranch] = useState<string | undefined>()
  const { branches } = useTenant()
  const canFreightWrite = usePermission(PERMISSIONS.freightWrite)
  const canFleetWrite = usePermission(PERMISSIONS.fleetWrite)
  const canFinance = usePermission(PERMISSIONS.financeRead)

  const monitor = useFleetMonitor()

  function setFilter(next: MonitorFilter) {
    const qs = new URLSearchParams(searchParams.toString())
    if (next === "todos") qs.delete("estado")
    else qs.set("estado", next)
    const query = qs.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const inBranch = useMemo(
    () => (branch ? monitor.items.filter((i) => i.truck.branch_id === branch) : monitor.items),
    [monitor.items, branch],
  )
  const visible = useMemo(
    () => inBranch.filter((i) => matchesMonitorFilter(i, filter) && matchesMonitorSearch(i, search)),
    [inBranch, filter, search],
  )
  const counts = useMemo(() => countMonitor(inBranch), [inBranch])

  return (
    <AppCanvas>
      <div className="mx-auto flex w-full max-w-[110rem] flex-col gap-4 md:gap-5">
        <PageHeader
          className="mb-0"
          title="Monitoramento"
          description="Caminhões e viagens agora"
          actions={
            <div className="flex items-center gap-2">
              <MonitorUpdatedAt
                lastUpdated={monitor.lastUpdated}
                isValidating={monitor.isValidating}
                onRefresh={monitor.refresh}
              />
              {canFreightWrite ? (
                <Button asChild>
                  <Link href="/dashboard/fretes/novo">Novo frete</Link>
                </Button>
              ) : null}
            </div>
          }
        />

        <FleetMonitorCounters
          counts={counts}
          value={filter}
          onChange={setFilter}
          isLoading={monitor.isLoading}
        />
        <p className="sr-only" aria-live="polite">
          {monitor.isLoading
            ? ""
            : `${counts.emViagem} em viagem, ${counts.parados} parados, ${counts.atencao} com atenção, ${counts.inativos} inativos, ${counts.total} no total.`}
        </p>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <StatusFilterChips
            value={filter === "todos" ? "all" : filter}
            onChange={(v) => setFilter(v === "all" ? "todos" : v)}
            chips={MONITOR_FILTERS.map((f) => ({
              value: f === "todos" ? ("all" as const) : f,
              label: MONITOR_FILTER_LABELS[f],
              dotClassName: FILTER_TONE[f] ? statusDotClass(FILTER_TONE[f]) : undefined,
            }))}
          />
          <div className="flex flex-col gap-2 sm:flex-row md:w-auto">
            {branches.length > 1 ? (
              <EntityFilterSelect
                value={branch}
                onValueChange={setBranch}
                items={branches.map((b) => ({ id: b.id, label: b.name }))}
                allLabel="Todas as filiais"
                className="sm:w-48"
              />
            ) : null}
            <ListSearchField
              value={search}
              onChange={setSearch}
              placeholder="Buscar placa ou motorista"
              debounceMs={150}
              className="sm:w-72"
            />
          </div>
        </div>

        {monitor.detailsUnavailable && !monitor.error ? (
          <p role="status" className="text-xs text-muted-foreground">
            Detalhes das viagens indisponíveis no momento; os caminhões aparecem com o status do sistema.
          </p>
        ) : null}
        {monitor.totalTrucks > monitor.items.length || monitor.freightsTruncated || monitor.driversTruncated ? (
          <p role="status" className="text-xs text-muted-foreground">
            Mostrando {monitor.items.length} de {monitor.totalTrucks} caminhões
            {monitor.freightsTruncated || monitor.driversTruncated
              ? ` (lista incompleta: ${[
                  monitor.freightsTruncated ? "fretes ativos" : null,
                  monitor.driversTruncated ? "motoristas" : null,
                ]
                  .filter(Boolean)
                  .join(" e ")})`
              : ""}
            .
          </p>
        ) : null}

        {monitor.isLoading ? (
          <FleetMonitorGridSkeleton />
        ) : monitor.error ? (
          <QueryErrorState
            description={
              monitor.error instanceof Error ? monitor.error.message : "Falha ao carregar a frota."
            }
            onRetry={monitor.refresh}
          />
        ) : (
          <FleetMonitorGrid
            items={visible}
            hasTrucks={monitor.items.length > 0}
            onShowAll={() => {
              setSearch("")
              setFilter("todos")
            }}
            onCreateTruck={canFleetWrite ? () => router.push("/dashboard/frota/novo") : undefined}
          />
        )}

        <FleetMapSlot items={visible} />

        {canFinance ? (
          <div className="flex justify-end">
            <Button asChild variant="link" size="sm" className="text-muted-foreground">
              <Link href="/dashboard/financeiro">
                Ver financeiro
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        ) : null}
      </div>
    </AppCanvas>
  )
}
