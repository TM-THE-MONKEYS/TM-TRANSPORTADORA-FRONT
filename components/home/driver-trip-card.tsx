"use client"

import Link from "next/link"
import { ArrowRight, CalendarClock, Flag, MapPin, Navigation, Package, Play, Truck, UserX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FreightStatusBadge } from "@/components/fretes/freight-status-badge"
import { RouteMapPreview } from "@/components/shared/route-map-preview"
import { formatDateBR } from "@/lib/format/dates"
import { daysUntil } from "@/lib/home/day"
import { driverTripAction } from "@/lib/home/driver-trip"
import { formatFreightRouteShort } from "@/lib/freight/route-label"
import { EXTERNAL_LINK_PROPS, googleMapsUrl, wazeUrl } from "@/lib/navigation/route-links"
import { freightRoutePlaces } from "@/lib/navigation/route-embed"
import { cn } from "@/lib/utils"
import type { FreightOrder } from "@/types"
import { HOME_FOCUS, HomeBlockError, HomeSection } from "./home-ui"

function deadlineLabel(f: FreightOrder): { text: string; late: boolean } | null {
  if (!f.deadline_at) return null
  const d = daysUntil(f.deadline_at, new Date())
  const date = formatDateBR(f.deadline_at)
  if (d == null) return { text: `Prazo ${date}`, late: false }
  if (d < 0) return { text: `Prazo venceu em ${date}`, late: true }
  if (d === 0) return { text: "Entrega hoje", late: false }
  if (d === 1) return { text: "Entrega amanhã", late: false }
  return { text: `Entrega até ${date}`, late: false }
}

function RouteLine({ freight }: { freight: FreightOrder }) {
  const stops = freight.stops ?? []
  const points = [
    { key: "o", label: `${freight.origin_city}/${freight.origin_state}`, kind: "origin" as const },
    ...stops.map((s) => ({ key: s.id, label: `${s.city}/${s.state}`, kind: "stop" as const })),
    { key: "d", label: `${freight.destination_city}/${freight.destination_state}`, kind: "destination" as const },
  ]
  return (
    <ol className="relative flex flex-col gap-3" aria-label="Rota">
      {points.map((p, i) => (
        <li key={p.key} className="relative flex items-center gap-3">
          {i < points.length - 1 ? (
            <span className="absolute left-[0.6875rem] top-6 h-[calc(100%-0.25rem)] w-px bg-border" aria-hidden />
          ) : null}
          <span
            className={cn(
              "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full",
              p.kind === "destination" ? "bg-primary text-primary-foreground" : "border border-border bg-card",
            )}
            aria-hidden
          >
            {p.kind === "destination" ? (
              <Flag className="size-3" />
            ) : (
              <span className={cn("rounded-full bg-muted-foreground", p.kind === "origin" ? "size-2" : "size-1.5")} />
            )}
          </span>
          <span className="min-w-0">
            <span className="sr-only">
              {p.kind === "origin" ? "Origem: " : p.kind === "stop" ? "Parada: " : "Destino: "}
            </span>
            <span className={cn("block truncate", p.kind === "stop" ? "text-sm text-muted-foreground" : "text-lg font-semibold tracking-tight")}>
              {p.label}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Card grande "Sua viagem": rota, prazo e ações com alvo ≥ 44 px. */
export function DriverTripCard({
  linked,
  current,
  upcoming,
  upcomingTotal,
  isLoading,
  error,
  onRetry,
  canStatus,
  onStart,
  onFinish,
}: {
  linked: boolean
  current: FreightOrder | null
  upcoming: FreightOrder[]
  upcomingTotal: number
  isLoading?: boolean
  error?: unknown
  onRetry: () => void
  canStatus: boolean
  onStart: (f: FreightOrder) => void
  onFinish: (f: FreightOrder) => void
}) {
  if (!linked) {
    return (
      <HomeSection id="trip" title="Sua viagem" delay={60}>
        <div className="flex items-start gap-3 rounded-xl bg-foreground/[0.04] p-4">
          <UserX className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div>
            <p className="font-medium">Seu usuário ainda não está vinculado a um motorista</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Peça ao administrador para vincular seu usuário.</p>
          </div>
        </div>
      </HomeSection>
    )
  }

  if (isLoading) {
    return (
      <HomeSection id="trip" title="Sua viagem" delay={60}>
        <div className="space-y-3" aria-busy="true" aria-label="Carregando sua viagem">
          <Skeleton className="h-7 w-2/3 bg-foreground/10" />
          <Skeleton className="h-7 w-1/2 bg-foreground/10" />
          <div className="grid gap-2 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 rounded-xl bg-foreground/10" />
            ))}
          </div>
        </div>
      </HomeSection>
    )
  }

  if (error) {
    return (
      <HomeSection id="trip" title="Sua viagem" delay={60}>
        <HomeBlockError message="Não foi possível carregar sua viagem." onRetry={onRetry} />
      </HomeSection>
    )
  }

  if (!current) {
    return (
      <HomeSection id="trip" title="Sua viagem" delay={60}>
        <div className="flex items-start gap-3 rounded-xl bg-foreground/[0.04] p-4">
          <Truck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div>
            <p className="font-medium">Nenhuma viagem atribuída</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Quando um frete for atribuído a você, ele aparece aqui.</p>
          </div>
        </div>
      </HomeSection>
    )
  }

  const action = canStatus ? driverTripAction(current) : "details"
  const deadline = deadlineLabel(current)
  const dest = { city: current.destination_city, state: current.destination_state }
  const waze = wazeUrl(dest)
  const gmaps = googleMapsUrl(dest)

  return (
    <HomeSection
      id="trip"
      title="Sua viagem"
      delay={60}
      action={<FreightStatusBadge status={current.status} />}
    >
      <div className="flex flex-col gap-5">
        <RouteLine freight={current} />

        <RouteMapPreview
          {...freightRoutePlaces(current)}
          height={180}
          href={`/dashboard/fretes/${current.id}`}
          linkLabel={`Abrir frete ${current.code}`}
        />

        <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Frete</dt>
            <Package className="size-4 text-muted-foreground" aria-hidden />
            <dd className="font-medium">{current.code}</dd>
          </div>
          {deadline ? (
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Prazo</dt>
              <CalendarClock className={cn("size-4", deadline.late ? "text-status-danger" : "text-muted-foreground")} aria-hidden />
              <dd className={cn(deadline.late && "font-medium text-status-danger")}>{deadline.text}</dd>
            </div>
          ) : null}
          {current.cargo_description ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <dt className="sr-only">Carga</dt>
              <dd className="truncate text-muted-foreground">{current.cargo_description}</dd>
            </div>
          ) : null}
        </dl>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
          {action === "start" ? (
            <Button size="lg" className="h-12 px-4 text-base" onClick={() => onStart(current)}>
              <Play aria-hidden />
              Iniciar viagem
            </Button>
          ) : action === "finish" ? (
            <Button size="lg" className="h-12 px-4 text-base" onClick={() => onFinish(current)}>
              <MapPin aria-hidden />
              Registrar chegada
            </Button>
          ) : (
            <Button asChild size="lg" className="h-12 px-4 text-base">
              <Link href={`/dashboard/fretes/${current.id}`}>Ver frete</Link>
            </Button>
          )}
          {waze ? (
            <Button asChild variant="outline" size="lg" className="h-12 px-4">
              <a href={waze} {...EXTERNAL_LINK_PROPS} aria-label="Abrir rota no Waze (nova aba)">
                <Navigation aria-hidden />
                Waze
              </a>
            </Button>
          ) : null}
          {gmaps ? (
            <Button asChild variant="outline" size="lg" className="h-12 px-4">
              <a href={gmaps} {...EXTERNAL_LINK_PROPS} aria-label="Abrir rota no Google Maps (nova aba)">
                <MapPin aria-hidden />
                Google Maps
              </a>
            </Button>
          ) : null}
        </div>

        {upcoming.length > 0 ? (
          <div className="border-t border-border/60 pt-4">
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Próximas</h3>
            <ul className="flex flex-col">
              {upcoming.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/dashboard/fretes/${f.id}`}
                    className={cn(
                      "-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-foreground/[0.04]",
                      HOME_FOCUS,
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{formatFreightRouteShort(f)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {f.deadline_at ? formatDateBR(f.deadline_at) : f.code}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <Link
          href="/dashboard/fretes"
          className={cn("-mx-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg px-2 text-sm font-medium text-primary hover:underline", HOME_FOCUS)}
        >
          Ver meus fretes{upcomingTotal > upcoming.length ? ` (${upcomingTotal + 1})` : ""}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </HomeSection>
  )
}
