import { describe, expect, it } from "vitest"
import { incompleteReason, monitorIncompleteNote } from "./incomplete"

const base = { hasError: false, detailsUnavailable: false, freightsTruncated: false, driversTruncated: false }

describe("incompleteReason", () => {
  it("falha vence corte; nada = completo", () => {
    expect(incompleteReason({ unavailable: true, truncated: true })).toBe("unavailable")
    expect(incompleteReason({ unavailable: false, truncated: true })).toBe("truncated")
    expect(incompleteReason({ unavailable: false, truncated: false })).toBeNull()
  })
})

describe("monitorIncompleteNote", () => {
  it("dados completos: sem nota", () => {
    expect(monitorIncompleteNote(base)).toBeNull()
  })
  it("erro da frota já aparece no bloco: sem nota", () => {
    expect(monitorIncompleteNote({ ...base, hasError: true, driversTruncated: true })).toBeNull()
  })
  it("motoristas cortados entram na nota", () => {
    expect(monitorIncompleteNote({ ...base, driversTruncated: true })).toContain("motoristas (mais de 100")
  })
  it("fretes e motoristas cortados juntos", () => {
    expect(monitorIncompleteNote({ ...base, freightsTruncated: true, driversTruncated: true })).toBe(
      "Lista incompleta: fretes ativos (mais de 100 por status) e motoristas (mais de 100; CNHs fora da lista não aparecem).",
    )
  })
  it("detalhes indisponíveis e corte somam as duas frases", () => {
    const note = monitorIncompleteNote({ ...base, detailsUnavailable: true, freightsTruncated: true })
    expect(note).toMatch(/^Detalhes das viagens indisponíveis.*Lista incompleta: fretes ativos/)
  })
})
