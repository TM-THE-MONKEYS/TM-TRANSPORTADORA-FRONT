/**
 * Qual Início cada papel vê e quais ações rápidas ele tem. Puro.
 * Esconder botão não é autorização: o back e o guard continuam valendo.
 */
import {
  getAllowedNavRoutes,
  hasPermission,
  HOME_NAV_ROUTE,
  isAdminRole,
  PERMISSIONS,
} from "@/lib/rbac/permissions"
import type { UserRole } from "@/types"

export type HomeKind = "admin" | "ops" | "finance" | "driver" | "basic"

/** Cliente e papel desconhecido: saudação + atalhos do menu, sem dados (D3). */
export function homeKindFor(role: UserRole | string | undefined): HomeKind {
  if (isAdminRole(role)) return "admin"
  switch (String(role ?? "").toLowerCase()) {
    case "operacional":
    case "operador":
      return "ops"
    case "financeiro":
      return "finance"
    case "motorista":
      return "driver"
    default:
      return "basic"
  }
}

export type QuickActionIcon = "freight" | "fuel" | "maintenance" | "truck" | "entry" | "cashflow" | "list" | "module"

export interface QuickAction {
  id: string
  label: string
  href: string
  icon: QuickActionIcon
}

export const QUICK_ACTIONS_LIMIT = 4

const NEW_FREIGHT: QuickAction = { id: "novo-frete", label: "Novo frete", href: "/dashboard/fretes/novo", icon: "freight" }
const NEW_FUEL: QuickAction = { id: "abastecimento", label: "Registrar abastecimento", href: "/dashboard/abastecimento?novo=1", icon: "fuel" }
const NEW_MAINTENANCE: QuickAction = { id: "manutencao", label: "Agendar manutenção", href: "/dashboard/manutencao?novo=1", icon: "maintenance" }
const NEW_TRUCK: QuickAction = { id: "novo-caminhao", label: "Novo caminhão", href: "/dashboard/frota/novo", icon: "truck" }
const NEW_ENTRY: QuickAction = { id: "novo-lancamento", label: "Novo lançamento", href: "/dashboard/financeiro?novo=1", icon: "entry" }
const CASH_FLOW: QuickAction = { id: "fluxo", label: "Ver fluxo de caixa", href: "/dashboard/financeiro", icon: "cashflow" }
const MY_FREIGHTS: QuickAction = { id: "meus-fretes", label: "Meus fretes", href: "/dashboard/fretes", icon: "list" }

export function quickActionsFor(role: UserRole, permissions: string[] = []): QuickAction[] {
  const can = (p: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) => hasPermission(permissions, role, p)
  const kind = homeKindFor(role)
  const out: QuickAction[] = []

  if (kind === "admin" || kind === "ops") {
    if (can(PERMISSIONS.freightWrite)) out.push(NEW_FREIGHT, NEW_FUEL)
    if (can(PERMISSIONS.fleetWrite)) out.push(NEW_MAINTENANCE)
    if (kind === "admin" && can(PERMISSIONS.fleetWrite)) out.push(NEW_TRUCK)
  } else if (kind === "finance") {
    if (can(PERMISSIONS.financeRead)) out.push(NEW_ENTRY, CASH_FLOW)
  } else if (kind === "driver") {
    if (can(PERMISSIONS.freightStatus)) out.push(NEW_FUEL)
    if (can(PERMISSIONS.freightRead)) out.push(MY_FREIGHTS)
  } else {
    for (const r of getAllowedNavRoutes(role, permissions)) {
      if (r.href === HOME_NAV_ROUTE.href) continue
      out.push({ id: r.href, label: r.label, href: r.href, icon: "module" })
    }
  }
  return out.slice(0, QUICK_ACTIONS_LIMIT)
}
