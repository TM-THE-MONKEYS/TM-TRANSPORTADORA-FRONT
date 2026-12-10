/**
 * Regra única do Monitoramento (`/dashboard`): estado de cada caminhão,
 * selos de atenção, filtros, contadores e ordenação. Puro (sem React/SWR).
 *
 * Verdade do estado "em viagem" é o back (`truck.status`, sincronizado por
 * `_sync_truck_status`). O front só cruza com a lista de fretes para mostrar
 * qual viagem é e se há viagem atribuída mas não iniciada.
 */
import {
  isFreightInTransit,
  isTripStarted,
  needsTripStart,
} from "@/lib/freight/active-trip"
import type { Driver, FreightOrder, Maintenance, Truck } from "@/types"

export type MonitorState =
  | "em_viagem"
  | "aguardando_inicio"
  | "parado"
  | "manutencao"
  | "inativo"

export type MonitorFilter = "todos" | "em_viagem" | "parados" | "atencao"

export const MONITOR_FILTERS: MonitorFilter[] = ["todos", "em_viagem", "parados", "atencao"]

export const MONITOR_STATE_LABELS: Record<MonitorState, string> = {
  em_viagem: "Em viagem",
  aguardando_inicio: "Viagem atribuída, não iniciada",
  parado: "Parado",
  manutencao: "Em manutenção",
  inativo: "Inativo",
}

export const MONITOR_FILTER_LABELS: Record<MonitorFilter, string> = {
  todos: "Todos",
  em_viagem: "Em viagem",
  parados: "Parados",
  atencao: "Atenção",
}

/** Janela (dias) para selos de CNH e manutenção. */
export const ATTENTION_WINDOW_DAYS = 30

export type AttentionFlag =
  | { kind: "manutencao"; date?: string }
  | { kind: "cnh_vencida"; date: string }
  | { kind: "cnh_vencendo"; date: string }

export interface MonitorTruck {
  truck: Truck
  state: MonitorState
  /** Frete em curso (em viagem) ou atribuído e não iniciado. */
  freight?: FreightOrder
  /** Back diz "em viagem", mas o frete não veio na lista. */
  freightMissing: boolean
  driverName?: string
  flags: AttentionFlag[]
  /** Etapas 2–4 do mapa (posição ao vivo). Ainda não preenchido. */
  position?: { lat: number; lng: number; at: string }
}

export interface TruckStateResult {
  state: MonitorState
  freight?: FreightOrder
  freightMissing: boolean
}

/**
 * Prioridade: inativo → manutenção → em viagem → aguardando início → parado.
 */
export function getTruckMonitorState(
  truck: Pick<Truck, "id" | "status">,
  freights: FreightOrder[],
): TruckStateResult {
  if (truck.status === "inativo") return { state: "inativo", freightMissing: false }
  if (truck.status === "em_manutencao") return { state: "manutencao", freightMissing: false }

  const ofTruck = freights.filter((f) => f.truck_id === truck.id)

  if (truck.status === "em_viagem") {
    const started = ofTruck.find((f) => isFreightInTransit(f.status) && isTripStarted(f))
    return { state: "em_viagem", freight: started, freightMissing: !started }
  }

  const pending = ofTruck.find((f) => needsTripStart(f))
  if (pending) return { state: "aguardando_inicio", freight: pending, freightMissing: false }

  return { state: "parado", freightMissing: false }
}

/** Dia corrido (inteiro) de uma data `YYYY-MM-DD`, sem fuso. */
function dayNumber(ymd: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd)
  if (!m) return null
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
}

function todayNumber(now: Date): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
}

export function getCnhFlag(
  cnhExpiresAt: string | null | undefined,
  now: Date,
): AttentionFlag | null {
  if (!cnhExpiresAt) return null
  const day = dayNumber(cnhExpiresAt)
  if (day == null) return null
  const today = todayNumber(now)
  if (day < today) return { kind: "cnh_vencida", date: cnhExpiresAt }
  if (day <= today + ATTENTION_WINDOW_DAYS) return { kind: "cnh_vencendo", date: cnhExpiresAt }
  return null
}

export function getMaintenanceFlag(
  truckId: string,
  alerts: Maintenance[],
  now: Date,
): AttentionFlag | null {
  const limit = todayNumber(now) + ATTENTION_WINDOW_DAYS
  const dated = alerts
    .filter((a) => a.truck_id === truckId && a.status !== "concluida" && a.status !== "cancelada")
    .map((a) => ({ date: a.data_agendada, day: a.data_agendada ? dayNumber(a.data_agendada) : null }))
    .filter((a) => a.day == null || a.day <= limit)
    .sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity))
  if (dated.length === 0) return null
  return { kind: "manutencao", date: dated[0].date }
}

export function buildMonitorTrucks(input: {
  trucks: Truck[]
  freights: FreightOrder[]
  drivers: Driver[]
  alerts: Maintenance[]
  now: Date
}): MonitorTruck[] {
  const { trucks, freights, drivers, alerts, now } = input
  const driverById = new Map(drivers.map((d) => [d.id, d]))

  return trucks.map((truck) => {
    const { state, freight, freightMissing } = getTruckMonitorState(truck, freights)
    const driver = freight?.driver_id ? driverById.get(freight.driver_id) : undefined
    const flags: AttentionFlag[] = []
    const maintenance = getMaintenanceFlag(truck.id, alerts, now)
    if (maintenance) flags.push(maintenance)
    const cnh = driver ? getCnhFlag(driver.cnh_expires_at, now) : null
    if (cnh) flags.push(cnh)
    return { truck, state, freight, freightMissing, driverName: driver?.name, flags }
  })
}

/**
 * "Atenção" = card amarelo (viagem atribuída e não iniciada, ou manutenção).
 * Selos de CNH/manutenção são aviso dentro do card e não mudam o estado,
 * para os contadores baterem com as cores: em viagem + parados + atenção + inativos = total.
 */
export function needsAttention(item: Pick<MonitorTruck, "state">): boolean {
  return item.state === "manutencao" || item.state === "aguardando_inicio"
}

export function matchesMonitorFilter(item: MonitorTruck, filter: MonitorFilter): boolean {
  switch (filter) {
    case "em_viagem":
      return item.state === "em_viagem"
    case "parados":
      return item.state === "parado"
    case "atencao":
      return needsAttention(item)
    default:
      return true
  }
}

export function matchesMonitorSearch(item: MonitorTruck, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const plate = item.truck.plate.toLowerCase().replace(/[^a-z0-9]/g, "")
  const qPlate = q.replace(/[^a-z0-9]/g, "")
  if (qPlate && plate.includes(qPlate)) return true
  return (item.driverName ?? "").toLowerCase().includes(q)
}

export function countMonitor(items: MonitorTruck[]) {
  return {
    emViagem: items.filter((i) => i.state === "em_viagem").length,
    parados: items.filter((i) => i.state === "parado").length,
    atencao: items.filter(needsAttention).length,
    inativos: items.filter((i) => i.state === "inativo").length,
    total: items.length,
  }
}

const STATE_ORDER: Record<MonitorState, number> = {
  em_viagem: 0,
  aguardando_inicio: 1,
  parado: 2,
  manutencao: 3,
  inativo: 4,
}

function group(item: MonitorTruck): number {
  if (item.state === "inativo") return 2
  return needsAttention(item) ? 0 : 1
}

/** Atenção (aguardando → manutenção) → em viagem (mais antiga primeiro) → parado → inativo; empate por placa. */
export function compareMonitorTrucks(a: MonitorTruck, b: MonitorTruck): number {
  const g = group(a) - group(b)
  if (g !== 0) return g
  const s = STATE_ORDER[a.state] - STATE_ORDER[b.state]
  if (s !== 0) return s
  if (a.state === "em_viagem") {
    const ta = a.freight?.updated_at ?? ""
    const tb = b.freight?.updated_at ?? ""
    if (ta !== tb) return ta < tb ? -1 : 1
  }
  return a.truck.plate.localeCompare(b.truck.plate, "pt-BR")
}

export function parseMonitorFilter(value: string | null | undefined): MonitorFilter {
  return MONITOR_FILTERS.includes(value as MonitorFilter) ? (value as MonitorFilter) : "todos"
}
