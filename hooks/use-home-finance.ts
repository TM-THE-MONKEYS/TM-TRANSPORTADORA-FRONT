"use client"

import { useMemo } from "react"
import useSWR from "swr"
import { getCashFlow, listFinanceEntriesByDueDate } from "@/lib/api/services/finance"
import { currentCompetencia } from "@/lib/format/dates"
import { ymdFromToday } from "@/lib/home/day"
import { FINANCE_DUE_DAYS, financePendingItems, financeTotals } from "@/lib/home/pending-items"
import { formatMoneyShort } from "@/lib/home/today-stats"
import { formatBRL } from "@/lib/format/currency"

/** Quantos dias para trás buscar vencidos (uma página de 100 por status em aberto). */
export const OVERDUE_LOOKBACK_DAYS = 90

const HOME_FINANCE_SWR = { refreshInterval: 120_000, revalidateOnFocus: true, keepPreviousData: true }

/**
 * Início do financeiro: fluxo de caixa da competência atual (saldo) +
 * lançamentos em aberto (pendente e vencido) com vencimento de 90 dias atrás
 * até daqui a 7 dias. Pagos e cancelados não vêm: não ocupam as 100 vagas.
 */
export function useHomeFinance() {
  const now = new Date()
  const competencia = currentCompetencia(now)
  const from = ymdFromToday(now, -OVERDUE_LOOKBACK_DAYS)
  const to = ymdFromToday(now, FINANCE_DUE_DAYS)

  const cash = useSWR(
    ["home-cash-flow", competencia.mes, competencia.ano],
    () => getCashFlow(competencia),
    HOME_FINANCE_SWR,
  )
  const due = useSWR(
    ["home-finance-due-open", from, to],
    () => listFinanceEntriesByDueDate(from, to),
    HOME_FINANCE_SWR,
  )

  const data = useMemo(() => {
    if (!due.data) return null
    const today = new Date()
    const entries = due.data.items
    return {
      totals: financeTotals(entries, today, cash.data?.saldo ?? 0),
      saldoKnown: cash.data != null,
      pending: financePendingItems({ entries, now: today, money: formatBRL }),
      truncated: (due.data.total ?? 0) > entries.length,
    }
  }, [due.data, cash.data])

  return {
    data,
    money: formatMoneyShort,
    isLoading: !due.data && !due.error,
    error: due.data ? undefined : due.error,
    cashUnavailable: Boolean(cash.error),
    retry: () => {
      void due.mutate()
      void cash.mutate()
    },
  }
}
