import { describe, expect, it } from "vitest"
import {
  kmToInput,
  litersToInput,
  moneyToInput,
  parseKmInput,
  parseLitersInput,
  parseMoneyInput,
} from "@/lib/format/numbers"

describe("valor numérico → campo → valor", () => {
  it.each([1500, 1850.5, 1850.55, 0.07, 15])("preserva R$ %s", (v) => {
    expect(parseMoneyInput(moneyToInput(v))).toBe(v)
  })
  it.each([350, 350.5, 1200.1, 0.5])("preserva %s litros", (v) => {
    expect(parseLitersInput(litersToInput(v))).toBe(v)
  })
  it("não multiplica km fracionado", () => {
    expect(parseKmInput(kmToInput(185420.5))).toBe(185421)
    expect(kmToInput(null)).toBe("")
  })
})
