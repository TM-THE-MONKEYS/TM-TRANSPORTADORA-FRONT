import { describe, expect, it } from "vitest"
import { countActiveFilters, matchesSearch } from "@/lib/filters/list-filters"
import { effectiveStatus, filterFinanceEntries } from "@/lib/finance/entry-filters"
import type { FinanceEntry } from "@/types"

describe("filtros de listagem", () => {
  const initial = { search: "", status: "all", driverId: undefined as string | undefined }

  it("conta só o que difere do inicial", () => {
    expect(countActiveFilters(initial, initial)).toBe(0)
    expect(countActiveFilters({ ...initial, search: "   " }, initial)).toBe(0)
    expect(countActiveFilters({ search: "a", status: "ativo", driverId: "1" }, initial)).toBe(3)
  })

  it("busca ignora acento e maiúscula", () => {
    expect(matchesSearch("acao", "AÇÃO")).toBe(true)
    expect(matchesSearch(" Pedágio ", "pedagio BR-101")).toBe(true)
    expect(matchesSearch("", null)).toBe(true)
    expect(matchesSearch("x", null, undefined)).toBe(false)
  })
})

describe("filtros do financeiro", () => {
  const entry = (patch: Partial<FinanceEntry>) =>
    ({ tipo: "despesa", status: "pendente", categoria: "Outros", ...patch }) as FinanceEntry
  const overdue = entry({ data_vencimento: "2000-01-01", descricao: "Antigo" })
  const pending = entry({ data_vencimento: "2999-01-01" })
  const paid = entry({ status: "pago", tipo: "receita" })
  const all = [overdue, pending, paid]

  it("separa vencido de pendente, igual ao selo exibido", () => {
    expect(filterFinanceEntries(all, "vencido", "")).toEqual([overdue])
    expect(filterFinanceEntries(all, "pendente", "")).toEqual([pending])
  })

  it("vence só depois do dia do vencimento", () => {
    const e = entry({ data_vencimento: "2026-12-01" })
    expect(effectiveStatus(e, new Date(2026, 11, 1, 23, 59))).toBe("pendente")
    expect(effectiveStatus(e, new Date(2026, 11, 2, 0, 0))).toBe("vencido")
  })

  it("combina atalho e busca", () => {
    expect(filterFinanceEntries(all, "despesa", "antigo")).toEqual([overdue])
    expect(filterFinanceEntries(all, "receita", "antigo")).toEqual([])
    expect(filterFinanceEntries(all, "all", "")).toHaveLength(3)
  })
})
