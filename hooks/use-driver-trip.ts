"use client"

import { useMemo } from "react"
import useSWR from "swr"
import { listFreights } from "@/lib/api/services/freight"
import { pickDriverTrip } from "@/lib/home/driver-trip"
import type { FreightOrder, FreightStatus } from "@/types"

const ACTIVE: FreightStatus[] = ["em_transporte", "em_coleta", "confirmado"]

async function listDriverActiveFreights(driverId: string): Promise<FreightOrder[]> {
  // Uma chamada por status (como o Monitoramento); o back já escopa o motorista.
  const pages = await Promise.all(ACTIVE.map((status) => listFreights(1, 50, { driverId, status })))
  return pages.flatMap((p) => p.items)
}

/**
 * Viagem do motorista no Início. Sem `/drivers` nem `/trucks` (403 para o papel):
 * o vínculo vem de `user.driver_id`.
 */
export function useDriverTrip(driverId: string | null | undefined) {
  const swr = useSWR(
    driverId ? ["home-driver-freights", driverId] : null,
    () => listDriverActiveFreights(driverId!),
    { refreshInterval: 60_000, revalidateOnFocus: true, keepPreviousData: true },
  )
  const trip = useMemo(() => pickDriverTrip(swr.data ?? []), [swr.data])
  return {
    ...trip,
    isLoading: Boolean(driverId) && !swr.data && !swr.error,
    error: swr.data ? undefined : swr.error,
    retry: () => void swr.mutate(),
    mutate: swr.mutate,
  }
}
