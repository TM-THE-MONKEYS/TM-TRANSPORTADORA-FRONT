"use client"

import { useAuth } from "@/components/providers/auth-provider"
import { resolveDriverIdForUser } from "@/lib/drivers/resolve-driver"
import { formatHomeDate, greetingLine } from "@/lib/home/greeting"
import { homeKindFor, quickActionsFor } from "@/lib/home/quick-actions"
import { getUserRoleLabel } from "@/lib/navigation/user-role-labels"
import { hasPermission, PERMISSIONS } from "@/lib/rbac/permissions"
import { AdminHome } from "./home-admin"
import { DriverHome } from "./home-driver"
import { FinanceHome } from "./home-finance"
import { HomeGreeting } from "./home-greeting"
import { HomeLayout } from "./home-layout"
import { OpsHome } from "./home-ops"
import { QuickActions } from "./quick-actions"

/** Início: escolhe a versão pelo papel. Nunca tela em branco. */
export function HomeView() {
  const { user } = useAuth()
  if (!user) return null

  const now = new Date()
  const greeting = {
    title: greetingLine(now, user.name),
    dateLabel: formatHomeDate(now),
    roleLabel: getUserRoleLabel(user.role),
  }
  const actions = quickActionsFor(user.role, user.permissions)
  const kind = homeKindFor(user.role)

  switch (kind) {
    case "admin":
      return <AdminHome greeting={greeting} actions={actions} />
    case "ops":
      return <OpsHome greeting={greeting} actions={actions} />
    case "finance":
      return <FinanceHome greeting={greeting} actions={actions} />
    case "driver":
      return (
        <DriverHome
          greeting={greeting}
          actions={actions}
          driverId={resolveDriverIdForUser(user, [])}
          canStatus={hasPermission(user.permissions, user.role, PERMISSIONS.freightStatus)}
        />
      )
    default:
      // Cliente e papel desconhecido (D3): saudação + atalhos, sem dados.
      return (
        <HomeLayout
          greeting={
            <HomeGreeting
              {...greeting}
              phrase={actions.length > 0 ? "Escolha por onde começar." : "Seu acesso ainda não tem módulos liberados. Fale com o administrador."}
            />
          }
          main={actions.length > 0 ? <QuickActions actions={actions} title="Atalhos" delay={60} /> : null}
        />
      )
  }
}
