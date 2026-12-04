import { useTranslation } from 'react-i18next'
import type { ProgressInput, ProgressStatus } from '@ceitba/career-core'
import { Button } from '@/components/ui'
import { useTermLabel } from './labels'

// A new term started and these subjects are still marked Cursando from an earlier one. Each answer saves at once, so the banner shrinks as the student answers and goes away with the last one
export default function RolloverBanner({ items, onAnswer }: {
  items: ProgressInput[]
  onAnswer: (subjectId: string, status: ProgressStatus | null) => void
}) {
  const { t } = useTranslation()
  const termLabel = useTermLabel()
  return (
    <section aria-labelledby="career-rollover-heading" className="rounded-card border border-accent dark:border-accent-700 bg-accent-50 dark:bg-accent-900/20 p-5 flex flex-col gap-4">
      <div>
        <h2 id="career-rollover-heading" className="font-display font-bold text-h5 text-ink-primary dark:text-night-text">{t('rollover.title')}</h2>
        <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">{t('rollover.body')}</p>
      </div>
      <ul className="flex flex-col divide-y divide-accent-100 dark:divide-accent-900/40">
        {items.map((i) => (
          <li key={i.subjectId} className="py-3 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-body text-body-sm font-semibold text-ink-primary dark:text-night-text">
                <span className="font-mono text-label text-ink-secondary dark:text-night-muted mr-1.5">{i.subjectId}</span>{i.name ?? i.subjectId}
              </p>
              <p className="font-mono text-label text-ink-secondary dark:text-night-muted">{t('rollover.since', { term: termLabel({ year: i.year!, period: i.period! }) })}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => onAnswer(i.subjectId, 'PASSED')}>{t('rollover.passed')}</Button>
              <Button size="sm" variant="outline" onClick={() => onAnswer(i.subjectId, 'FINAL_PENDING')}>{t('rollover.finalPending')}</Button>
              <Button size="sm" variant="ghost" onClick={() => onAnswer(i.subjectId, 'IN_PROGRESS')}>{t('rollover.still')}</Button>
              <Button size="sm" variant="ghost" onClick={() => onAnswer(i.subjectId, null)}>{t('rollover.dropped')}</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
