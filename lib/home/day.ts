/**
 * Datas da Home em dias corridos locais (sem fuso): `YYYY-MM-DD` do back
 * comparado com o "hoje" do aparelho.
 */

/** Dia corrido (inteiro) de uma data `YYYY-MM-DD` (ignora hora, se houver). */
export function dayNumber(ymd: string | null | undefined): number | null {
  if (!ymd) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd)
  if (!m) return null
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
}

export function todayNumber(now: Date): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
}

/** Dias de hoje até a data (0 = hoje, negativo = passou). `null` sem data válida. */
export function daysUntil(ymd: string | null | undefined, now: Date): number | null {
  const day = dayNumber(ymd)
  return day == null ? null : day - todayNumber(now)
}

/** `YYYY-MM-DD` local de hoje + `offset` dias. */
export function ymdFromToday(now: Date, offset = 0): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${mm}-${dd}`
}

/** "18/12" a partir de `YYYY-MM-DD`. */
export function shortDayMonth(ymd: string | null | undefined): string {
  const m = ymd ? /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd) : null
  return m ? `${m[3]}/${m[2]}` : ""
}
