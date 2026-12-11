/**
 * Mini mapa da rota (Google Maps Embed API, modo directions).
 * Grátis e sem limite de cota segundo o Google; a chave é pública
 * (`NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY`) e deve ser restrita por domínio.
 *
 * Só vão na URL os lugares: nada de cliente, motorista, placa, código ou id.
 * LGPD: por padrão só "Cidade, UF, Brasil" (`precision: "city"`); logradouro e
 * bairro só com `precision: "address"` (detalhe do frete).
 */
import type { FreightOrder } from "@/types"

/** Host fixo: nunca vem de dado do usuário ou da API. */
export const ROUTE_EMBED_BASE_URL = "https://www.google.com/maps/embed/v1/directions"

/** Limite do Embed API para `waypoints`. */
export const ROUTE_EMBED_MAX_WAYPOINTS = 20

export type RoutePlace = {
  city?: string | null
  state?: string | null
  street?: string | null
  neighborhood?: string | null
}

/** "city" = só Cidade, UF (padrão: cards e Home); "address" = com logradouro (detalhe). */
export type RoutePrecision = "city" | "address"

export type FreightRoutePlaces = {
  origin: RoutePlace
  destination: RoutePlace
  waypoints: RoutePlace[]
}

/** Chave do Embed (vazia = sem mapa, só placeholder). */
export function getRouteEmbedKey(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY ?? "").trim()
}

/**
 * "Cidade, UF, Brasil" (padrão). Com `precision: "address"` e logradouro:
 * "Rua X, Bairro, Cidade, UF, Brasil". `null` se faltar cidade ou UF.
 */
export function formatRoutePlaceQuery(
  place: RoutePlace | null | undefined,
  precision: RoutePrecision = "city",
): string | null {
  const city = place?.city?.trim()
  const state = place?.state?.trim()
  if (!city || !state) return null
  if (precision === "city") return `${city}, ${state}, Brasil`
  const street = place?.street?.trim()
  const neighborhood = place?.neighborhood?.trim()
  return [street, street ? neighborhood : undefined, city, state, "Brasil"].filter(Boolean).join(", ")
}

/** "Curitiba/PR" ou `null`. */
export function formatRoutePlaceLabel(place: RoutePlace | null | undefined): string | null {
  const city = place?.city?.trim()
  const state = place?.state?.trim()
  return city && state ? `${city}/${state}` : null
}

/** Título acessível do iframe: "Rota de Curitiba/PR a Porto Alegre/RS". */
export function routeMapTitle(origin: RoutePlace | null | undefined, destination: RoutePlace | null | undefined): string {
  const from = formatRoutePlaceLabel(origin)
  const to = formatRoutePlaceLabel(destination)
  if (from && to) return `Rota de ${from} a ${to}`
  return "Rota do frete"
}

/** Texto do placeholder: "Curitiba/PR → Porto Alegre/RS" ou "Origem → Destino". */
export function routeMapPlaceholderLabel(
  origin: RoutePlace | null | undefined,
  destination: RoutePlace | null | undefined,
): string {
  return `${formatRoutePlaceLabel(origin) ?? "Origem"} → ${formatRoutePlaceLabel(destination) ?? "Destino"}`
}

/**
 * URL do iframe, ou `null` (sem chave, sem origem ou sem destino):
 * nesse caso o componente mostra o placeholder e não chama o Google.
 */
export function buildRouteEmbedUrl(input: {
  apiKey: string | null | undefined
  origin: RoutePlace | null | undefined
  destination: RoutePlace | null | undefined
  waypoints?: RoutePlace[]
  /** Padrão "city" (LGPD). */
  precision?: RoutePrecision
}): string | null {
  const key = input.apiKey?.trim()
  if (!key) return null
  const precision = input.precision ?? "city"
  const origin = formatRoutePlaceQuery(input.origin, precision)
  const destination = formatRoutePlaceQuery(input.destination, precision)
  if (!origin || !destination) return null

  const params = [
    `key=${encodeURIComponent(key)}`,
    `origin=${encodeURIComponent(origin)}`,
    `destination=${encodeURIComponent(destination)}`,
  ]
  const waypoints = (input.waypoints ?? [])
    .map((w) => formatRoutePlaceQuery(w, precision))
    .filter((w): w is string => w != null)
    .slice(0, ROUTE_EMBED_MAX_WAYPOINTS)
  if (waypoints.length > 0) {
    params.push(`waypoints=${waypoints.map(encodeURIComponent).join("%7C")}`)
  }
  params.push("mode=driving")
  return `${ROUTE_EMBED_BASE_URL}?${params.join("&")}`
}

/** Origem, paradas (em ordem) e destino do frete, só com campos de lugar. */
export function freightRoutePlaces(
  freight: Pick<
    FreightOrder,
    | "origin_city"
    | "origin_state"
    | "origin_street"
    | "origin_neighborhood"
    | "destination_city"
    | "destination_state"
    | "destination_street"
    | "destination_neighborhood"
    | "stops"
  >,
): FreightRoutePlaces {
  return {
    origin: {
      city: freight.origin_city,
      state: freight.origin_state,
      street: freight.origin_street,
      neighborhood: freight.origin_neighborhood,
    },
    destination: {
      city: freight.destination_city,
      state: freight.destination_state,
      street: freight.destination_street,
      neighborhood: freight.destination_neighborhood,
    },
    waypoints: [...(freight.stops ?? [])]
      .sort((a, b) => a.sequence - b.sequence)
      .map((s) => ({ city: s.city, state: s.state, street: s.street, neighborhood: s.neighborhood })),
  }
}
