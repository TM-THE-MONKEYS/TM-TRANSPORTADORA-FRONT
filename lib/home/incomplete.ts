/**
 * Quando os dados do Início estão incompletos. Puro: o "Precisa de você"
 * nunca diz "Tudo em dia" sem ter lido tudo.
 */

/** `unavailable` = alguma fonte falhou; `truncated` = alguma lista passou de uma página. */
export type IncompleteReason = "unavailable" | "truncated" | null

export function incompleteReason(input: { unavailable: boolean; truncated: boolean }): IncompleteReason {
  if (input.unavailable) return "unavailable"
  if (input.truncated) return "truncated"
  return null
}

/** Nota do bloco "Hoje" do admin e do Monitoramento. `null` = dados completos. */
export function monitorIncompleteNote(m: {
  hasError: boolean
  detailsUnavailable: boolean
  freightsTruncated: boolean
  driversTruncated: boolean
}): string | null {
  if (m.hasError) return null
  const notes: string[] = []
  if (m.detailsUnavailable) {
    notes.push("Detalhes das viagens indisponíveis no momento; os números usam o status dos caminhões.")
  }
  const cut = [
    m.freightsTruncated ? "fretes ativos (mais de 100 por status)" : null,
    m.driversTruncated ? "motoristas (mais de 100; CNHs fora da lista não aparecem)" : null,
  ].filter(Boolean)
  if (cut.length > 0) notes.push(`Lista incompleta: ${cut.join(" e ")}.`)
  return notes.length > 0 ? notes.join(" ") : null
}
