"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, CircleCheckBig } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import type { IncompleteReason } from "@/lib/home/incomplete"
import { limitPending, PENDING_LIMIT, type PendingItem } from "@/lib/home/pending-items"
import { statusSoftClass } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"
import { PENDING_ICONS } from "./home-icons"
import { HOME_FOCUS, HomeBlockError, HomeSection } from "./home-ui"

function PendingRow({ item }: { item: PendingItem }) {
  const Icon = PENDING_ICONS[item.kind]
  return (
    <li>
      <Link
        href={item.href}
        className={cn(
          "group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-foreground/[0.04]",
          HOME_FOCUS,
        )}
      >
        <span
          className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", statusSoftClass(item.tone))}
          aria-hidden
        >
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug">
            {item.tone === "danger" ? <span className="sr-only">Urgente: </span> : null}
            {item.title}
          </span>
          {item.detail ? (
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.detail}</span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary">
          {item.actionLabel}
          <ChevronRight
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden
          />
        </span>
      </Link>
    </li>
  )
}

const INCOMPLETE_FOOTNOTE: Record<Exclude<IncompleteReason, null>, string> = {
  unavailable: "Parte dos dados não carregou: pode haver outras pendências.",
  truncated: "Lista lida em parte (limite de 100 por consulta): pode haver outras pendências.",
}

/**
 * "Precisa de você": até 5 pendências + "Ver todas (N)". Só diz "Tudo em dia"
 * com todos os dados lidos (`incomplete` nulo).
 */
export function NeedsYouList({
  items,
  isLoading,
  error,
  incomplete = null,
  onRetry,
  delay = 120,
  className,
}: {
  items: PendingItem[]
  isLoading?: boolean
  error?: unknown
  incomplete?: IncompleteReason
  onRetry: () => void
  delay?: number
  className?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const { visible, total } = limitPending(items, PENDING_LIMIT, expanded)
  return (
    <HomeSection
      id="needs-you"
      title="Precisa de você"
      delay={delay}
      className={className}
      action={
        !isLoading && !error && total > 0 ? (
          <span className="rounded-full bg-foreground/[0.06] px-2.5 py-0.5 text-xs font-medium tabular-nums">
            {total} {total === 1 ? "item" : "itens"}
          </span>
        ) : null
      }
    >
      {isLoading ? (
        <ul className="flex flex-col gap-3" aria-busy="true" aria-label="Carregando pendências">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 py-1">
              <Skeleton className="size-9 rounded-full bg-foreground/10" />
              <span className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4 bg-foreground/10" />
                <Skeleton className="h-3 w-1/3 bg-foreground/10" />
              </span>
            </li>
          ))}
        </ul>
      ) : error ? (
        <HomeBlockError message="Não foi possível carregar as pendências." onRetry={onRetry} />
      ) : visible.length === 0 && incomplete === "unavailable" ? (
        <HomeBlockError message="Não foi possível conferir todas as pendências agora." onRetry={onRetry} />
      ) : visible.length === 0 && incomplete === "truncated" ? (
        <p role="status" className="rounded-xl bg-foreground/[0.04] px-4 py-5 text-sm text-muted-foreground">
          Nenhuma pendência entre os itens lidos, mas a lista veio incompleta (limite de 100 por consulta).
        </p>
      ) : visible.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl bg-status-success/[0.07] px-4 py-5">
          <CircleCheckBig className="size-6 shrink-0 text-status-success" aria-hidden />
          <div>
            <p className="text-sm font-medium">Tudo em dia</p>
            <p className="text-sm text-muted-foreground">Nada pendente agora.</p>
          </div>
        </div>
      ) : (
        <>
          <ul id="needs-you-items" className="flex flex-col divide-y divide-border/60">{visible.map((i) => <PendingRow key={i.id} item={i} />)}</ul>
          {total > PENDING_LIMIT ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls="needs-you-items"
              className={cn(
                "-mx-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg px-2 text-sm font-medium text-primary hover:underline",
                HOME_FOCUS,
              )}
            >
              {expanded ? "Mostrar menos" : `Ver todas (${total})`}
              <ChevronDown
                className={cn("size-4 transition-transform motion-reduce:transition-none", expanded && "rotate-180")}
                aria-hidden
              />
            </button>
          ) : null}
          {incomplete ? (
            <p role="status" className="text-xs text-muted-foreground">
              {INCOMPLETE_FOOTNOTE[incomplete]}
            </p>
          ) : null}
        </>
      )}
    </HomeSection>
  )
}
