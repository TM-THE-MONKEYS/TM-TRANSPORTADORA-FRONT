"use client"

import { useMemo, useState } from "react"
import dynamic from "next/dynamic"
import useSWR from "swr"
import { toast } from "sonner"
import { Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FilterBar } from "@/components/shared/filter-bar"
import { OperationFilters } from "@/components/shared/operation-filters"
import { QueryErrorState } from "@/components/shared/query-error-state"
import { StatusFilterChips } from "@/components/shared/status-filter-chips"
import { FinanceEntriesTable } from "@/components/financeiro/finance-entries-table"
import { FinancePendingFixedList } from "@/components/financeiro/finance-pending-fixed-list"
import {
  getFixedExpenseLaunchStatus,
  launchFixedExpense,
  launchPendingFixedExpenses,
} from "@/lib/api/services/fixed-expenses"
import {
  getCashFlow,
  invalidateFinanceCaches,
  listAllFinanceEntries,
} from "@/lib/api/services/finance"
import { useListFilters } from "@/hooks/use-list-filters"
import { filterFinanceEntries, type FinanceQuickFilter } from "@/lib/finance/entry-filters"
import { formatBRL } from "@/lib/format/currency"
import { formatCompetenciaLabel } from "@/lib/format/dates"
import { SEMANTIC } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"
import type { FinanceEntry } from "@/types"

const FinanceCharts = dynamic(
  () => import("@/components/financeiro/finance-charts").then((m) => m.FinanceCharts),
  {
    ssr: false,
    loading: () => <Skeleton className="h-40 w-full rounded-xl" />,
  },
)

const DEFAULT_PAGE_SIZE = 50

type FinanceFilters = {
  search: string
  quick: FinanceQuickFilter | "all"
  truckId?: string
  driverId?: string
}

const INITIAL_FILTERS: FinanceFilters = {
  search: "",
  quick: "all",
  truckId: undefined,
  driverId: undefined,
}

const QUICK_CHIPS: { value: FinanceQuickFilter | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "despesa", label: "Despesas" },
  { value: "receita", label: "Receitas" },
  { value: "pendente", label: "Pendentes" },
  { value: "pago", label: "Pagos" },
  { value: "vencido", label: "Vencidos" },
]

interface FinanceMonthHubProps {
  competencia: { mes: number; ano: number }
  onShift: (delta: number) => void
  canAdmin?: boolean
  onEditEntry: (entry: FinanceEntry) => void
  onDeleteEntry: (entry: FinanceEntry) => void
  onOpenFixedManager: () => void
  onNewEntry?: () => void
  /** Notifies parent when the driver filter changes — used to pre-populate the payment sheet. */
  onDriverFilterChange?: (driverId: string | undefined) => void
  canGoForward?: boolean
}

export function FinanceMonthHub({
  competencia,
  onShift,
  canAdmin,
  onEditEntry,
  onDeleteEntry,
  onOpenFixedManager,
  onNewEntry,
  onDriverFilterChange,
  canGoForward = true,
}: FinanceMonthHubProps) {
  const [launchingAll, setLaunchingAll] = useState(false)
  const { values, set, clear, activeCount, hasActive, pagination } = useListFilters(
    INITIAL_FILTERS,
    { pageSize: DEFAULT_PAGE_SIZE },
  )
  const { truckId, driverId } = values

  const hasVehicleFilter = Boolean(truckId || driverId)
  const exportLabel = `${competencia.ano}-${String(competencia.mes).padStart(2, "0")}`

  const { data: cashFlow, isLoading: loadingCash, mutate: refreshCash } = useSWR(
    ["cash-flow", competencia.mes, competencia.ano, truckId, driverId],
    () => getCashFlow(competencia, truckId, driverId),
    { keepPreviousData: false },
  )

  const {
    data: allEntries,
    isLoading: loadingEntries,
    error: entriesError,
    mutate: refreshEntries,
  } = useSWR(
    ["finance-entries", competencia.mes, competencia.ano, truckId, driverId],
    () => listAllFinanceEntries(competencia, truckId, driverId),
  )
  const entries = useMemo(() => allEntries ?? [], [allEntries])
  const visibleEntries = useMemo(
    () => filterFinanceEntries(entries, values.quick, values.search),
    [entries, values.quick, values.search],
  )

  const { data: launchStatus, isLoading: loadingLaunch, mutate: refreshLaunch } = useSWR(
    canAdmin ? ["fixed-launch-status", competencia.mes, competencia.ano] : null,
    () => getFixedExpenseLaunchStatus(competencia),
  )

  async function refreshAll() {
    invalidateFinanceCaches()
    await Promise.all([refreshEntries(), refreshCash(), refreshLaunch()])
  }

  async function handleMarkPaid(entry: FinanceEntry) {
    const { updateFinanceEntry } = await import("@/lib/api/services/finance")
    try {
      await updateFinanceEntry(entry.id, { status: "pago" })
      await refreshAll()
      toast.success("Lançamento marcado como pago")
    } catch {
      toast.error("Erro ao atualizar lançamento")
    }
  }

  async function handleLaunchOne(id: string, vencimento?: string) {
    try {
      await launchFixedExpense(id, vencimento)
      await refreshAll()
      toast.success("Despesa fixa lançada")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao lançar")
    }
  }

  async function handleLaunchAll() {
    setLaunchingAll(true)
    try {
      const result = await launchPendingFixedExpenses(competencia)
      await refreshAll()
      toast.success(
        `${result.launched_count} lançado(s), ${result.skipped_count} ignorado(s)`,
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao lançar pendentes")
    } finally {
      setLaunchingAll(false)
    }
  }

  function handleFilterChange(patch: Partial<FinanceFilters>) {
    set(patch)
    if ("driverId" in patch) onDriverFilterChange?.(patch.driverId)
  }

  function handleClear() {
    clear()
    onDriverFilterChange?.(undefined)
  }

  const receitas = cashFlow?.total_receitas ?? 0
  const despesas = cashFlow?.total_despesas ?? 0
  const saldo = cashFlow?.saldo ?? 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold capitalize">
            {formatCompetenciaLabel(competencia.mes, competencia.ano)}
          </h2>
          <p className="text-sm text-muted-foreground">
            Gastos da viagem entram pelo frete e aparecem aqui automaticamente. Use lançamentos
            manuais para overhead e ajustes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAdmin && (
            <Button variant="outline" size="sm" onClick={onOpenFixedManager}>
              <Settings2 className="h-4 w-4" />
              Gastos fixos
            </Button>
          )}
        </div>
      </div>

      <FilterBar
        competencia={{ ...competencia, onShift, nextDisabled: !canGoForward }}
        search={{
          value: values.search,
          onChange: (search) => handleFilterChange({ search }),
          placeholder: "Buscar descrição ou categoria...",
        }}
        activeCount={activeCount}
        onClear={handleClear}
        chips={
          <StatusFilterChips
            value={values.quick}
            onChange={(quick) => handleFilterChange({ quick })}
            chips={QUICK_CHIPS}
          />
        }
      >
        <OperationFilters
          show={["driverId", "truckId"]}
          values={values}
          onChange={handleFilterChange}
        />
      </FilterBar>

      {/* Cash-flow strip */}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 rounded-lg border bg-muted/20 px-4 py-3 text-sm">
        {loadingCash ? (
          <Skeleton className="h-5 w-64" />
        ) : (
          <>
            <span>
              Receitas{" "}
              <strong className={cn("tabular-nums", SEMANTIC.positive)}>
                {formatBRL(receitas)}
              </strong>
            </span>
            <span className="text-muted-foreground">·</span>
            <span>
              Despesas{" "}
              <strong className={cn("tabular-nums", SEMANTIC.negative)}>
                {formatBRL(despesas)}
              </strong>
            </span>
            <span className="text-muted-foreground">·</span>
            <span>
              Saldo{" "}
              <strong
                className={cn(
                  "tabular-nums",
                  saldo >= 0 ? SEMANTIC.positive : SEMANTIC.negative,
                )}
              >
                {formatBRL(saldo)}
              </strong>
            </span>
            {hasVehicleFilter && (
              <span className="ml-auto text-xs text-muted-foreground">
                Apenas lançamentos vinculados a frete
              </span>
            )}
          </>
        )}
      </div>

      {canAdmin && (
        <FinancePendingFixedList
          items={launchStatus ?? []}
          loading={loadingLaunch}
          launching={launchingAll}
          onLaunchOne={handleLaunchOne}
          onLaunchAll={handleLaunchAll}
        />
      )}

      {/* Charts */}
      {!loadingEntries && entries.length > 0 && (
        <FinanceCharts
          entries={entries}
          cashFlow={cashFlow}
          competencia={competencia}
          truckId={truckId}
          driverId={driverId}
        />
      )}

      <div className="space-y-2">
        <p className="text-sm font-medium">
          Lançamentos{" "}
          <span className="font-normal text-muted-foreground">
            ({visibleEntries.length}
            {hasActive ? " com os filtros" : " neste mês"})
          </span>
        </p>
        {entriesError ? (
          <QueryErrorState
            description={
              entriesError instanceof Error
                ? entriesError.message
                : "Falha ao carregar os lançamentos."
            }
            onRetry={() => void refreshEntries()}
          />
        ) : (
          <FinanceEntriesTable
            entries={visibleEntries}
            loading={loadingEntries}
            canAdmin={canAdmin}
            hasActiveFilter={hasActive}
            onClearFilters={handleClear}
            pagination={pagination}
            onMarkPaid={canAdmin ? handleMarkPaid : undefined}
            onEdit={canAdmin ? onEditEntry : undefined}
            onDelete={canAdmin ? onDeleteEntry : undefined}
            onNewEntry={canAdmin ? onNewEntry : undefined}
            exportLabel={exportLabel}
          />
        )}
      </div>
    </div>
  )
}
