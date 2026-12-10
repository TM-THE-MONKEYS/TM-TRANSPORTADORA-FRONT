import { describe, expect, it } from "vitest"
import {
  buildMonitorTrucks,
  compareMonitorTrucks,
  countMonitor,
  getCnhFlag,
  getMaintenanceFlag,
  getTruckMonitorState,
  matchesMonitorFilter,
  matchesMonitorSearch,
  parseMonitorFilter,
  type MonitorTruck,
} from "./monitor-status"
import { MONITOR_STATE_TONE } from "@/lib/ui/status-colors"
import type { Driver, FreightOrder, Maintenance, Truck, TruckStatus } from "@/types"

const NOW = new Date(2026, 11, 9, 12, 0, 0) // 09/12/2026 local

function truck(id: string, status: TruckStatus, plate = id.toUpperCase()): Truck {
  return {
    id,
    tenant_id: "t",
    plate,
    brand: "Volvo",
    model: "FH",
    year: 2022,
    type: "cavalo",
    status,
    mileage_km: 1000,
    created_at: "2026-01-01T00:00:00Z",
  }
}

function freight(partial: Partial<FreightOrder> & Pick<FreightOrder, "id">): FreightOrder {
  return {
    tenant_id: "t",
    code: `OF-${partial.id}`,
    customer_id: "c",
    origin_city: "Ribeirão Preto",
    origin_state: "SP",
    destination_city: "Santos",
    destination_state: "SP",
    cargo_description: "Soja",
    value_brl: 1000,
    freight_type: "carga_geral",
    status: "em_transporte",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-09T08:00:00Z",
    ...partial,
  }
}

function driver(id: string, cnh: string): Driver {
  return {
    id,
    tenant_id: "t",
    name: `Motorista ${id}`,
    cpf: "000",
    cnh_number: "1",
    cnh_category: "E",
    cnh_expires_at: cnh,
    status: "ativo",
    created_at: "2026-01-01T00:00:00Z",
  }
}

describe("getTruckMonitorState — cores verde/vermelho/amarelo/cinza", () => {
  it("em viagem (verde): back em_viagem + frete em curso com KM inicial", () => {
    const f = freight({ id: "f1", truck_id: "t1", km_inicial: 100 })
    const r = getTruckMonitorState(truck("t1", "em_viagem"), [f])
    expect(r).toEqual({ state: "em_viagem", freight: f, freightMissing: false })
    expect(MONITOR_STATE_TONE[r.state]).toBe("success")
  })

  it("parado (vermelho): disponível sem frete", () => {
    const r = getTruckMonitorState(truck("t1", "disponivel"), [])
    expect(r.state).toBe("parado")
    expect(MONITOR_STATE_TONE[r.state]).toBe("danger")
  })

  it("aguardando início (amarelo): frete atribuído sem KM inicial", () => {
    const f = freight({ id: "f1", truck_id: "t1", status: "confirmado", km_inicial: null })
    const r = getTruckMonitorState(truck("t1", "disponivel"), [f])
    expect(r.state).toBe("aguardando_inicio")
    expect(r.freight).toBe(f)
    expect(MONITOR_STATE_TONE[r.state]).toBe("warning")
  })

  it("manutenção (amarelo) vence frete ativo", () => {
    const f = freight({ id: "f1", truck_id: "t1", km_inicial: 100 })
    const r = getTruckMonitorState(truck("t1", "em_manutencao"), [f])
    expect(r.state).toBe("manutencao")
    expect(r.freight).toBeUndefined()
    expect(MONITOR_STATE_TONE[r.state]).toBe("warning")
  })

  it("inativo (cinza) vence tudo", () => {
    const f = freight({ id: "f1", truck_id: "t1", status: "confirmado" })
    const r = getTruckMonitorState(truck("t1", "inativo"), [f])
    expect(r.state).toBe("inativo")
    expect(MONITOR_STATE_TONE[r.state]).toBe("neutral")
  })

  it("em viagem pelo back sem frete localizado: mantém verde e marca freightMissing", () => {
    const r = getTruckMonitorState(truck("t1", "em_viagem"), [])
    expect(r).toEqual({ state: "em_viagem", freight: undefined, freightMissing: true })
  })

  it("ignora fretes de outro caminhão e entregues", () => {
    const outros = [
      freight({ id: "f1", truck_id: "t2", status: "confirmado" }),
      freight({ id: "f2", truck_id: "t1", status: "entregue", km_inicial: 1 }),
    ]
    expect(getTruckMonitorState(truck("t1", "disponivel"), outros).state).toBe("parado")
  })

  it("os 5 estados têm tom definido (nunca sem cor)", () => {
    expect(Object.keys(MONITOR_STATE_TONE).sort()).toEqual(
      ["aguardando_inicio", "em_viagem", "inativo", "manutencao", "parado"],
    )
  })
})

describe("selos de atenção", () => {
  it("CNH vencida, vencendo em ≤ 30 dias e ok", () => {
    expect(getCnhFlag("2026-12-08", NOW)).toEqual({ kind: "cnh_vencida", date: "2026-12-08" })
    expect(getCnhFlag("2026-12-09", NOW)).toEqual({ kind: "cnh_vencendo", date: "2026-12-09" })
    expect(getCnhFlag("2027-01-08", NOW)).toEqual({ kind: "cnh_vencendo", date: "2027-01-08" })
    expect(getCnhFlag("2027-01-09", NOW)).toBeNull()
    expect(getCnhFlag(undefined, NOW)).toBeNull()
  })

  it("manutenção prevista ≤ 30 dias (inclui atrasada), ignora concluída e longe", () => {
    const alerts = [
      { id: "m1", truck_id: "t1", tipo: "preventiva", status: "agendada", data_agendada: "2026-12-20" },
      { id: "m2", truck_id: "t1", tipo: "preventiva", status: "concluida", data_agendada: "2026-12-10" },
      { id: "m3", truck_id: "t2", tipo: "preventiva", status: "agendada", data_agendada: "2027-03-01" },
    ] as Maintenance[]
    expect(getMaintenanceFlag("t1", alerts, NOW)).toEqual({ kind: "manutencao", date: "2026-12-20" })
    expect(getMaintenanceFlag("t2", alerts, NOW)).toBeNull()
  })

  it("CNH entra só para o motorista do frete do caminhão", () => {
    const items = buildMonitorTrucks({
      trucks: [truck("t1", "em_viagem"), truck("t2", "disponivel")],
      freights: [freight({ id: "f1", truck_id: "t1", driver_id: "d1", km_inicial: 5 })],
      drivers: [driver("d1", "2026-12-01"), driver("d2", "2026-12-01")],
      alerts: [],
      now: NOW,
    })
    expect(items[0].driverName).toBe("Motorista d1")
    expect(items[0].flags).toEqual([{ kind: "cnh_vencida", date: "2026-12-01" }])
    expect(items[1].flags).toEqual([])
  })
})

function item(state: MonitorTruck["state"], plate: string, extra: Partial<MonitorTruck> = {}): MonitorTruck {
  return { truck: truck(plate.toLowerCase(), "disponivel", plate), state, freightMissing: false, flags: [], ...extra }
}

describe("filtros, contadores e ordenação", () => {
  const list = [
    item("em_viagem", "AAA1A11"),
    item("parado", "BBB2B22"),
    item("aguardando_inicio", "CCC3C33"),
    item("manutencao", "DDD4D44"),
    item("inativo", "EEE5E55", { flags: [{ kind: "manutencao" }] }),
    item("em_viagem", "FFF6F66", { flags: [{ kind: "cnh_vencendo", date: "2026-12-20" }], driverName: "Ana Souza" }),
  ]

  it("inativo só aparece em Todos", () => {
    expect(list.filter((i) => matchesMonitorFilter(i, "todos"))).toHaveLength(6)
    for (const f of ["em_viagem", "parados", "atencao"] as const) {
      expect(list.filter((i) => matchesMonitorFilter(i, f)).some((i) => i.state === "inativo")).toBe(false)
    }
  })

  it("Atenção = cards amarelos (aguardando início + manutenção); selo não muda o estado", () => {
    const plates = list.filter((i) => matchesMonitorFilter(i, "atencao")).map((i) => i.truck.plate)
    expect(plates.sort()).toEqual(["CCC3C33", "DDD4D44"])
    // FFF6F66 tem selo de CNH, mas continua verde (em viagem)
    expect(matchesMonitorFilter(list[5], "em_viagem")).toBe(true)
    expect(MONITOR_STATE_TONE[list[5].state]).toBe("success")
  })

  it("contadores batem com as cores: em viagem + parados + atenção + inativos = total", () => {
    const c = countMonitor(list)
    expect(c).toEqual({ emViagem: 2, parados: 1, atencao: 2, inativos: 1, total: 6 })
    expect(c.emViagem + c.parados + c.atencao + c.inativos).toBe(c.total)
  })

  it("contadores batem por tom de cor do card", () => {
    const c = countMonitor(list)
    const byTone = (tone: string) => list.filter((i) => MONITOR_STATE_TONE[i.state] === tone).length
    expect(byTone("success")).toBe(c.emViagem)
    expect(byTone("danger")).toBe(c.parados)
    expect(byTone("warning")).toBe(c.atencao)
    expect(byTone("neutral")).toBe(c.inativos)
  })

  it("ordem: atenção → em viagem → parado → inativo", () => {
    const sorted = [...list].sort(compareMonitorTrucks).map((i) => i.truck.plate)
    expect(sorted).toEqual(["CCC3C33", "DDD4D44", "AAA1A11", "FFF6F66", "BBB2B22", "EEE5E55"])
  })

  it("em viagem: atualização mais antiga primeiro", () => {
    const a = item("em_viagem", "ZZZ", { freight: freight({ id: "a", updated_at: "2026-12-09T10:00:00Z" }) })
    const b = item("em_viagem", "AAA", { freight: freight({ id: "b", updated_at: "2026-12-09T06:00:00Z" }) })
    expect([a, b].sort(compareMonitorTrucks).map((i) => i.truck.plate)).toEqual(["AAA", "ZZZ"])
  })

  it("busca por placa (ignora hífen) ou motorista", () => {
    expect(matchesMonitorSearch(list[5], "fff-6f")).toBe(true)
    expect(matchesMonitorSearch(list[5], "ana")).toBe(true)
    expect(matchesMonitorSearch(list[1], "ana")).toBe(false)
  })

  it("filtro da URL inválido vira Todos", () => {
    expect(parseMonitorFilter("parados")).toBe("parados")
    expect(parseMonitorFilter("xpto")).toBe("todos")
    expect(parseMonitorFilter(null)).toBe("todos")
  })
})
