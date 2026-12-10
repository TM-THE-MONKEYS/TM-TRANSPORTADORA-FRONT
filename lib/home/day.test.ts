import { describe, expect, it } from "vitest"
import { businessYmd, daysUntil, ymdFromToday } from "./day"
import { countFreights } from "./freights"
import type { FreightOrder } from "@/types"

// 10/12 às 23h30 em São Paulo (UTC-3) = 11/12 02:30 UTC.
const LATE_NIGHT_SP = new Date("2026-12-11T02:30:00Z")
// 11/12 às 00h10 em São Paulo = 11/12 03:10 UTC.
const JUST_AFTER_MIDNIGHT_SP = new Date("2026-12-11T03:10:00Z")

describe("dia de São Paulo", () => {
  it("23h30 em SP ainda é o dia 10, mesmo já sendo 11 em UTC", () => {
    expect(businessYmd(LATE_NIGHT_SP)).toBe("2026-12-10")
    expect(ymdFromToday(LATE_NIGHT_SP)).toBe("2026-12-10")
    expect(daysUntil("2026-12-10", LATE_NIGHT_SP)).toBe(0)
    expect(daysUntil("2026-12-11", LATE_NIGHT_SP)).toBe(1)
  })

  it("00h10 em SP já é o dia 11", () => {
    expect(businessYmd(JUST_AFTER_MIDNIGHT_SP)).toBe("2026-12-11")
    expect(daysUntil("2026-12-10", JUST_AFTER_MIDNIGHT_SP)).toBe(-1)
  })

  it("ymdFromToday atravessa mês e ano", () => {
    expect(ymdFromToday(LATE_NIGHT_SP, 22)).toBe("2027-01-01")
    expect(ymdFromToday(LATE_NIGHT_SP, -90)).toBe("2026-09-11")
  })

  it("data-hora com fuso vira o dia de SP daquele instante", () => {
    expect(daysUntil("2026-12-11T01:00:00Z", LATE_NIGHT_SP)).toBe(0)
    expect(daysUntil("2026-12-11T01:00:00-03:00", LATE_NIGHT_SP)).toBe(1)
  })

  it("sem data ou inválida: null", () => {
    expect(daysUntil(null, LATE_NIGHT_SP)).toBeNull()
    expect(daysUntil("amanhã", LATE_NIGHT_SP)).toBeNull()
  })
})

describe("entregas hoje / atrasados perto da meia-noite", () => {
  const freight = (id: string, deadline_at: string | null): FreightOrder =>
    ({ id, code: id, status: "em_transporte", driver_id: "d1", km_inicial: 100, deadline_at }) as FreightOrder
  const list = [freight("a", "2026-12-10"), freight("b", "2026-12-09"), freight("c", "2026-12-11"), freight("d", null)]

  it("23h30 em SP: prazo de hoje (10) não conta como atrasado", () => {
    const c = countFreights(list, LATE_NIGHT_SP)
    expect(c.entregasHoje).toBe(1)
    expect(c.atrasados).toBe(1)
  })

  it("00h10 em SP: o prazo do dia 10 vira atraso e o do 11 é hoje", () => {
    const c = countFreights(list, JUST_AFTER_MIDNIGHT_SP)
    expect(c.entregasHoje).toBe(1)
    expect(c.atrasados).toBe(2)
  })
})
