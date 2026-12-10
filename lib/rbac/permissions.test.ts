import { describe, expect, it } from "vitest"
import {
  canAccessRoute,
  getAllowedNavRoutes,
  getDefaultHomeRoute,
  HOME_NAV_ROUTE,
  MONITOR_ROUTE,
  permissionsForRole,
  usesLegacyHome,
} from "./permissions"
import type { UserRole } from "@/types"

const NON_ADMIN: UserRole[] = ["operacional", "operador", "financeiro", "motorista", "cliente"]

function navHrefs(role: UserRole | "administrador") {
  const r = role as UserRole
  return getAllowedNavRoutes(r, permissionsForRole(r)).map((route) => route.href)
}

describe("Monitoramento só para admin", () => {
  it("admin vê o item Monitoramento e entra no /dashboard", () => {
    const routes = getAllowedNavRoutes("admin", permissionsForRole("admin"))
    expect(routes[0]).toMatchObject({ href: MONITOR_ROUTE, label: "Monitoramento" })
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

describe("Home (D8)", () => {
  it.each(["admin", "operacional", "operador", "financeiro"] as UserRole[])(
    "%s não tem Home no menu",
    (role) => {
      expect(navHrefs(role)).not.toContain(HOME_NAV_ROUTE.href)
    },
  )

  it.each(["motorista", "cliente"] as UserRole[])("%s mantém a Home no menu, como antes", (role) => {
    expect(navHrefs(role)[0]).toBe(HOME_NAV_ROUTE.href)
    expect(usesLegacyHome(role, permissionsForRole(role))).toBe(true)
  })

  it("menu do admin na ordem do brief", () => {
    expect(getAllowedNavRoutes("admin").map((r) => r.label)).toEqual([
      "Monitoramento",
      "Fretes",
      "Frota",
      "Motoristas",
      "Manutenção",
      "Abastecimento",
      "Financeiro",
    ])
  })

  it("/dashboard/home segue acessível (só redireciona)", () => {
    for (const role of NON_ADMIN) expect(canAccessRoute(HOME_NAV_ROUTE.href, role)).toBe(true)
  })
})

describe("rota padrão por papel", () => {
  it.each([
    ["admin", MONITOR_ROUTE],
    ["operacional", "/dashboard/fretes"],
    ["operador", "/dashboard/fretes"],
    ["financeiro", "/dashboard/financeiro"],
    ["motorista", HOME_NAV_ROUTE.href],
    ["cliente", HOME_NAV_ROUTE.href],
  ] as [UserRole, string][])("%s → %s", (role, expected) => {
    expect(getDefaultHomeRoute(role, permissionsForRole(role))).toBe(expected)
  })

  it.each(NON_ADMIN)("rota padrão de %s é acessível (guard não entra em laço)", (role) => {
    const perms = permissionsForRole(role)
    const home = getDefaultHomeRoute(role, perms)
    expect(home).not.toBe(MONITOR_ROUTE)
    expect(canAccessRoute(home, role, perms)).toBe(true)
  })

  it.each(["", "gerente", "ADMIN_FAKE"])("papel desconhecido '%s' cai na Home, que sempre abre", (role) => {
    const r = role as UserRole
    const home = getDefaultHomeRoute(r, permissionsForRole(r))
    expect(home).toBe(HOME_NAV_ROUTE.href)
    expect(canAccessRoute(home, r, [])).toBe(true)
    expect(canAccessRoute(MONITOR_ROUTE, r, [])).toBe(false)
    expect(getAllowedNavRoutes(r, [])).toEqual([HOME_NAV_ROUTE])
  })
})
