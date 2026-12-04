import { useTranslation } from 'react-i18next'
import type { ProgressInput } from '@ceitba/career-core'
import { Badge, Button } from '@/components/ui'
import { STATE_TONE } from '../utils/states'

// This lists the subjects the student marked that are not in the plan on screen, so nothing they marked quietly disappears
export default function OutsidePlan({ items, onClear }: { items: ProgressInput[]; onClear: (subjectId: string) => void }) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="career-outside-heading" className="flex flex-col gap-2">
      <h2 id="career-outside-heading" tabIndex={-1} className="outline-hidden font-display font-bold text-h5 text-ink-primary dark:text-night-text">{t('groups.outside')}</h2>
      <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">{t('groups.outsideHint')}</p>
      <ul className="flex flex-col divide-y divide-border dark:divide-night-border rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface">
        {items.map((i) => (
          <li key={i.subjectId} className="px-3 py-2 flex items-center gap-3">
            <span className="flex-1 min-w-0 font-body text-body-sm text-ink-primary dark:text-night-text">
              <span className="font-mono text-label text-ink-secondary dark:text-night-muted mr-2">{i.subjectId}</span>{i.name ?? ''}
            </span>
            <Badge tone={STATE_TONE[i.status]}>{t(`states.${i.status}`)}</Badge>
            <Button size="sm" variant="dangerGhost" onClick={() => onClear(i.subjectId)} aria-label={t('groups.clearAria', { subject: i.name ?? i.subjectId })}>
              {t('groups.clear')}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
