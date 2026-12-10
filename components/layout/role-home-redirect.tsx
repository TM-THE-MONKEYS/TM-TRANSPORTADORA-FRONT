"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/providers/auth-provider"
import { HomeHub } from "@/components/dashboard/home-hub"
import { getDefaultHomeRoute, HOME_NAV_ROUTE } from "@/lib/rbac/permissions"

/**
 * `/dashboard/home`: motorista, cliente e papel desconhecido continuam vendo a
 * Home antiga; admin, operacional e financeiro vão ao seu primeiro módulo.
 */
export function RoleHomeRedirect() {
  const { user, isReady } = useAuth()
  const router = useRouter()
  const target = user ? getDefaultHomeRoute(user.role, user.permissions) : null

  useEffect(() => {
    if (!isReady || !target || target === HOME_NAV_ROUTE.href) return
    router.replace(target)
  }, [isReady, target, router])

  if (target === HOME_NAV_ROUTE.href) return <HomeHub />
  return null
}
