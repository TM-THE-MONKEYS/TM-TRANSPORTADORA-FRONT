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
import type { Driver, FreightOrder, FreightStatus } from "@/types"

const EMPTY_FREIGHTS: FreightOrder[] = []
const EMPTY_DRIVERS: Driver[] = []

/** Limite do back por página (trucks, drivers, freights). */
const PAGE_SIZE = 100

export const MONITOR_SWR: SWRConfiguration = {
  refreshInterval: 60_000,
  revalidateOnFocus: true,
  keepPreviousData: true,
}

/** Fretes que podem estar ligados a um caminhão agora (um status por chamada no back). */
const ACTIVE_FREIGHT_STATUSES: FreightStatus[] = ["em_coleta", "em_transporte", "confirmado"]

/**
 * Chaves SWR do Monitoramento. O Início usa as mesmas (e os mesmos fetchers):
 * ir da Home ao Monitoramento não refaz a requisição.
 */
export const MONITOR_KEYS = {
  trucks: "monitor-trucks",
  freights: "monitor-freights",
  drivers: "monitor-drivers",
  alerts: "monitor-maintenance-alerts",
} as const

export async function listActiveFreights(): Promise<{ items: FreightOrder[]; truncated: boolean }> {
  const pages = await Promise.all(
    ACTIVE_FREIGHT_STATUSES.map((status) => listFreights(1, PAGE_SIZE, { status })),
  )
  return {
    items: pages.flatMap((p) => p.items),
    truncated: pages.some((p) => (p.total ?? 0) > p.items.length),
  }
}

export const fetchMaintenanceAlerts = () => getMaintenanceAlerts(ATTENTION_WINDOW_DAYS)

export type FleetMonitorData = {
  items: MonitorTruck[]
  /** Fretes ativos (confirmado, em coleta, em transporte). */
  freights: FreightOrder[]
  drivers: Driver[]
  counts: ReturnType<typeof countMonitor>
  /** Total de caminhões no back (para avisar "mostrando 100 de N"). */
  totalTrucks: number
  isLoading: boolean
  error: unknown
  /**
   * Fretes, motoristas ou alertas ainda na primeira carga: contagens e
   * pendências ainda não são confiáveis.
   */
  detailsLoading: boolean
  /** Fretes, motoristas ou alertas falharam: caminhões aparecem só com o status do back. */
  detailsUnavailable: boolean
  freightsTruncated: boolean
  /** Mais motoristas do que uma página (100): CNHs fora da lista não aparecem. */
  driversTruncated: boolean
  isValidating: boolean
  lastUpdated: Date | null
  refresh: () => void
}

export function useFleetMonitor(): FleetMonitorData {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const markUpdated = useCallback(() => setLastUpdated(new Date()), [])

  const trucks = useSWR(MONITOR_KEYS.trucks, () => listTrucks(1, PAGE_SIZE), {
    ...MONITOR_SWR,
    onSuccess: markUpdated,
  })
  const freights = useSWR(MONITOR_KEYS.freights, listActiveFreights, MONITOR_SWR)
  const drivers = useSWR(MONITOR_KEYS.drivers, () => listDrivers(1, PAGE_SIZE), MONITOR_SWR)
  const alerts = useSWR(MONITOR_KEYS.alerts, fetchMaintenanceAlerts, MONITOR_SWR)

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
    freights: freights.data?.items ?? EMPTY_FREIGHTS,
    drivers: drivers.data?.items ?? EMPTY_DRIVERS,
    counts,
    totalTrucks: trucks.data?.total ?? items.length,
    isLoading: !trucks.data && !trucks.error,
    error: trucks.data ? undefined : trucks.error,
    detailsLoading: [freights, drivers, alerts].some((r) => !r.data && !r.error),
    detailsUnavailable: Boolean(freights.error || drivers.error || alerts.error),
    freightsTruncated: freights.data?.truncated ?? false,
    driversTruncated: drivers.data ? (drivers.data.total ?? 0) > drivers.data.items.length : false,
    isValidating: trucks.isValidating || freights.isValidating,
    lastUpdated,
    refresh,
  }
}
