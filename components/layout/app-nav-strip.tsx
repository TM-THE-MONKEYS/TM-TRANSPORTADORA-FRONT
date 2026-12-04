"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { useActiveRoute } from "@/hooks/use-active-route"
import { useAuth } from "@/components/providers/auth-provider"
import { getAllowedNavRoutes } from "@/lib/rbac/permissions"
import { getNavIcon } from "@/lib/navigation/nav-icons"
import { cn } from "@/lib/utils"

export function AppNavStrip() {
  const { user } = useAuth()
  const routes = user
    ? getAllowedNavRoutes(user.role, user.permissions).map((route) => ({
        ...route,
        icon: getNavIcon(route.href),
      }))
    : []

  return (
    <nav
      className="overflow-x-auto border-t border-border/50 text-chrome-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Módulos"
    >
      <div className="flex h-12 min-w-max items-center gap-1 px-4 md:px-6">
        {routes.map((route) => (
          <NavStripItem
            key={route.href}
            href={route.href}
            label={route.label}
            Icon={route.icon}
          />
        ))}
      </div>
    </nav>
  )
}

function NavStripItem({
  href,
  label,
  Icon,
}: {
  href: string
  label: string
  Icon: LucideIcon
}) {
  const active = useActiveRoute(href)

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active
          ? "liquid-control bg-primary/10 font-medium text-[color-mix(in_oklab,var(--primary)_60%,var(--foreground))]"
          : "text-foreground/85 hover:bg-foreground/5 hover:text-foreground",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {label}
    </Link>
  )
}
