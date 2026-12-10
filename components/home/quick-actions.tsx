import Link from "next/link"
import type { QuickAction } from "@/lib/home/quick-actions"
import { cn } from "@/lib/utils"
import { QUICK_ACTION_ICONS } from "./home-icons"
import { HOME_FOCUS, HomeSection } from "./home-ui"

/** Ações rápidas: a primeira é a principal (cheia), as demais em vidro. */
export function QuickActions({
  actions,
  title = "Ações rápidas",
  delay = 160,
  size = "default",
  className,
}: {
  actions: QuickAction[]
  title?: string
  delay?: number
  /** `lg`: alvos maiores (motorista). */
  size?: "default" | "lg"
  className?: string
}) {
  if (actions.length === 0) return null
  return (
    <HomeSection id="quick-actions" title={title} delay={delay} className={className}>
      <ul className={cn("grid gap-2", size === "lg" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-1" : "grid-cols-2 lg:grid-cols-1")}>
        {actions.map((a, i) => {
          const Icon = QUICK_ACTION_ICONS[a.icon]
          const primary = i === 0
          return (
            <li key={a.id} className="flex">
              <Link
                href={a.href}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] motion-reduce:active:scale-100",
                  size === "lg" ? "min-h-14 py-3 text-base" : "min-h-12 py-2.5",
                  primary
                    ? "liquid-control bg-primary text-primary-foreground hover:bg-primary/90"
                    : "glass-subtle glass-interactive",
                  HOME_FOCUS,
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg",
                    primary ? "bg-primary-foreground/15" : "bg-primary/10 text-primary",
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 leading-tight">{a.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </HomeSection>
  )
}
