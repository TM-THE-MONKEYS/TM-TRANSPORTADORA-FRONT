import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Foco visível igual em todo link/botão do Início. */
export const HOME_FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/** Entrada escalonada (respeita prefers-reduced-motion no CSS). */
export function enterStyle(delayMs: number): React.CSSProperties {
  return { animationDelay: `${delayMs}ms` }
}

/** Bloco de vidro com título (h2) e ação opcional à direita. */
export function HomeSection({
  id,
  title,
  description,
  action,
  children,
  className,
  delay = 0,
}: {
  id: string
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const headingId = `home-${id}-title`
  return (
    <section
      aria-labelledby={headingId}
      className={cn("glass home-enter flex flex-col gap-4 p-5", className)}
      style={enterStyle(delay)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Erro de um bloco: não derruba os outros. */
export function HomeBlockError({
  message = "Não foi possível carregar este bloco.",
  onRetry,
  className,
}: {
  message?: string
  onRetry: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-dashed border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center",
        className,
      )}
    >
      <p className="flex flex-1 items-start gap-2 text-sm">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <span>{message}</span>
      </p>
      <Button variant="outline" size="sm" onClick={onRetry} className="self-start sm:self-auto">
        Tentar de novo
      </Button>
    </div>
  )
}
