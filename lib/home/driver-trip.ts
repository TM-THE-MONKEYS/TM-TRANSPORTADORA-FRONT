/**
 * Card "Sua viagem" do motorista: qual frete mostrar e qual ação oferecer.
 * Puro.
 */
import { isFreightInTransit, isTripStarted, needsTripStart } from "@/lib/freight/active-trip"
import type { FreightOrder } from "@/types"
import { isActiveFreight } from "./freights"

export const DRIVER_UPCOMING_LIMIT = 3

function byDeadlineThenCreated(a: FreightOrder, b: FreightOrder): number {
  const da = a.deadline_at ?? "9999-99-99"
  const db = b.deadline_at ?? "9999-99-99"
  if (da !== db) return da < db ? -1 : 1
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0
}

/**
 * Viagem atual = em percurso já iniciada; senão, a próxima a iniciar (prazo
 * mais cedo). "Próximas" = demais fretes ativos, até 3.
 */
export function pickDriverTrip(freights: FreightOrder[]): {
  current: FreightOrder | null
  upcoming: FreightOrder[]
  upcomingTotal: number
} {
  const active = freights.filter(isActiveFreight)
  const running = active
    .filter((f) => isFreightInTransit(f.status) && isTripStarted(f))
    .sort(byDeadlineThenCreated)
  const rest = active.filter((f) => !running.includes(f)).sort((a, b) => {
    // Em percurso sem KM (precisa iniciar) antes de confirmado.
    const ra = isFreightInTransit(a.status) ? 0 : 1
    const rb = isFreightInTransit(b.status) ? 0 : 1
    return ra - rb || byDeadlineThenCreated(a, b)
  })
  const ordered = [...running, ...rest]
  const current = ordered[0] ?? null
  const others = ordered.slice(1)
  return {
    current,
    upcoming: others.slice(0, DRIVER_UPCOMING_LIMIT),
    upcomingTotal: others.length,
  }
}

export type DriverTripAction = "start" | "finish" | "details"

/** Iniciar (sem KM inicial) → registrar chegada (em transporte, sem KM final) → só ver. */
export function driverTripAction(
  f: Pick<FreightOrder, "status" | "km_inicial" | "km_final">,
): DriverTripAction {
  if (needsTripStart(f)) return "start"
  if (f.status === "em_transporte" && isTripStarted(f) && f.km_final == null) return "finish"
  return "details"
}
