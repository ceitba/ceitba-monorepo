import { useTranslation } from 'react-i18next'
import type { CareerColumn } from '@ceitba/career-core'

// This builds labels like "1º año · 2º cuatr." for a map column or list group
export function useColumnLabel(): (c: Pick<CareerColumn, 'year' | 'semester'>) => string {
  const { t } = useTranslation()
  return (c) => t('groups.column', { year: t('groups.yearN', { year: c.year }), semester: t('groups.semester', { semester: c.semester }) })
}

// This builds labels like "2º cuatrimestre de 2026"
export function useTermLabel(): (term: { year: number; period: number }) => string {
  const { t } = useTranslation()
  return (term) => t('term', { year: term.year, period: term.period })
}
