// This gives a Date as YYYY-MM-DD in Argentina, the zone the API uses for terms
export function todayInArgentina(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
