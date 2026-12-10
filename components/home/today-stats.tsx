import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import type { TodayStat } from "@/lib/home/today-stats"
import { statusSoftClass } from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"
import { STAT_ICONS } from "./home-icons"
import { enterStyle, HOME_FOCUS, HomeBlockError } from "./home-ui"

const GRID = "grid grid-cols-2 gap-3 lg:grid-cols-4"

function StatTile({ stat }: { stat: TodayStat }) {
  const Icon = STAT_ICONS[stat.icon]
  const isMoney = typeof stat.value === "string"
  return (
    <Link
      href={stat.href}
      aria-label={`${stat.label}: ${stat.value}${stat.hint ? `, ${stat.hint}` : ""}`}
      className={cn(
        "glass glass-interactive group flex min-h-[7.25rem] w-full flex-col justify-between gap-4 p-4 md:p-5",
        HOME_FOCUS,
      )}
    >
      <span className="flex items-start gap-2.5">
        <span
          className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", statusSoftClass(stat.tone))}
          aria-hidden
        >
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1 pt-1.5 text-sm font-medium leading-tight text-muted-foreground">
          {stat.label}
        </span>
        <ArrowUpRight
          className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden
        />
      </span>
      <span className="block">
        <span
          className={cn(
            "block font-semibold leading-none tracking-tight tabular-nums",
            isMoney ? "text-2xl md:text-3xl" : "text-3xl",
          )}
        >
          {stat.value}
        </span>
        {stat.hint ? <span className="mt-1.5 block text-xs text-muted-foreground">{stat.hint}</span> : null}
      </span>
    </Link>
  )
}

/** Bloco "Hoje": 4 números, cada um leva ao lugar certo. */
export function TodayStats({
  stats,
  isLoading,
  error,
  onRetry,
  note,
}: {
  stats: TodayStat[]
  isLoading?: boolean
  error?: unknown
  onRetry: () => void
  note?: string | null
}) {
  return (
    <section aria-labelledby="home-today-title" className="home-enter flex flex-col gap-3" style={enterStyle(60)}>
      <h2 id="home-today-title" className="text-sm font-medium text-muted-foreground">
        Hoje
      </h2>
      {isLoading ? (
        <div className={GRID} aria-busy="true" aria-label="Carregando números de hoje">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass flex min-h-[7.25rem] flex-col justify-between p-4 md:p-5">
              <span className="flex items-center gap-2.5">
                <Skeleton className="size-8 rounded-full bg-foreground/10" />
                <Skeleton className="h-4 w-20 bg-foreground/10" />
              </span>
              <Skeleton className="h-8 w-14 bg-foreground/10" />
            </div>
          ))}
        </div>
      ) : error ? (
        <HomeBlockError message="Não foi possível carregar os números de hoje." onRetry={onRetry} />
      ) : (
        <ul className={GRID}>
          {stats.map((s) => (
            <li key={s.key} className="flex">
              <StatTile stat={s} />
            </li>
          ))}
        </ul>
      )}
      {note ? (
        <p role="status" className="text-xs text-muted-foreground">
          {note}
        </p>
      ) : null}
    </section>
  )
}
