/**
 * Datas da Home em dias corridos de America/Sao_Paulo. O back manda prazos,
 * vencimentos e CNH como `YYYY-MM-DD` (dia civil de São Paulo); o "hoje"
 * também é o de São Paulo, não o do aparelho nem o UTC: às 22h de SP já é
 * amanhã em UTC, e um aparelho em outro fuso veria outro dia.
 */

export const BUSINESS_TIME_ZONE = "America/Sao_Paulo"

const businessDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** `YYYY-MM-DD` do instante `d` no calendário de São Paulo. */
export function businessYmd(d: Date): string {
  const parts = Object.fromEntries(businessDayFormat.formatToParts(d).map((p) => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** Data-hora com fuso explícito (`...T..Z` ou `...T..-03:00`). */
const ZONED_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/

/**
 * Dia corrido (inteiro) de uma data. `YYYY-MM-DD` vale como está; data-hora
 * com fuso vira o dia de São Paulo daquele instante.
 */
export function dayNumber(ymd: string | null | undefined): number | null {
  if (!ymd) return null
  const value = ZONED_DATETIME.test(ymd) ? businessYmd(new Date(ymd)) : ymd
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!m) return null
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
}

/** Dia corrido de hoje em São Paulo. */
export function todayNumber(now: Date): number {
  return dayNumber(businessYmd(now)) as number
}

/** Dias de hoje até a data (0 = hoje, negativo = passou). `null` sem data válida. */
export function daysUntil(ymd: string | null | undefined, now: Date): number | null {
  const day = dayNumber(ymd)
  return day == null ? null : day - todayNumber(now)
}

/** `YYYY-MM-DD` de hoje em São Paulo + `offset` dias. */
export function ymdFromToday(now: Date, offset = 0): string {
  return new Date((todayNumber(now) + offset) * 86_400_000).toISOString().slice(0, 10)
}

/** "18/12" a partir de `YYYY-MM-DD`. */
export function shortDayMonth(ymd: string | null | undefined): string {
  const m = ymd ? /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd) : null
  return m ? `${m[3]}/${m[2]}` : ""
}
