import { describe, expect, it } from "vitest"
import { countFreights, hasDeadlineData } from "./freights"
import { adminTodayStats, financeTodayStats, formatMoneyShort, opsTodayStats } from "./today-stats"
import { freight, NOW } from "./test-fixtures"

describe("countFreights", () => {
  const list = [
    freight({ id: "a", deadline_at: "2026-12-10" }),
    freight({ id: "b", deadline_at: "2026-12-09" }),
    freight({ id: "c", status: "confirmado", driver_id: null, km_inicial: null, deadline_at: null }),
    freight({ id: "d", status: "confirmado", km_inicial: null, deadline_at: "2026-12-10" }),
    freight({ id: "e", status: "entregue", deadline_at: "2026-12-10" }),
  ]

  it("conta só fretes ativos", () => {
    expect(countFreights(list, NOW)).toEqual({
      ativos: 4,
      emAndamento: 2,
      naoIniciadas: 1,
      semMotorista: 1,
      entregasHoje: 2,
      atrasados: 1,
    })
  })

  it("lista sem o campo de prazo (ListItem do back) → entregas/atrasados desconhecidos", () => {
    const noDeadline = list.map(({ deadline_at: _omit, ...f }) => f)
    expect(hasDeadlineData(noDeadline)).toBe(false)
    const c = countFreights(noDeadline, NOW)
    expect(c.entregasHoje).toBeNull()
    expect(c.atrasados).toBeNull()
  })
})

describe("bloco Hoje", () => {
  it("admin: 3 estados do Monitoramento com ?estado= + entregas hoje", () => {
    const tiles = adminTodayStats({ emViagem: 3, parados: 0, atencao: 2 }, { ativos: 5, entregasHoje: 1 })
    expect(tiles.map((t) => [t.label, t.value, t.href])).toEqual([
      ["Em viagem", 3, "/dashboard?estado=em_viagem"],
      ["Parados", 0, "/dashboard?estado=parados"],
      ["Atenção", 2, "/dashboard?estado=atencao"],
      ["Entregas hoje", 1, "/dashboard/fretes"],
    ])
  })

  it("zero perde a cor de alerta", () => {
    const tiles = adminTodayStats({ emViagem: 3, parados: 0, atencao: 2 }, { ativos: 5, entregasHoje: 0 })
    expect(tiles.map((t) => t.tone)).toEqual(["success", "neutral", "warning", "neutral"])
  })

  it("admin sem prazo na lista mostra fretes ativos", () => {
    const tiles = adminTodayStats({ emViagem: 0, parados: 0, atencao: 0 }, { ativos: 5, entregasHoje: null })
    expect(tiles[3]).toMatchObject({ key: "fretes_ativos", value: 5 })
  })

  it("operador: 4 números; sem prazo troca por não iniciadas e manutenção", () => {
    const base = { ativos: 4, emAndamento: 2, naoIniciadas: 1, semMotorista: 1 }
    expect(opsTodayStats({ ...base, entregasHoje: 2, atrasados: 1 }, 3).map((t) => t.key)).toEqual([
      "em_andamento",
      "entregas_hoje",
      "atrasados",
      "sem_motorista",
    ])
    const fallback = opsTodayStats({ ...base, entregasHoje: null, atrasados: null }, 3)
    expect(fallback.map((t) => t.key)).toEqual(["em_andamento", "nao_iniciadas", "manutencao", "sem_motorista"])
    expect(fallback[2]).toMatchObject({ value: 3, href: "/dashboard/manutencao" })
  })

  it("financeiro: valores formatados, vencidos com total e saldo negativo em texto", () => {
    const tiles = financeTodayStats(
      { aReceber7d: 1000, aPagar7d: 0, vencidosCount: 2, vencidosValor: 350, saldoMes: -10 },
      (v) => `R$${v}`,
    )
    expect(tiles.map((t) => [t.label, t.value, t.tone])).toEqual([
      ["A receber · 7 dias", "R$1000", "success"],
      ["A pagar · 7 dias", "R$0", "neutral"],
      ["Vencidos", 2, "danger"],
      ["Saldo do mês", "R$-10", "danger"],
    ])
    expect(tiles[2].hint).toBe("R$350")
    expect(tiles[3].hint).toBe("Negativo")
    expect(tiles.every((t) => t.href === "/dashboard/financeiro")).toBe(true)
  })

  it("dinheiro curto", () => {
    const n = (s: string) => s.replace(/\s/g, " ")
    expect(n(formatMoneyShort(6400))).toBe("R$ 6.400")
    expect(n(formatMoneyShort(18500))).toBe("R$ 18,5 mil")
    expect(n(formatMoneyShort(284500))).toBe("R$ 284,5 mil")
    expect(n(formatMoneyShort(0))).toBe("R$ 0")
  })
})
