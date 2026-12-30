// Calendário civil. Instantes em ms UTC; datas locais como YYYY-MM-DD.
const formatters = new Map<string, Intl.DateTimeFormat>()

/** Lança RangeError se o fuso IANA for inválido. */
export function localDate(utcMs: number, tz: string): string {
  let f = formatters.get(tz)
  if (!f) formatters.set(tz, (f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })))
  const parts = Object.fromEntries(f.formatToParts(utcMs).map(p => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** Dias civis de `a` até `b` (negativo se b vier antes). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000)
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * 86_400_000).toISOString().slice(0, 10)
}
