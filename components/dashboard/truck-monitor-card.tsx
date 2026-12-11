"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { formatDistanceToNow, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  AlertTriangle,
  CircleOff,
  CirclePause,
  Clock,
  ExternalLink,
  Route,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { ClickableListCard } from "@/components/shared/clickable-list-card"
import { RouteMapPreview } from "@/components/shared/route-map-preview"
import {
  MONITOR_STATE_LABELS,
  monitorStateShowsRouteMap,
  type AttentionFlag,
  type MonitorState,
  type MonitorTruck,
} from "@/lib/fleet/monitor-status"
import { EXTERNAL_LINK_PROPS, googleMapsUrl, wazeUrl } from "@/lib/navigation/route-links"
import { freightRoutePlaces } from "@/lib/navigation/route-embed"
import { formatDateBR } from "@/lib/format/dates"
import {
  MONITOR_STATE_TONE,
  statusAccentClass,
  statusDotClass,
  statusSoftClass,
} from "@/lib/ui/status-colors"
import { cn } from "@/lib/utils"
import type { FreightOrder } from "@/types"

export const MONITOR_STATE_ICONS: Record<MonitorState, LucideIcon> = {
  em_viagem: Truck,
  aguardando_inicio: Clock,
  parado: CirclePause,
  manutencao: Wrench,
  inativo: CircleOff,
}

function shortDate(ymd?: string): string {
  return ymd ? formatDateBR(ymd).slice(0, 5) : ""
}

function flagLabel(flag: AttentionFlag): string {
  switch (flag.kind) {
    case "manutencao":
      return flag.date ? `Manutenção em ${shortDate(flag.date)}` : "Manutenção prevista"
    case "cnh_vencida":
      return "CNH vencida"
    case "cnh_vencendo":
      return `CNH vence em ${shortDate(flag.date)}`
  }
}

function updatedAgo(iso?: string): string | null {
  if (!iso) return null
  try {
    return `Atualizado ${formatDistanceToNow(parseISO(iso), { locale: ptBR, addSuffix: true })}`
  } catch {
    return null
  }
}

/** Impede que clique/teclado nos botões internos abra o card inteiro. */
const stopCardActivation = {
  onClick: (e: React.MouseEvent) => e.stopPropagation(),
  onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation(),
}

function TripDetails({ freight, driverName }: { freight: FreightOrder; driverName?: string }) {
  const stops = freight.stops?.length ?? 0
  return (
    <div className="space-y-1 text-sm">
      <p className="truncate font-medium">{driverName ?? "Motorista não informado"}</p>
      <p className="flex items-center gap-1.5 text-muted-foreground">
        <Route className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="truncate">
          {freight.origin_city}/{freight.origin_state} → {freight.destination_city}/
          {freight.destination_state}
          {stops > 0 ? ` · +${stops} ${stops === 1 ? "parada" : "paradas"}` : ""}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {freight.code}
        {freight.km_inicial != null ? ` · KM inicial ${freight.km_inicial.toLocaleString("pt-BR")}` : ""}
      </p>
    </div>
  )
}

function TripActions({ freight }: { freight: FreightOrder }) {
  const dest = { city: freight.destination_city, state: freight.destination_state }
  const place = `${freight.destination_city}/${freight.destination_state}`
  const waze = wazeUrl(dest)
  const maps = googleMapsUrl(dest)
  const btn = "h-11 flex-1 px-3 sm:h-9 sm:flex-none"
  return (
    <div className="flex flex-wrap gap-2" {...stopCardActivation}>
      {waze ? (
        <Button asChild variant="outline" size="sm" className={btn}>
          <a href={waze} {...EXTERNAL_LINK_PROPS} aria-label={`Abrir destino ${place} no Waze (nova aba)`}>
            Waze
            <ExternalLink aria-hidden />
          </a>
        </Button>
      ) : null}
      {maps ? (
        <Button asChild variant="outline" size="sm" className={btn}>
          <a href={maps} {...EXTERNAL_LINK_PROPS} aria-label={`Abrir destino ${place} no Google Maps (nova aba)`}>
            Google Maps
            <ExternalLink aria-hidden />
          </a>
        </Button>
      ) : null}
      <Button asChild variant="ghost" size="sm" className={btn}>
        <Link href={`/dashboard/fretes/${freight.id}`}>Ver frete</Link>
      </Button>
    </div>
  )
}

function StateBody({ item }: { item: MonitorTruck }) {
  const { state, freight, truck } = item
  const km = `${truck.mileage_km.toLocaleString("pt-BR")} km`

  if (monitorStateShowsRouteMap(state) && freight) {
    const ago = updatedAgo(freight.updated_at)
    return (
      <>
        <TripDetails freight={freight} driverName={item.driverName} />
        <RouteMapPreview
          {...freightRoutePlaces(freight)}
          height={140}
          href={`/dashboard/fretes/${freight.id}`}
          linkLabel={`Abrir frete ${freight.code}`}
        />
        {state === "aguardando_inicio" ? (
          <p className="text-xs text-muted-foreground">Motorista ainda não registrou o KM inicial.</p>
        ) : ago ? (
          <p className="text-xs text-muted-foreground">{ago}</p>
        ) : null}
        <TripActions freight={freight} />
      </>
    )
  }
  if (state === "em_viagem") {
    return <p className="text-sm text-muted-foreground">Frete não localizado na lista · {km}</p>
  }
  if (state === "manutencao") {
    const date = item.flags.find((f) => f.kind === "manutencao")?.date
    return (
      <p className="text-sm text-muted-foreground">
        {date ? `Previsão ${formatDateBR(date)} · ` : ""}
        {km}
      </p>
    )
  }
  if (state === "inativo") {
    return <p className="text-sm text-muted-foreground">Fora de operação · {km}</p>
  }
  return <p className="text-sm text-muted-foreground">Sem viagem · {km}</p>
}

export function TruckMonitorCard({ item }: { item: MonitorTruck }) {
  const router = useRouter()
  const { truck, state } = item
  const tone = MONITOR_STATE_TONE[state]
  const Icon = MONITOR_STATE_ICONS[state]
  // Em manutenção a data já aparece no corpo; não repete o selo.
  const flags = item.flags.filter((f) => !(state === "manutencao" && f.kind === "manutencao"))

  return (
    <li className="list-none">
      <ClickableListCard
        onActivate={() => router.push(`/dashboard/frota/${truck.id}`)}
        className={cn("h-full", state === "inativo" && "opacity-75")}
        accent={<div className={cn("absolute left-0 top-0 h-full w-1", statusAccentClass(tone))} />}
      >
        <CardContent className="flex h-full flex-col gap-3 p-4 pl-5">
          <div className="flex items-start justify-between gap-3">
            <span
              className={cn(
                "inline-flex max-w-[60%] items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium",
                statusSoftClass(tone),
              )}
            >
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", statusDotClass(tone))} aria-hidden />
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="leading-tight">{MONITOR_STATE_LABELS[state]}</span>
            </span>
            <div className="min-w-0 text-right">
              <h3 className="text-lg font-semibold leading-tight tracking-tight">{truck.plate}</h3>
              <p className="truncate text-xs text-muted-foreground">
                {truck.brand} {truck.model}
              </p>
            </div>
          </div>

          <StateBody item={item} />

          {flags.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Atenção">
              {flags.map((flag) => (
                <li
                  key={flag.kind}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                    statusSoftClass("warning"),
                  )}
                >
                  <AlertTriangle className="h-3 w-3" aria-hidden />
                  {flagLabel(flag)}
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </ClickableListCard>
    </li>
  )
}
