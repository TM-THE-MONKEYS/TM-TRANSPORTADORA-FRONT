import { describe, expect, it } from "vitest"
import {
  canAccessRoute,
  getAllowedNavRoutes,
  getDefaultHomeRoute,
  HOME_NAV_ROUTE,
  MONITOR_ROUTE,
  permissionsForRole,
} from "./permissions"
import type { UserRole } from "@/types"

const NON_ADMIN: UserRole[] = ["operacional", "operador", "financeiro", "motorista", "cliente"]

function navHrefs(role: UserRole | "administrador") {
  const r = role as UserRole
  return getAllowedNavRoutes(r, permissionsForRole(r)).map((route) => route.href)
}

describe("Monitoramento só para admin", () => {
  it("admin vê o item Monitoramento (2º, logo após o Início) e entra no /dashboard", () => {
    const routes = getAllowedNavRoutes("admin", permissionsForRole("admin"))
    expect(routes[1]).toMatchObject({ href: MONITOR_ROUTE, label: "Monitoramento" })
    expect(canAccessRoute(MONITOR_ROUTE, "admin")).toBe(true)
  })

  it("'administrador' também é admin", () => {
    expect(navHrefs("administrador")).toContain(MONITOR_ROUTE)
    expect(canAccessRoute(MONITOR_ROUTE, "administrador" as UserRole)).toBe(true)
  })

  it.each(NON_ADMIN)("%s não vê o item nem entra no /dashboard", (role) => {
    expect(navHrefs(role)).not.toContain(MONITOR_ROUTE)
    expect(canAccessRoute(MONITOR_ROUTE, role, permissionsForRole(role))).toBe(false)
  })

  it("permissão dashboard:read vinda da API não abre o Monitoramento", () => {
    expect(canAccessRoute(MONITOR_ROUTE, "operacional", ["dashboard:read"])).toBe(false)
  })

  it("subrotas continuam pela permissão do módulo", () => {
    expect(canAccessRoute("/dashboard/fretes/abc", "operacional", permissionsForRole("operacional"))).toBe(true)
    expect(canAccessRoute("/dashboard/financeiro", "operacional", permissionsForRole("operacional"))).toBe(false)
  })
})

const ALL_ROLES: UserRole[] = ["admin", ...NON_ADMIN]

describe("Início (Home) para todos", () => {
  it.each([...ALL_ROLES, "administrador" as UserRole])("%s tem o Início como 1º item do menu", (role) => {
    const routes = getAllowedNavRoutes(role, permissionsForRole(role))
    expect(routes[0]).toEqual(HOME_NAV_ROUTE)
    expect(routes.filter((r) => r.href === HOME_NAV_ROUTE.href)).toHaveLength(1)
  })

  it("rótulo do item é Início e o link antigo /dashboard/home continua", () => {
    expect(HOME_NAV_ROUTE).toMatchObject({ href: "/dashboard/home", label: "Início" })
  })

  it("menu do admin na ordem do brief", () => {
    expect(getAllowedNavRoutes("admin").map((r) => r.label)).toEqual([
      "Início",
      "Monitoramento",
      "Fretes",
      "Frota",
      "Motoristas",
      "Manutenção",
      "Abastecimento",
      "Financeiro",
    ])
  })

  it.each([
    ["operacional", ["Início", "Fretes", "Frota", "Motoristas", "Manutenção", "Abastecimento"]],
    ["operador", ["Início", "Fretes", "Frota", "Motoristas", "Manutenção", "Abastecimento"]],
    ["financeiro", ["Início", "Fretes", "Abastecimento", "Financeiro"]],
    ["motorista", ["Início", "Fretes", "Abastecimento"]],
    ["cliente", ["Início", "Fretes", "Abastecimento"]],
  ] as [UserRole, string[]][])("menu de %s", (role, labels) => {
    expect(getAllowedNavRoutes(role, permissionsForRole(role)).map((r) => r.label)).toEqual(labels)
  })

  it("Início abre para todos os papéis, inclusive sem permissão nenhuma", () => {
    for (const role of ALL_ROLES) expect(canAccessRoute(HOME_NAV_ROUTE.href, role, [])).toBe(true)
  })
})

describe("rota padrão = Início para todos", () => {
  it.each(ALL_ROLES)("%s → /dashboard/home", (role) => {
    expect(getDefaultHomeRoute()).toBe(HOME_NAV_ROUTE.href)
    // O guard redireciona para cá: precisa abrir, senão entra em laço.
    expect(canAccessRoute(getDefaultHomeRoute(), role, permissionsForRole(role))).toBe(true)
  })

  it("rota padrão não é o Monitoramento", () => {
    expect(getDefaultHomeRoute()).not.toBe(MONITOR_ROUTE)
  })

  it.each(["", "gerente", "ADMIN_FAKE"])("papel desconhecido '%s' cai no Início, que sempre abre", (role) => {
    const r = role as UserRole
    const home = getDefaultHomeRoute()
    expect(canAccessRoute(home, r, [])).toBe(true)
    expect(canAccessRoute(MONITOR_ROUTE, r, [])).toBe(false)
    expect(getAllowedNavRoutes(r, [])).toEqual([HOME_NAV_ROUTE])
  })
})
