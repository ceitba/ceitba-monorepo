import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CareerView, SubjectState } from '@ceitba/career-core'
import { Badge, Button } from '@/components/ui'
import { STATE_TONE } from '../utils/states'
import { useColumnLabel } from './labels'

const ORDER: SubjectState[] = ['PASSED', 'FINAL_PENDING', 'IN_PROGRESS', 'AVAILABLE', 'BLOCKED']
const AVAILABLE_PREVIEW = 8

// The "Cómo venís" block shows passed credits, how many subjects are in each state, what the student can take, and the elective credits still owed
export default function Summary({ view, onOpen }: { view: CareerView; onOpen: (id: string) => void }) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()
  const { summary } = view
  const [showAll, setShowAll] = useState(false)
  const listId = useId()
  // Without any progress almost every elective is available, so the list ran past a thousand pixels. I show the plan's own subjects first and cut the list until the student asks for the rest
  const available = useMemo(
    () => [...summary.available].sort((a, b) => Number(!view.subjects.get(a)!.curricular) - Number(!view.subjects.get(b)!.curricular)),
    [summary.available, view.subjects],
  )
  const shown = showAll ? available : available.slice(0, AVAILABLE_PREVIEW)
  return (
    <section aria-labelledby="career-summary-heading" className="rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface p-5 flex flex-col gap-5">
      <h2 id="career-summary-heading" className="font-display font-bold text-h4 text-ink-primary dark:text-night-text">{t('summary.heading')}</h2>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-56 shrink-0">
          <p className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">{t('summary.passedCredits')}</p>
          <p className="font-display font-bold text-h2 text-ink-primary dark:text-night-text tabular-nums">{summary.passedCredits}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {ORDER.map((s) => (
              <li key={s}><Badge tone={STATE_TONE[s]}>{t(`states.${s}`)} · {summary.countByState[s]}</Badge></li>
            ))}
          </ul>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-2">{t('summary.available')}</h3>
          {summary.available.length === 0 ? (
            <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">{t('summary.availableNone')}</p>
          ) : (
            <>
            <ul id={listId} className="flex flex-wrap gap-2">
              {shown.map((id) => {
                const s = view.subjects.get(id)!
                return (
                  <li key={id}>
                    <Button variant="outline" size="sm" textCase="text" onClick={() => onOpen(id)}>
                      <span className="font-mono text-label text-ink-secondary dark:text-night-muted mr-1.5">{id}</span>{s.name}
                    </Button>
                  </li>
                )
              })}
            </ul>
            {available.length > AVAILABLE_PREVIEW && (
              <Button variant="ghost" size="sm" className="mt-2" aria-expanded={showAll} aria-controls={listId} onClick={() => setShowAll((v) => !v)}>
                {showAll ? t('summary.availableLess') : t('summary.availableMore', { total: available.length })}
              </Button>
            )}
            </>
          )}
        </div>
        {summary.electiveGroups.length > 0 && (
          <div className="lg:w-72 shrink-0">
            <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-2">{t('summary.electives')}</h3>
            <ul className="flex flex-col gap-3">
              {summary.electiveGroups.map((g) => (
                <li key={g.section}>
                  <p className="font-body text-body-sm font-semibold text-ink-primary dark:text-night-text">{g.section}</p>
                  <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">
                    {g.remaining > 0 ? t('summary.electiveRemaining', { count: g.remaining }) : t('summary.electiveDone')}
                  </p>
                  <p className="font-mono text-label text-ink-secondary dark:text-night-muted">
                    {t('summary.electiveProgress', { passed: g.passed, required: g.required, when: columnLabel(g) })}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
