import { useTranslation } from 'react-i18next'
import type { CareerColumn, CareerView } from '@ceitba/career-core'
import { Badge, Button } from '@/components/ui'
import { STATE_TONE } from '../utils/states'
import { useColumnLabel } from './labels'

// This lists the plan by year and term, then electives by section. Phones always get this view
export default function CareerList({ view, showStates, onOpen, onMarkColumn }: {
  view: CareerView
  showStates: boolean
  onOpen: (id: string) => void
  onMarkColumn?: (c: CareerColumn) => void
}) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()

  const rows = (ids: string[]) => (
    <ul className="flex flex-col divide-y divide-border dark:divide-night-border rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface">
      {ids.map((id) => {
        const s = view.subjects.get(id)!
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onOpen(id)}
              aria-label={t('detail.open', { subject: `${id} ${s.name}` })}
              className="w-full min-h-[44px] px-3 py-2.5 flex items-center gap-3 text-left hover:bg-surface dark:hover:bg-night-raised focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
              <span className="flex-1 min-w-0">
                <span className="font-mono text-label text-ink-secondary dark:text-night-muted mr-2">{id}</span>
                <span className="font-body text-body-sm font-semibold text-ink-primary dark:text-night-text">{s.name}</span>
                {s.prerequisites.length > 0 && (
                  <span className="block font-body text-[0.75rem] text-ink-secondary dark:text-night-muted mt-0.5">
                    {t('detail.prerequisites')}: {s.prerequisites.join(', ')}
                  </span>
                )}
              </span>
              {showStates && <Badge tone={STATE_TONE[s.state]}>{t(`states.${s.state}`)}</Badge>}
            </button>
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className="flex flex-col gap-6">
      {view.columns.map((c) => (
        <section key={c.key} aria-label={columnLabel(c)}>
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">{columnLabel(c)}</h2>
            {onMarkColumn && (
              <Button size="sm" variant="ghost" onClick={() => onMarkColumn(c)} aria-label={t('groups.markTermAria', { term: columnLabel(c) })}>
                {t('groups.markTerm')}
              </Button>
            )}
          </div>
          {rows(c.ids)}
        </section>
      ))}
      {view.electiveSections.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="career-list-electives">
          <h2 id="career-list-electives" className="font-display font-bold text-h5 text-ink-primary dark:text-night-text">{t('groups.electives')}</h2>
          {view.electiveSections.map((s) => (
            <div key={s.section || '-'}>
              <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-2">{s.section || t('groups.other')}</h3>
              {rows(s.ids)}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
