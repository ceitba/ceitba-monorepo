import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { CareerView } from '@ceitba/career-core'
import { EmptyState, inputClass } from '@/components/ui'
import { filterElectiveSections } from '../utils/search'
import ElectiveGroup from './ElectiveGroup'

// Some plans list over a hundred electives and they all look alike, so the sections start folded and have their own search. The map and the list share it and only differ in how they draw each section's subjects
export default function ElectiveSections({ view, headingId, className, isOpen, renderIds }: {
  view: CareerView
  headingId: string
  className?: string
  /** Opens a section from outside, like the map's search finding a subject in it */
  isOpen?: (ids: string[]) => boolean
  renderIds: (ids: string[]) => ReactNode
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const { sections, shown, total } = useMemo(() => filterElectiveSections(view, query), [view, query])

  if (view.electiveSections.length === 0) return null
  return (
    <section className={`flex flex-col gap-4 ${className ?? ''}`} aria-labelledby={headingId}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <h2 id={headingId} className="font-display font-bold text-h5 text-ink-primary dark:text-night-text sm:mr-auto">{t('groups.electives')}</h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('groups.electivesSearch')}
          aria-label={t('groups.electivesSearch')}
          className={inputClass({ className: 'sm:w-72!' })}
        />
      </div>
      <p className="font-mono text-label text-ink-secondary dark:text-night-muted" aria-live="polite">
        {query.trim() ? t('groups.electivesShown', { count: shown, total }) : t('groups.electivesTotal', { count: total })}
      </p>
      {sections.length === 0 ? (
        <EmptyState compact title={t('groups.electivesNone', { query: query.trim() })} />
      ) : sections.map((s) => (
        // Sections start folded. While the student searches here, every section left has a match, so I open them all
        <ElectiveGroup key={s.section || '-'} section={s.section} count={s.ids.length} open={!!query.trim() || !!isOpen?.(s.ids)}>
          {renderIds(s.ids)}
        </ElectiveGroup>
      ))}
    </section>
  )
}
