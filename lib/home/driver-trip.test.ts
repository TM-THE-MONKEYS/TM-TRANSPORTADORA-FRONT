import { describe, expect, it } from "vitest"
import { driverTripAction, pickDriverTrip } from "./driver-trip"
import { freight } from "./test-fixtures"

describe("pickDriverTrip", () => {
  it("sem fretes: nada", () => {
    expect(pickDriverTrip([])).toEqual({ current: null, upcoming: [], upcomingTotal: 0 })
  })

  it("viagem em curso vem antes das que faltam iniciar", () => {
    const out = pickDriverTrip([
      freight({ id: "conf", status: "confirmado", km_inicial: null, deadline_at: "2026-12-11" }),
      freight({ id: "run", status: "em_transporte", km_inicial: 10, deadline_at: "2026-12-20" }),
    ])
    expect(out.current?.id).toBe("run")
    expect(out.upcoming.map((f) => f.id)).toEqual(["conf"])
  })

  it("sem viagem em curso: em percurso sem KM antes de confirmado; depois prazo", () => {
    const out = pickDriverTrip([
      freight({ id: "c2", status: "confirmado", km_inicial: null, deadline_at: "2026-12-12" }),
      freight({ id: "c1", status: "confirmado", km_inicial: null, deadline_at: "2026-12-11" }),
      freight({ id: "t", status: "em_transporte", km_inicial: null, deadline_at: "2026-12-30" }),
    ])
    expect([out.current?.id, ...out.upcoming.map((f) => f.id)]).toEqual(["t", "c1", "c2"])
  })

  it("ignora entregue/cancelado e limita próximas a 3", () => {
    const list = [
      freight({ id: "x", status: "entregue" }),
      freight({ id: "y", status: "cancelado" }),
      ...Array.from({ length: 6 }, (_, i) =>
        freight({ id: `c${i}`, status: "confirmado", km_inicial: null, deadline_at: `2026-12-1${i}` }),
      ),
    ]
    const out = pickDriverTrip(list)
    expect(out.current?.id).toBe("c0")
    expect(out.upcoming).toHaveLength(3)
    expect(out.upcomingTotal).toBe(5)
  })
})

describe("driverTripAction", () => {
  it("a iniciar → start", () => {
    expect(driverTripAction(freight({ status: "confirmado", km_inicial: null }))).toBe("start")
  })
  it("em transporte iniciada sem KM final → finish", () => {
    expect(driverTripAction(freight({ status: "em_transporte", km_inicial: 10, km_final: null }))).toBe("finish")
  })
  it("em coleta iniciada → details", () => {
    expect(driverTripAction(freight({ status: "em_coleta", km_inicial: 10 }))).toBe("details")
  })
})
