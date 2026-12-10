import { beforeEach, describe, expect, it, vi } from "vitest"

const mutate = vi.fn()
vi.mock("swr", () => ({ mutate: (...args: unknown[]) => mutate(...args) }))
vi.mock("@/lib/api/services/finance", () => ({ invalidateFinanceCaches: vi.fn() }))

import { revalidateFleetAndFreightCaches } from "./sync-fleet-status"

type KeyFilter = (key: unknown) => boolean

function capturedFilter(): KeyFilter {
  revalidateFleetAndFreightCaches()
  expect(mutate).toHaveBeenCalledTimes(1)
  return mutate.mock.calls[0][0] as KeyFilter
}

describe("revalidateFleetAndFreightCaches", () => {
  beforeEach(() => mutate.mockReset())

  it("invalida as chaves do Monitoramento (prefixo monitor-)", () => {
    const filter = capturedFilter()
    for (const key of ["monitor-trucks", "monitor-freights", "monitor-drivers", "monitor-maintenance-alerts"]) {
      expect(filter(key)).toBe(true)
    }
  })

  it("invalida as chaves do Início (prefixo home-, em array)", () => {
    const filter = capturedFilter()
    expect(filter(["home-driver-freights", "drv-2"])).toBe(true)
    expect(filter(["home-finance-due", "2026-09-11", "2026-12-17"])).toBe(true)
    expect(filter(["xhome-driver-freights"])).toBe(false)
  })

  it("mantém as chaves antigas e ignora as que não são de frota/frete", () => {
    const filter = capturedFilter()
    expect(filter("op-trucks")).toBe(true)
    expect(filter(["trucks", 1])).toBe(true)
    expect(filter("monitor")).toBe(false)
    expect(filter("xmonitor-trucks")).toBe(false)
    expect(filter(["monitor-trucks"])).toBe(false)
    expect(filter("drivers-list")).toBe(false)
  })
})
