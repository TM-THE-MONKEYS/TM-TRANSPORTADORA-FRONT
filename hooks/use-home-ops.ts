"use client"

import { useMemo } from "react"
import useSWR from "swr"
import {
  fetchMaintenanceAlerts,
  listActiveFreights,
  MONITOR_KEYS,
  MONITOR_SWR,
} from "@/hooks/use-fleet-monitor"
import { countFreights } from "@/lib/home/freights"
import { MAINTENANCE_WINDOW_DAYS, opsPendingItems } from "@/lib/home/pending-items"
import { daysUntil } from "@/lib/home/day"

/**
 * Início do operador: fretes ativos (1 chamada por status) + alertas de
 * manutenção. Mesmas chaves do Monitoramento: o cache é compartilhado.
 */
export function useHomeOps() {
  const freights = useSWR(MONITOR_KEYS.freights, listActiveFreights, MONITOR_SWR)
  const alerts = useSWR(MONITOR_KEYS.alerts, fetchMaintenanceAlerts, MONITOR_SWR)

  const data = useMemo(() => {
    if (!freights.data) return null
    const now = new Date()
    const list = freights.data.items
    const alertList = alerts.data ?? []
    const maintenanceSoon = alertList.filter((m) => {
      if (m.status === "concluida" || m.status === "cancelada") return false
      const d = daysUntil(m.data_agendada, now)
      return d == null || d <= MAINTENANCE_WINDOW_DAYS
    }).length
    return {
      counts: countFreights(list, now),
      maintenanceSoon,
      pending: opsPendingItems({ freights: list, alerts: alertList, now }),
      truncated: freights.data.truncated,
    }
  }, [freights.data, alerts.data])

  return {
    data,
    isLoading: !freights.data && !freights.error,
    error: freights.data ? undefined : freights.error,
    /** Alertas ainda na primeira carga: as pendências de manutenção não chegaram. */
    alertsLoading: !alerts.data && !alerts.error,
    alertsUnavailable: Boolean(alerts.error),
    retry: () => {
      void freights.mutate()
      void alerts.mutate()
    },
  }
}
