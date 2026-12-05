// Avatar fallback: the first letter of the first and last word of the name
// ("Juan de la Cruz" -> "JC", "Facundo" -> "F"). Parenthesised parts and
// words without letters (emoji, symbols) are skipped: "Ana (CEITBA)" -> "A",
// "😀 Pérez" -> "P". A name with no letters falls back to the email's first
// letter.
const LETTER = /\p{L}/u

function firstLetter(word: string): string {
  return word.match(LETTER)?.[0] ?? ''
}

export function initials(name: string | null | undefined, email: string): string {
  const words = (name ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+/)
    .filter((w) => LETTER.test(w))
  if (words.length === 0) return (firstLetter(email) || email.trim()[0] || '?').toUpperCase()
  const first = firstLetter(words[0])
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : ''
  return (first + last).toUpperCase()
}
