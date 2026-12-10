/**
 * Etapa 1 do mapa: links de navegação externos (sem API key, sem SDK).
 * Só o destino (cidade/UF) vai na URL: nada de cliente, motorista, placa ou id.
 */
export type RouteDestination = {
  city?: string | null
  state?: string | null
}

/** "Cidade, UF, Brasil" ou `null` se faltar cidade ou UF. */
export function formatDestinationQuery(dest: RouteDestination): string | null {
  const city = dest.city?.trim()
  const state = dest.state?.trim()
  if (!city || !state) return null
  return `${city}, ${state}, Brasil`
}

export function wazeUrl(dest: RouteDestination): string | null {
  const q = formatDestinationQuery(dest)
  if (!q) return null
  return `https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`
}

export function googleMapsUrl(dest: RouteDestination): string | null {
  const q = formatDestinationQuery(dest)
  if (!q) return null
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`
}

/** Atributos fixos de link externo seguro (nova aba, sem opener/referrer). */
export const EXTERNAL_LINK_PROPS = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const
