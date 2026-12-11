/**
 * Contagens de fretes do Início (operador e admin). Puro.
 *
 * O ListItem de `/freights` traz `km_inicial`, `driver_id` e `deadline_at`
 * (`YYYY-MM-DD`, dia civil de São Paulo, ou `null`), comparado com o "hoje"
 * de São Paulo (`./day`). Se a chave faltar (back antigo), "entregas hoje" e
 * "atrasados" ficam `null` (desconhecido) em vez de 0.
 */
import { isFreightInTransit, isTripStarted, needsTripStart } from "@/lib/freight/active-trip"
import type { FreightOrder } from "@/types"
import { daysUntil } from "./day"

const ACTIVE = new Set(["confirmado", "em_coleta", "em_transporte"])

export function isActiveFreight(f: Pick<FreightOrder, "status">): boolean {
  return ACTIVE.has(f.status)
}

/** A lista trouxe o campo de prazo (mesmo que vazio em algum frete)? */
export function hasDeadlineData(freights: Pick<FreightOrder, "deadline_at">[]): boolean {
  return freights.some((f) => f.deadline_at !== undefined)
}

export function isDueToday(f: Pick<FreightOrder, "deadline_at" | "status">, now: Date): boolean {
  return isActiveFreight(f) && daysUntil(f.deadline_at, now) === 0
}

export function isLate(f: Pick<FreightOrder, "deadline_at" | "status">, now: Date): boolean {
  const d = daysUntil(f.deadline_at, now)
  return isActiveFreight(f) && d != null && d < 0
}

/** Confirmado e sem motorista: precisa de alguém atribuído antes de sair. */
export function isMissingDriver(f: Pick<FreightOrder, "status" | "driver_id">): boolean {
  return f.status === "confirmado" && !f.driver_id
}

/** Motorista atribuído, mas a viagem não começou (sem KM inicial). */
export function isAssignedNotStarted(
  f: Pick<FreightOrder, "status" | "driver_id" | "km_inicial">,
): boolean {
  return Boolean(f.driver_id) && needsTripStart(f)
}

export interface FreightCounts {
  ativos: number
  emAndamento: number
  naoIniciadas: number
  semMotorista: number
  /** `null` = a lista não traz prazo. */
  entregasHoje: number | null
  atrasados: number | null
}

export function countFreights(freights: FreightOrder[], now: Date): FreightCounts {
  const active = freights.filter(isActiveFreight)
  const withDeadline = hasDeadlineData(active)
  return {
    ativos: active.length,
    emAndamento: active.filter((f) => isFreightInTransit(f.status) && isTripStarted(f)).length,
    naoIniciadas: active.filter(isAssignedNotStarted).length,
    semMotorista: active.filter(isMissingDriver).length,
    entregasHoje: withDeadline ? active.filter((f) => isDueToday(f, now)).length : null,
    atrasados: withDeadline ? active.filter((f) => isLate(f, now)).length : null,
  }
}
