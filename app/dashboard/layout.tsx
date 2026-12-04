"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardRouteGuard } from "@/components/layout/dashboard-route-guard"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { MustChangePasswordGuard } from "@/components/auth/must-change-password-guard"
import { useAuth } from "@/components/providers/auth-provider"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

async function clearStaleSessionCookie() {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" })
  } catch {
    /* ignore */
  }
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isReady, isAuthenticated, isUnavailable, retrySession } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isReady || isAuthenticated || isUnavailable) return
    void clearStaleSessionCookie().finally(() => {
      router.replace("/login")
    })
  }, [isReady, isAuthenticated, isUnavailable, router])

  if (isReady && isUnavailable) {
    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4 text-center"
      >
        <p>Não foi possível conectar ao sistema. Seu acesso continua salvo.</p>
        <Button onClick={() => void retrySession()}>Tentar novamente</Button>
      </div>
    )
  }

  if (!isReady || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-48" />
      </div>
    )
  }

  return (
    <MustChangePasswordGuard>
      <DashboardShell>
        <DashboardRouteGuard>{children}</DashboardRouteGuard>
      </DashboardShell>
    </MustChangePasswordGuard>
  )
}
