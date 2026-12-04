// One solid color per article category, shared by the category's cover
// placeholder (cards, article hero) and the home's newsletter carousel. Same
// hue families as CategoryBadge, so a cover and its badge always match; white
// text reads on all of them.
export const CATEGORY_COLOR: Record<string, string> = {
  Académico: '#00558A',
  Campus: '#B45309',
  Cultura: '#047857',
  Tecnología: '#6D28D9',
  Deportes: '#C2410C',
  Organizaciones: '#0369A1',
  General: '#475569',
}

export const categoryColor = (category: string | null | undefined) =>
  CATEGORY_COLOR[category ?? ''] ?? CATEGORY_COLOR.General
