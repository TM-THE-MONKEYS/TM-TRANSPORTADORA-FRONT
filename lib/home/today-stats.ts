/**
 * Bloco "Hoje": 4 números clicáveis por papel. Puro (ícone é uma chave; o
 * componente escolhe o desenho). Número zero perde a cor de alerta: cor só
 * quando há algo a ver, e sempre junto de ícone e texto.
 */
import type { StatusTone } from "@/lib/ui/status-colors"
import type { FreightCounts } from "./freights"

export type StatIcon =
  | "truck"
  | "pause"
  | "alert"
  | "calendar"
  | "package"
  | "clock"
  | "late"
  | "user-x"
  | "wrench"
  | "in"
  | "out"
  | "overdue"
  | "balance"

export interface TodayStat {
  key: string
  label: string
  /** Número (contagem) ou texto já formatado (dinheiro). */
  value: number | string
  tone: StatusTone
  icon: StatIcon
  href: string
  /** Linha curta abaixo do número (opcional). */
  hint?: string
}

function alertTone(value: number, tone: StatusTone): StatusTone {
  return value > 0 ? tone : "neutral"
}

export function adminTodayStats(
  counts: { emViagem: number; parados: number; atencao: number },
  freights: Pick<FreightCounts, "ativos" | "entregasHoje">,
): TodayStat[] {
  const fourth: TodayStat =
    freights.entregasHoje != null
      ? {
          key: "entregas_hoje",
          label: "Entregas hoje",
          value: freights.entregasHoje,
          tone: alertTone(freights.entregasHoje, "info"),
          icon: "calendar",
          href: "/dashboard/fretes",
        }
      : {
          key: "fretes_ativos",
          label: "Fretes ativos",
          value: freights.ativos,
          tone: alertTone(freights.ativos, "info"),
          icon: "package",
          href: "/dashboard/fretes",
        }
  return [
    {
      key: "em_viagem",
      label: "Em viagem",
      value: counts.emViagem,
      tone: alertTone(counts.emViagem, "success"),
      icon: "truck",
      href: "/dashboard?estado=em_viagem",
    },
    {
      key: "parados",
      label: "Parados",
      value: counts.parados,
      tone: alertTone(counts.parados, "danger"),
      icon: "pause",
      href: "/dashboard?estado=parados",
    },
    {
      key: "atencao",
      label: "Atenção",
      value: counts.atencao,
      tone: alertTone(counts.atencao, "warning"),
      icon: "alert",
      href: "/dashboard?estado=atencao",
    },
    fourth,
  ]
}

export function opsTodayStats(c: FreightCounts, maintenanceSoon: number): TodayStat[] {
  const href = "/dashboard/fretes"
  const second: TodayStat =
    c.entregasHoje != null
      ? { key: "entregas_hoje", label: "Entregas hoje", value: c.entregasHoje, tone: alertTone(c.entregasHoje, "info"), icon: "calendar", href }
      : { key: "nao_iniciadas", label: "Não iniciadas", value: c.naoIniciadas, tone: alertTone(c.naoIniciadas, "warning"), icon: "clock", href }
  const third: TodayStat =
    c.atrasados != null
      ? { key: "atrasados", label: "Atrasados", value: c.atrasados, tone: alertTone(c.atrasados, "danger"), icon: "late", href }
      : { key: "manutencao", label: "Manutenção ≤ 30 dias", value: maintenanceSoon, tone: alertTone(maintenanceSoon, "warning"), icon: "wrench", href: "/dashboard/manutencao" }
  return [
    { key: "em_andamento", label: "Em andamento", value: c.emAndamento, tone: alertTone(c.emAndamento, "success"), icon: "truck", href },
    second,
    third,
    { key: "sem_motorista", label: "Sem motorista", value: c.semMotorista, tone: alertTone(c.semMotorista, "warning"), icon: "user-x", href },
  ]
}

export interface FinanceTotals {
  aReceber7d: number
  aPagar7d: number
  vencidosCount: number
  vencidosValor: number
  saldoMes: number
}

export function financeTodayStats(t: FinanceTotals, money: (v: number) => string): TodayStat[] {
  const href = "/dashboard/financeiro"
  return [
    { key: "a_receber", label: "A receber · 7 dias", value: money(t.aReceber7d), tone: t.aReceber7d > 0 ? "success" : "neutral", icon: "in", href },
    { key: "a_pagar", label: "A pagar · 7 dias", value: money(t.aPagar7d), tone: t.aPagar7d > 0 ? "warning" : "neutral", icon: "out", href },
    {
      key: "vencidos",
      label: "Vencidos",
      value: t.vencidosCount,
      tone: alertTone(t.vencidosCount, "danger"),
      icon: "overdue",
      href,
      hint: t.vencidosCount > 0 ? money(t.vencidosValor) : undefined,
    },
    {
      key: "saldo",
      label: "Saldo do mês",
      value: money(t.saldoMes),
      tone: t.saldoMes < 0 ? "danger" : "neutral",
      icon: "balance",
      href,
      hint: t.saldoMes < 0 ? "Negativo" : undefined,
    },
  ]
}

/** Dinheiro curto para caber no tile do celular: "R$ 6.400", "R$ 18,5 mil", "R$ 1,2 mi". */
export function formatMoneyShort(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 10_000) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value)
  }
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value)
}
