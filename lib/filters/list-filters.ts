export type FilterValues = Record<string, string | undefined>

/** Quantos filtros diferem do valor inicial. A busca só com espaços não conta. */
export function countActiveFilters<T extends FilterValues>(values: T, initial: T): number {
  return Object.keys(initial).filter(
    (key) => (values[key] ?? "").trim() !== (initial[key] ?? "").trim(),
  ).length
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

/** Busca sem diferenciar acento nem maiúscula. Consulta vazia casa com tudo. */
export function matchesSearch(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = normalize(query)
  return q === "" || fields.some((field) => normalize(field ?? "").includes(q))
}
