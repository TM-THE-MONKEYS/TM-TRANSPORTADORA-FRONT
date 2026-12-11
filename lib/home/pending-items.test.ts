import { describe, expect, it } from "vitest"
import type { MonitorTruck } from "@/lib/fleet/monitor-status"
import type { Truck } from "@/types"
import {
  adminPendingItems,
  financePendingItems,
  financeTotals,
  limitPending,
  opsPendingItems,
  PENDING_LIMIT,
  rankPending,
  type PendingItem,
} from "./pending-items"
import { driver, entry, freight, maintenance, NOW } from "./test-fixtures"

function truck(id: string, plate: string): Truck {
  return { id, plate, status: "disponivel" } as Truck
}

function monitor(over: Partial<MonitorTruck> & { truck: Truck }): MonitorTruck {
  return { state: "parado", freightMissing: false, flags: [], ...over }
}

const item = (id: string, kind: PendingItem["kind"], date?: string): PendingItem => ({
  id,
  kind,
  tone: "warning",
  title: id,
  href: "/x",
  actionLabel: "Ver",
  date,
})

describe("rankPending / limitPending", () => {
  it("ordena pela prioridade do papel e desempata pela data", () => {
    const ranked = rankPending(
      [item("c", "no_driver"), item("b", "trip_not_started", "2026-12-20"), item("a", "trip_not_started", "2026-12-11")],
      ["trip_not_started", "no_driver"],
    )
    expect(ranked.map((i) => i.id)).toEqual(["a", "b", "c"])
  })

  it("sem data vai por último dentro do mesmo tipo", () => {
    const ranked = rankPending([item("x", "late"), item("y", "late", "2026-12-01")], ["late"])
    expect(ranked.map((i) => i.id)).toEqual(["y", "x"])
  })

  it(`corta em ${PENDING_LIMIT} e conta as escondidas`, () => {
    const many = Array.from({ length: 8 }, (_, i) => item(`i${i}`, "late"))
    const out = limitPending(many)
    expect(out.visible).toHaveLength(5)
    expect(out.total).toBe(8)
    expect(out.hidden).toBe(3)
  })

  it("com 5 ou menos não há 'ver todas'", () => {
    expect(limitPending([item("a", "late")]).hidden).toBe(0)
    expect(limitPending([]).visible).toEqual([])
  })

  it("expandido mostra todas e não esconde nenhuma", () => {
    const many = Array.from({ length: 8 }, (_, i) => item(String(i), "late"))
    const out = limitPending(many, 5, true)
    expect(out.visible).toHaveLength(8)
    expect(out.total).toBe(8)
    expect(out.hidden).toBe(0)
  })
})

describe("adminPendingItems", () => {
  const notStarted = freight({ id: "fa", code: "OF-A", status: "confirmado", km_inicial: null })
  const trucks = [
    monitor({ truck: truck("t1", "ABC1D23"), state: "aguardando_inicio", freight: notStarted, driverName: "Ana" }),
    monitor({ truck: truck("t2", "XYZ9K87"), flags: [{ kind: "manutencao", date: "2026-12-15" }] }),
    monitor({ truck: truck("t3", "QWE1R23"), flags: [{ kind: "manutencao", date: "2027-01-05" }] }),
  ]
  const drivers = [
    driver({ id: "d1", name: "Pedro", cnh_expires_at: "2026-12-28" }),
    driver({ id: "d2", name: "Maria", cnh_expires_at: "2026-02-10" }),
    driver({ id: "d3", name: "Inativo", cnh_expires_at: "2026-01-01", status: "inativo" }),
  ]
  const freights = [notStarted, freight({ id: "fb", code: "OF-B", status: "confirmado", driver_id: null, km_inicial: null })]

  const out = adminPendingItems({ trucks, freights, drivers, now: NOW })

  it("ordem: não iniciada → CNH vencida → manutenção ≤7d → sem motorista → CNH vencendo → manutenção ≤30d", () => {
    expect(out.map((i) => i.kind)).toEqual([
      "trip_not_started",
      "cnh_expired",
      "maintenance_due",
      "no_driver",
      "cnh_expiring",
      "maintenance_soon",
    ])
  })

  it("CNH vencida vem antes de vencendo e diz o problema em texto", () => {
    const expired = out.find((i) => i.kind === "cnh_expired")!
    expect(expired.title).toBe("CNH de Maria venceu em 10/02")
    expect(expired.tone).toBe("danger")
    expect(expired.href).toBe("/dashboard/motoristas/d2")
  })

  it("motorista inativo não gera pendência de CNH", () => {
    expect(out.some((i) => i.id === "cnh:d3")).toBe(false)
  })

  it("frete confirmado sem motorista leva ao frete com ação Atribuir", () => {
    const nd = out.find((i) => i.kind === "no_driver")!
    expect(nd).toMatchObject({ title: "OF-B sem motorista", href: "/dashboard/fretes/fb", actionLabel: "Atribuir" })
  })

  it("viagem não iniciada mostra placa, código e motorista", () => {
    expect(out[0]).toMatchObject({
      title: "ABC1D23 · viagem não iniciada",
      detail: "OF-A · Ana",
      href: "/dashboard/fretes/fa",
    })
  })

  it("não duplica a mesma pendência", () => {
    const twice = adminPendingItems({ trucks: [...trucks, trucks[0]], freights, drivers, now: NOW })
    expect(twice).toHaveLength(out.length)
  })
})

describe("opsPendingItems", () => {
  const out = opsPendingItems({
    now: NOW,
    freights: [
      freight({ id: "late", code: "OF-L", deadline_at: "2026-12-08" }),
      freight({ id: "nod", code: "OF-N", status: "confirmado", driver_id: null, km_inicial: null }),
      freight({ id: "ns", code: "OF-S", status: "confirmado", km_inicial: null }),
      freight({ id: "ok", code: "OF-OK", deadline_at: "2026-12-20" }),
      freight({ id: "done", code: "OF-D", status: "entregue", deadline_at: "2026-11-01" }),
    ],
    alerts: [
      maintenance({ id: "m1", data_agendada: "2026-12-12" }),
      maintenance({ id: "m2", data_agendada: "2027-03-01" }),
      maintenance({ id: "m3", status: "concluida", data_agendada: "2026-12-11" }),
    ],
  })

  it("ordem do operador: sem motorista → atrasado → não iniciada → manutenção", () => {
    expect(out.map((i) => i.id)).toEqual(["nodriver:nod", "late:late", "notstarted:ns", "maint:m1"])
  })

  it("entregue e manutenção concluída ou distante ficam fora", () => {
    expect(out.some((i) => i.id.includes("done") || i.id === "maint:m2" || i.id === "maint:m3")).toBe(false)
  })

  it("atraso diz desde quando", () => {
    expect(out[1].title).toBe("OF-L atrasado desde 08/12")
  })

  it("não iniciada mostra a rota, sem repetir o código", () => {
    expect(out[2]).toMatchObject({ title: "OF-S · viagem não iniciada", detail: "Campinas/SP → Santos/SP" })
  })
})

describe("financeiro", () => {
  const money = (v: number) => `R$${v}`
  const entries = [
    entry({ id: "venc", tipo: "despesa", valor: 300, data_vencimento: "2026-12-05", descricao: "Pedágio" }),
    entry({ id: "st", tipo: "despesa", valor: 50, status: "vencido", data_vencimento: "2026-12-11" }),
    entry({ id: "rec", tipo: "receita", valor: 1000, data_vencimento: "2026-12-12" }),
    entry({ id: "pag", tipo: "despesa", valor: 200, data_vencimento: "2026-12-17" }),
    entry({ id: "longe", tipo: "receita", valor: 9999, data_vencimento: "2026-12-30" }),
    entry({ id: "pago", tipo: "receita", valor: 777, status: "pago", data_vencimento: "2026-12-11" }),
  ]

  it("vencidos primeiro, depois a vencer em até 7 dias; pago e distante ficam fora", () => {
    const out = financePendingItems({ entries, now: NOW, money })
    expect(out.map((i) => i.id)).toEqual(["fin:venc", "fin:st", "fin:rec", "fin:pag"])
    expect(out[0]).toMatchObject({ title: "Pedágio", detail: "A pagar · R$300 · venceu 05/12", tone: "danger" })
    expect(out[2].detail).toBe("A receber · R$1000 · vence 12/12")
  })

  it("totais batem com a mesma regra", () => {
    expect(financeTotals(entries, NOW, -10)).toEqual({
      aReceber7d: 1000,
      aPagar7d: 200,
      vencidosCount: 2,
      vencidosValor: 350,
      saldoMes: -10,
    })
  })
})
