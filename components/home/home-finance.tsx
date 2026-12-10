"use client"

import { useMemo } from "react"
import { useHomeFinance } from "@/hooks/use-home-finance"
import { financePhrase } from "@/lib/home/greeting"
import { incompleteReason } from "@/lib/home/incomplete"
import { PENDING_SEE_ALL } from "@/lib/home/pending-items"
import type { QuickAction } from "@/lib/home/quick-actions"
import { financeTodayStats } from "@/lib/home/today-stats"
import { HomeGreeting } from "./home-greeting"
import { HomeLayout } from "./home-layout"
import { NeedsYouList } from "./needs-you-list"
import { QuickActions } from "./quick-actions"
import { TodayStats } from "./today-stats"

type GreetingProps = { title: string; dateLabel: string; roleLabel: string }

/** Início do financeiro: a receber/pagar em 7 dias, vencidos e saldo do mês. */
export function FinanceHome({ greeting, actions }: { greeting: GreetingProps; actions: QuickAction[] }) {
  const fin = useHomeFinance()
  const d = fin.data

  const stats = useMemo(() => {
    if (!d) return []
    const tiles = financeTodayStats(d.totals, fin.money)
    // Fluxo de caixa falhou: saldo vira "—" em vez de um R$ 0 falso.
    return d.saldoKnown
      ? tiles
      : tiles.map((t) => (t.key === "saldo" ? { ...t, value: "—", tone: "neutral" as const, hint: "Indisponível" } : t))
  }, [d, fin.money])

  return (
    <HomeLayout
      greeting={
        <HomeGreeting
          {...greeting}
          phrase={
            fin.isLoading
              ? null
              : fin.error || !d
                ? "Não foi possível ler os lançamentos agora."
                : financePhrase(d.totals.aReceber7d, fin.money)
          }
        />
      }
      today={
        <TodayStats
          stats={stats}
          isLoading={fin.isLoading}
          error={fin.error}
          onRetry={fin.retry}
          note={d?.truncated ? "Há mais de 100 lançamentos em aberto (pendentes ou vencidos) no período; os números podem estar incompletos." : null}
        />
      }
      main={
        <NeedsYouList
          items={d?.pending ?? []}
          seeAllHref={PENDING_SEE_ALL.finance}
          isLoading={fin.isLoading}
          error={fin.error}
          incomplete={incompleteReason({ unavailable: false, truncated: Boolean(d?.truncated) })}
          onRetry={fin.retry}
        />
      }
      side={<QuickActions actions={actions} />}
    />
  )
}
