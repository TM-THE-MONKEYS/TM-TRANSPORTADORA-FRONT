import { Skeleton } from "@/components/ui/skeleton"
import { enterStyle } from "./home-ui"

/** Saudação + data + papel + frase do dia (aria-live). */
export function HomeGreeting({
  title,
  dateLabel,
  roleLabel,
  phrase,
  aside,
}: {
  title: string
  dateLabel: string
  roleLabel?: string | null
  /** `null` enquanto carrega (skeleton). */
  phrase: string | null
  aside?: React.ReactNode
}) {
  return (
    <header className="home-enter flex flex-col gap-3 md:flex-row md:items-end md:justify-between" style={enterStyle(0)}>
      <div className="min-w-0 space-y-1.5">
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {dateLabel}
          {roleLabel ? <span aria-hidden> · </span> : null}
          {roleLabel ? <span className="sr-only">, perfil </span> : null}
          {roleLabel}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        <div aria-live="polite" className="min-h-6">
          {phrase == null ? (
            <Skeleton className="mt-1 h-5 w-64 max-w-full bg-foreground/10" />
          ) : (
            <p className="text-base text-muted-foreground">{phrase}</p>
          )}
        </div>
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  )
}
