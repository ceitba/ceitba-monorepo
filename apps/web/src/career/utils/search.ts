import type { CareerView } from '@ceitba/career-core'

// Search ignores case and accents, so "algebra" finds Álgebra
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function subjectMatches(id: string, name: string, query: string): boolean {
  const q = normalize(query.trim())
  return !q || normalize(id).includes(q) || normalize(name).includes(q)
}

export interface FilteredSection { section: string; ids: string[] }

/** The elective sections with only the subjects that match, dropping sections left empty */
export function filterElectiveSections(view: CareerView, query: string): { sections: FilteredSection[]; shown: number; total: number } {
  let shown = 0
  let total = 0
  const sections: FilteredSection[] = []
  for (const s of view.electiveSections) {
    total += s.ids.length
    const ids = s.ids.filter((id) => subjectMatches(id, view.subjects.get(id)?.name ?? '', query))
    shown += ids.length
    if (ids.length) sections.push({ section: s.section, ids })
  }
  return { sections, shown, total }
}
