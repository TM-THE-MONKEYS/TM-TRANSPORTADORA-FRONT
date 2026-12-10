/**
 * Bloco "Precisa de você": monta, prioriza e corta as pendências por papel.
 * Puro; cada item tem destino (href) e texto que diz o problema sem depender
 * da cor.
 */
import { getCnhFlag, type MonitorTruck } from "@/lib/fleet/monitor-status"
import { formatFreightRouteShort } from "@/lib/freight/route-label"
import type { StatusTone } from "@/lib/ui/status-colors"
import type { Driver, FinanceEntry, FreightOrder, Maintenance } from "@/types"
import { daysUntil, shortDayMonth } from "./day"
import { isActiveFreight, isAssignedNotStarted, isLate, isMissingDriver } from "./freights"

export type PendingKind =
  | "trip_not_started"
  | "cnh_expired"
  | "maintenance_due"
  | "no_driver"
  | "late"
  | "cnh_expiring"
  | "maintenance_soon"
  | "finance_overdue"
  | "finance_due"

export interface PendingItem {
  id: string
  kind: PendingKind
  tone: StatusTone
  title: string
  detail?: string
  href: string
  actionLabel: string
  /** `YYYY-MM-DD` para desempate (mais urgente primeiro). */
  date?: string | null
}

/** Quantas pendências aparecem antes do "Ver todas". */
export const PENDING_LIMIT = 5
/** Manutenção a até N dias (ou vencida) é urgente; até 30 é "em breve". */
export const MAINTENANCE_URGENT_DAYS = 7
export const MAINTENANCE_WINDOW_DAYS = 30
/** Lançamento a vencer em até N dias entra na lista do financeiro. */
export const FINANCE_DUE_DAYS = 7

export const ADMIN_ORDER: PendingKind[] = [
  "trip_not_started",
  "cnh_expired",
  "maintenance_due",
  "no_driver",
  "cnh_expiring",
  "maintenance_soon",
]

export const OPS_ORDER: PendingKind[] = [
  "no_driver",
  "late",
  "trip_not_started",
  "maintenance_due",
  "maintenance_soon",
]

export const FINANCE_ORDER: PendingKind[] = ["finance_overdue", "finance_due"]

/** Ordena pela prioridade do papel; empate pela data (sem data por último), depois pelo título. */
export function rankPending(items: PendingItem[], order: PendingKind[]): PendingItem[] {
  const rank = (k: PendingKind) => {
    const i = order.indexOf(k)
    return i === -1 ? order.length : i
  }
  return [...items].sort((a, b) => {
    const r = rank(a.kind) - rank(b.kind)
    if (r !== 0) return r
    const da = a.date ?? "9999-99-99"
    const db = b.date ?? "9999-99-99"
    if (da !== db) return da < db ? -1 : 1
    return a.title.localeCompare(b.title, "pt-BR")
  })
}

/** Corta em `limit` e diz quantas ficaram de fora (para "Ver todas (N)"). */
export function limitPending(items: PendingItem[], limit = PENDING_LIMIT) {
  return {
    visible: items.slice(0, limit),
    total: items.length,
    hidden: Math.max(0, items.length - limit),
  }
}

function maintenanceItem(
  m: { id: string; date?: string | null; detail?: string },
  now: Date,
  label: string,
): PendingItem | null {
  const days = daysUntil(m.date, now)
  if (days != null && days > MAINTENANCE_WINDOW_DAYS) return null
  const urgent = days == null || days <= MAINTENANCE_URGENT_DAYS
  const overdue = days != null && days < 0
  const when =
    days == null
      ? "sem data"
      : overdue
        ? `vencida desde ${shortDayMonth(m.date)}`
        : days === 0
          ? "hoje"
          : `em ${shortDayMonth(m.date)}`
  return {
    id: `maint:${m.id}`,
    kind: urgent ? "maintenance_due" : "maintenance_soon",
    tone: overdue ? "danger" : "warning",
    title: `${label} · manutenção ${when}`,
    detail: m.detail,
    href: "/dashboard/manutencao",
    actionLabel: "Abrir",
    date: m.date ?? null,
  }
}

function cnhItem(driver: Pick<Driver, "id" | "name" | "cnh_expires_at" | "status">, now: Date): PendingItem | null {
  if (driver.status === "inativo") return null
  const flag = getCnhFlag(driver.cnh_expires_at, now)
  if (!flag || flag.kind === "manutencao") return null
  const expired = flag.kind === "cnh_vencida"
  return {
    id: `cnh:${driver.id}`,
    kind: expired ? "cnh_expired" : "cnh_expiring",
    tone: expired ? "danger" : "warning",
    title: expired
      ? `CNH de ${driver.name} venceu em ${shortDayMonth(flag.date)}`
      : `CNH de ${driver.name} vence em ${shortDayMonth(flag.date)}`,
    detail: expired ? "Não pode dirigir até renovar" : undefined,
    href: `/dashboard/motoristas/${driver.id}`,
    actionLabel: "Abrir",
    date: flag.date,
  }
}

function noDriverItem(f: FreightOrder): PendingItem {
  return {
    id: `nodriver:${f.id}`,
    kind: "no_driver",
    tone: "warning",
    title: `${f.code} sem motorista`,
    detail: formatFreightRouteShort(f),
    href: `/dashboard/fretes/${f.id}`,
    actionLabel: "Atribuir",
    date: f.deadline_at ?? null,
  }
}

/** `detail` padrão: código + motorista (admin, título com a placa). */
function notStartedItem(f: FreightOrder, prefix: string, detail?: string): PendingItem {
  return {
    id: `notstarted:${f.id}`,
    kind: "trip_not_started",
    tone: "warning",
    title: `${prefix} · viagem não iniciada`,
    detail,
    href: `/dashboard/fretes/${f.id}`,
    actionLabel: "Ver",
    date: f.deadline_at ?? null,
  }
}

/** Admin: viagens não iniciadas, CNH, manutenção e fretes sem motorista. */
export function adminPendingItems(input: {
  trucks: MonitorTruck[]
  freights: FreightOrder[]
  drivers: Driver[]
  now: Date
}): PendingItem[] {
  const { trucks, freights, drivers, now } = input
  const items: PendingItem[] = []
  const seen = new Set<string>()
  const push = (item: PendingItem | null) => {
    if (!item || seen.has(item.id)) return
    seen.add(item.id)
    items.push(item)
  }

  for (const t of trucks) {
    if (t.state === "aguardando_inicio" && t.freight) {
      push(notStartedItem(t.freight, t.truck.plate, [t.freight.code, t.driverName].filter(Boolean).join(" · ")))
    }
    for (const flag of t.flags) {
      if (flag.kind !== "manutencao") continue
      push(maintenanceItem({ id: t.truck.id, date: flag.date, detail: t.driverName }, now, t.truck.plate))
    }
  }
  for (const d of drivers) push(cnhItem(d, now))
  for (const f of freights) if (isMissingDriver(f)) push(noDriverItem(f))

  return rankPending(items, ADMIN_ORDER)
}

/** Operador: sem motorista, atrasados, não iniciadas e manutenção próxima. */
export function opsPendingItems(input: {
  freights: FreightOrder[]
  alerts: Maintenance[]
  now: Date
}): PendingItem[] {
  const { freights, alerts, now } = input
  const items: PendingItem[] = []
  for (const f of freights) {
    if (!isActiveFreight(f)) continue
    if (isMissingDriver(f)) items.push(noDriverItem(f))
    else if (isLate(f, now)) {
      items.push({
        id: `late:${f.id}`,
        kind: "late",
        tone: "danger",
        title: `${f.code} atrasado desde ${shortDayMonth(f.deadline_at)}`,
        detail: formatFreightRouteShort(f),
        href: `/dashboard/fretes/${f.id}`,
        actionLabel: "Ver",
        date: f.deadline_at ?? null,
      })
    } else if (isAssignedNotStarted(f)) items.push(notStartedItem(f, f.code, formatFreightRouteShort(f)))
  }
  for (const m of alerts) {
    if (m.status === "concluida" || m.status === "cancelada") continue
    const label = m.descricao?.trim() || (m.tipo === "corretiva" ? "Corretiva" : "Preventiva")
    const item = maintenanceItem({ id: m.id, date: m.data_agendada, detail: m.oficina }, now, label)
    if (item) items.push(item)
  }
  return rankPending(items, OPS_ORDER)
}

function isOpenFinance(e: Pick<FinanceEntry, "status">): boolean {
  return e.status === "pendente" || e.status === "vencido"
}

/** Financeiro: lançamentos vencidos e a vencer em até 7 dias. */
export function financePendingItems(input: {
  entries: FinanceEntry[]
  now: Date
  money: (v: number) => string
}): PendingItem[] {
  const { entries, now, money } = input
  const items: PendingItem[] = []
  for (const e of entries) {
    if (!isOpenFinance(e)) continue
    const days = daysUntil(e.data_vencimento, now)
    const overdue = e.status === "vencido" || (days != null && days < 0)
    if (!overdue && (days == null || days > FINANCE_DUE_DAYS)) continue
    const kindLabel = e.tipo === "receita" ? "A receber" : "A pagar"
    const when = overdue
      ? e.data_vencimento
        ? `venceu ${shortDayMonth(e.data_vencimento)}`
        : "vencido"
      : days === 0
        ? "vence hoje"
        : `vence ${shortDayMonth(e.data_vencimento)}`
    items.push({
      id: `fin:${e.id}`,
      kind: overdue ? "finance_overdue" : "finance_due",
      tone: overdue ? "danger" : "warning",
      title: e.descricao?.trim() || e.categoria,
      detail: `${kindLabel} · ${money(e.valor)} · ${when}`,
      href: "/dashboard/financeiro",
      actionLabel: overdue ? "Resolver" : "Abrir",
      date: e.data_vencimento ?? null,
    })
  }
  return rankPending(items, FINANCE_ORDER)
}

/** Totais do bloco "Hoje" do financeiro a partir dos mesmos lançamentos. */
export function financeTotals(entries: FinanceEntry[], now: Date, saldoMes: number) {
  let aReceber7d = 0
  let aPagar7d = 0
  let vencidosCount = 0
  let vencidosValor = 0
  for (const e of entries) {
    if (!isOpenFinance(e)) continue
    const days = daysUntil(e.data_vencimento, now)
    const overdue = e.status === "vencido" || (days != null && days < 0)
    if (overdue) {
      vencidosCount++
      vencidosValor += e.valor
      continue
    }
    if (days == null || days > FINANCE_DUE_DAYS) continue
    if (e.tipo === "receita") aReceber7d += e.valor
    else aPagar7d += e.valor
  }
  return { aReceber7d, aPagar7d, vencidosCount, vencidosValor, saldoMes }
}

/** Para onde vai o "Ver todas (N)". */
export const PENDING_SEE_ALL: Record<"admin" | "ops" | "finance", string> = {
  admin: "/dashboard?estado=atencao",
  ops: "/dashboard/fretes",
  finance: "/dashboard/financeiro",
}
