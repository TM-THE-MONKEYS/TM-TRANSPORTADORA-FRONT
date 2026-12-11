"use client"

import { useState } from "react"
import Link from "next/link"
import { Route } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useInViewOnce } from "@/hooks/use-in-view-once"
import {
  buildRouteEmbedUrl,
  getRouteEmbedKey,
  routeMapPlaceholderLabel,
  routeMapTitle,
  type RoutePlace,
  type RoutePrecision,
} from "@/lib/navigation/route-embed"
import { cn } from "@/lib/utils"

type RouteMapPreviewProps = {
  origin: RoutePlace | null | undefined
  destination: RoutePlace | null | undefined
  waypoints?: RoutePlace[]
  /** LGPD: "city" (padrão) só manda Cidade, UF; "address" inclui logradouro (só no detalhe do frete). */
  precision?: RoutePrecision
  /** Altura em px (card ~140, detalhe ~260). */
  height?: number
  /** Clique no mapa abre este link (ex.: o frete). Sem `href`, o mapa só bloqueia interação. */
  href?: string
  /** Nome acessível do link, ex. "Abrir frete FRT-0042". */
  linkLabel?: string
  className?: string
}

/** Impede que o clique no mapa ative o card clicável em volta. */
const stopCardActivation = {
  onClick: (e: React.MouseEvent) => e.stopPropagation(),
  onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation(),
}

/**
 * Mini mapa da rota, só para visualização rápida (Google Maps Embed, directions).
 * O iframe só é montado quando o bloco chega perto da tela; uma camada por cima
 * bloqueia arrastar/zoom e, com `href`, leva ao frete. Sem chave ou sem
 * origem/destino mostra "Origem → Destino" e não chama o Google.
 */
export function RouteMapPreview({
  origin,
  destination,
  waypoints,
  precision = "city",
  height = 140,
  href,
  linkLabel = "Abrir frete",
  className,
}: RouteMapPreviewProps) {
  const { ref, inView } = useInViewOnce<HTMLDivElement>()
  const [loaded, setLoaded] = useState(false)
  const src = buildRouteEmbedUrl({ apiKey: getRouteEmbedKey(), origin, destination, waypoints, precision })
  const title = routeMapTitle(origin, destination)

  return (
    <div
      ref={ref}
      className={cn("relative w-full overflow-hidden rounded-xl bg-foreground/[0.04]", className)}
      style={{ height }}
    >
      {src ? (
        <>
          {!loaded ? <Skeleton className="absolute inset-0 rounded-none bg-foreground/10" aria-hidden /> : null}
          {inView ? (
            <iframe
              src={src}
              title={title}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={-1}
              onLoad={() => setLoaded(true)}
              className={cn(
                "absolute inset-0 h-full w-full border-0 transition-opacity",
                loaded ? "opacity-100" : "opacity-0",
              )}
            />
          ) : null}
        </>
      ) : (
        <div className="flex h-full items-center justify-center gap-2 px-4 text-sm text-muted-foreground">
          <Route className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{routeMapPlaceholderLabel(origin, destination)}</span>
        </div>
      )}

      {href ? (
        <Link
          href={href}
          aria-label={linkLabel}
          className="absolute inset-0 z-10 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          {...stopCardActivation}
        />
      ) : (
        <div className="absolute inset-0 z-10" aria-hidden />
      )}
    </div>
  )
}
