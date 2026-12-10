"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/providers/auth-provider"
import { getDefaultHomeRoute } from "@/lib/rbac/permissions"

/** `/dashboard/home` saiu do menu: leva cada papel ao seu primeiro módulo. */
export function RoleHomeRedirect() {
  const { user, isReady } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isReady || !user) return
    router.replace(getDefaultHomeRoute(user.role, user.permissions))
  }, [isReady, user, router])

  return null
}
