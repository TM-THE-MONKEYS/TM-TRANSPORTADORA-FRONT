"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import useSWR, { type SWRConfiguration } from "swr"
import { listDrivers } from "@/lib/api/services/drivers"
import { listFreights } from "@/lib/api/services/freight"
import { listTrucks } from "@/lib/api/services/fleet"
import { getMaintenanceAlerts } from "@/lib/api/services/maintenance"
import {
  ATTENTION_WINDOW_DAYS,
  buildMonitorTrucks,
  compareMonitorTrucks,
  countMonitor,
  type MonitorTruck,
} from "@/lib/fleet/monitor-status"
import type { FreightOrder, FreightStatus } from "@/types"

/** Limite do back por página (trucks, drivers, freights). */
const PAGE_SIZE = 100

const MONITOR_SWR: SWRConfiguration = {
  refreshInterval: 60_000,
  revalidateOnFocus: true,
  keepPreviousData: true,
}

/** Fretes que podem estar ligados a um caminhão agora (um status por chamada no back). */
const ACTIVE_FREIGHT_STATUSES: FreightStatus[] = ["em_coleta", "em_transporte", "confirmado"]

async function listActiveFreights(): Promise<{ items: FreightOrder[]; truncated: boolean }> {
  const pages = await Promise.all(
    ACTIVE_FREIGHT_STATUSES.map((status) => listFreights(1, PAGE_SIZE, { status })),
  )
  return {
    items: pages.flatMap((p) => p.items),
    truncated: pages.some((p) => (p.total ?? 0) > p.items.length),
  }
}

export type FleetMonitorData = {
  items: MonitorTruck[]
  counts: ReturnType<typeof countMonitor>
  /** Total de caminhões no back (para avisar "mostrando 100 de N"). */
  totalTrucks: number
  isLoading: boolean
  error: unknown
  /** Fretes, motoristas ou alertas falharam: caminhões aparecem só com o status do back. */
  detailsUnavailable: boolean
  freightsTruncated: boolean
  isValidating: boolean
  lastUpdated: Date | null
  refresh: () => void
}

export function useFleetMonitor(): FleetMonitorData {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const markUpdated = useCallback(() => setLastUpdated(new Date()), [])

  const trucks = useSWR("monitor-trucks", () => listTrucks(1, PAGE_SIZE), {
    ...MONITOR_SWR,
    onSuccess: markUpdated,
  })
  const freights = useSWR("monitor-freights", listActiveFreights, MONITOR_SWR)
  const drivers = useSWR("monitor-drivers", () => listDrivers(1, PAGE_SIZE), MONITOR_SWR)
  const alerts = useSWR(
    "monitor-maintenance-alerts",
    () => getMaintenanceAlerts(ATTENTION_WINDOW_DAYS),
    MONITOR_SWR,
  )

  const items = useMemo(() => {
    if (!trucks.data) return []
    return buildMonitorTrucks({
      trucks: trucks.data.items,
      freights: freights.data?.items ?? [],
      drivers: drivers.data?.items ?? [],
      alerts: alerts.data ?? [],
      now: new Date(),
    }).sort(compareMonitorTrucks)
  }, [trucks.data, freights.data, drivers.data, alerts.data])

  const counts = useMemo(() => countMonitor(items), [items])

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !freights.data) return
    const missing = items.filter((i) => i.freightMissing).map((i) => i.truck.plate)
    if (missing.length > 0) {
      // A verdade é do back: não "corrige" no front, só avisa em dev.
      console.warn("[monitoramento] em viagem sem frete localizado na lista:", missing)
    }
  }, [items, freights.data])

  const { mutate: mutateTrucks } = trucks
  const { mutate: mutateFreights } = freights
  const { mutate: mutateDrivers } = drivers
  const { mutate: mutateAlerts } = alerts
  const refresh = useCallback(() => {
    void mutateTrucks()
    void mutateFreights()
    void mutateDrivers()
    void mutateAlerts()
  }, [mutateTrucks, mutateFreights, mutateDrivers, mutateAlerts])

  return {
    items,
    counts,
    totalTrucks: trucks.data?.total ?? items.length,
    isLoading: !trucks.data && !trucks.error,
    error: trucks.data ? undefined : trucks.error,
    detailsUnavailable: Boolean(freights.error || drivers.error || alerts.error),
    freightsTruncated: freights.data?.truncated ?? false,
    isValidating: trucks.isValidating || freights.isValidating,
    lastUpdated,
    refresh,
  }
}
