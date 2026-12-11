import { describe, expect, it } from "vitest"
import { permissionsForRole } from "@/lib/rbac/permissions"
import type { UserRole } from "@/types"
import { homeKindFor, QUICK_ACTIONS_LIMIT, quickActionsFor } from "./quick-actions"

const ids = (role: UserRole, perms = permissionsForRole(role)) => quickActionsFor(role, perms).map((a) => a.id)

describe("homeKindFor", () => {
  it.each([
    ["admin", "admin"],
    ["administrador", "admin"],
    ["operacional", "ops"],
    ["operador", "ops"],
    ["financeiro", "finance"],
    ["motorista", "driver"],
    ["cliente", "basic"],
    ["", "basic"],
    ["gerente", "basic"],
  ])("%s → %s", (role, kind) => {
    expect(homeKindFor(role)).toBe(kind)
  })
})

describe("quickActionsFor", () => {
  it("admin: frete, abastecimento, manutenção e caminhão", () => {
    expect(ids("admin")).toEqual(["novo-frete", "abastecimento", "manutencao", "novo-caminhao"])
  })

  it.each(["operacional", "operador"] as UserRole[])("%s: sem novo caminhão", (role) => {
    expect(ids(role)).toEqual(["novo-frete", "abastecimento", "manutencao"])
  })

  it("financeiro: lançamento e fluxo de caixa", () => {
    expect(ids("financeiro")).toEqual(["novo-lancamento", "fluxo"])
  })

  it("motorista: 2 ações grandes", () => {
    expect(ids("motorista")).toEqual(["abastecimento", "meus-fretes"])
  })

  it("cliente e papel desconhecido: atalhos do menu permitido, sem o Início", () => {
    expect(quickActionsFor("cliente", permissionsForRole("cliente")).map((a) => a.href)).toEqual([
      "/dashboard/fretes",
      "/dashboard/abastecimento",
    ])
    expect(quickActionsFor("gerente" as UserRole, [])).toEqual([])
  })

  it("permissões do papel valem mesmo com lista da API reduzida (mesma regra do menu)", () => {
    expect(ids("operacional", ["fleet:read"])).toContain("novo-frete")
  })

  it("papel desconhecido com permissões da API não ganha ações de gestão", () => {
    expect(quickActionsFor("gerente" as UserRole, ["freight:write", "fleet:write"]).map((a) => a.id)).not.toContain(
      "novo-frete",
    )
  })

  it(`nunca passa de ${QUICK_ACTIONS_LIMIT}`, () => {
    for (const r of ["admin", "operacional", "financeiro", "motorista", "cliente"] as UserRole[]) {
      expect(quickActionsFor(r, permissionsForRole(r)).length).toBeLessThanOrEqual(QUICK_ACTIONS_LIMIT)
    }
  })

  it("abastecimento e manutenção abrem o formulário (?novo=1)", () => {
    const a = quickActionsFor("admin", permissionsForRole("admin"))
    expect(a.find((x) => x.id === "abastecimento")?.href).toBe("/dashboard/abastecimento?novo=1")
    expect(a.find((x) => x.id === "manutencao")?.href).toBe("/dashboard/manutencao?novo=1")
  })
})
