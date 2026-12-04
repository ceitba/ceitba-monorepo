// Avatar fallback: the first letters of the first and last word of the name
// ("Juan de la Cruz" -> "JC", "Facundo" -> "F"). A missing or blank name
// falls back to the email's first letter.
export function initials(name: string | null | undefined, email: string): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return (email.trim()[0] ?? '?').toUpperCase()
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}
