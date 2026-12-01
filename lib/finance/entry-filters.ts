import { matchesSearch } from "@/lib/filters/list-filters"
import { parseLocalDate } from "@/lib/format/dates"
import type { FinanceEntry, FinanceEntryStatus } from "@/types"

export type FinanceQuickFilter = "despesa" | "receita" | "pendente" | "pago" | "vencido"

/** Pendente com vencimento passado é exibido e filtrado como vencido. */
export function effectiveStatus(
  entry: Pick<FinanceEntry, "status"> & { data_vencimento?: string | null },
  today = new Date(),
): FinanceEntryStatus {
  if (entry.status !== "pendente" || !entry.data_vencimento) return entry.status
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return parseLocalDate(entry.data_vencimento) < startOfToday ? "vencido" : "pendente"
}

function matchesQuick(entry: FinanceEntry, quick: FinanceQuickFilter | "all"): boolean {
  if (quick === "all") return true
  if (quick === "despesa" || quick === "receita") return entry.tipo === quick
  return effectiveStatus(entry) === quick
}

export function filterFinanceEntries(
  entries: FinanceEntry[],
  quick: FinanceQuickFilter | "all",
  search: string,
): FinanceEntry[] {
  return entries.filter(
    (e) => matchesQuick(e, quick) && matchesSearch(search, e.descricao, e.categoria),
  )
}
