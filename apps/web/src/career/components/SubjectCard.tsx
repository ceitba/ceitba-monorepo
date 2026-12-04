import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { CareerSubject } from '@ceitba/career-core'
import { Badge } from '@/components/ui'
import { cardDomId } from '../utils/dom'
import { STATE_TONE } from '../utils/states'

// Each subject in the map is a button that opens its detail. Hover or focus highlights what it needs and what it unlocks
export default function SubjectCard({ subject: s, highlight, showState, style, onOpen, onFocusChange, describedBy }: {
  subject: CareerSubject
  highlight: string
  showState: boolean
  style?: CSSProperties
  onOpen: () => void
  onFocusChange: (on: boolean) => void
  describedBy?: string
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      id={cardDomId(s.id)}
      onClick={onOpen}
      onMouseEnter={() => onFocusChange(true)}
      onMouseLeave={() => onFocusChange(false)}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      aria-describedby={describedBy}
      className={`career-card ${showState ? `career-st-${s.state}` : ''} ${highlight} text-left flex flex-col gap-0.5 pl-3 pr-2 py-2 rounded-card border bg-white dark:bg-night-surface focus:outline-hidden focus-visible:ring-2 focus-visible:ring-accent`}
      style={style}
    >
      <span className="flex items-center justify-between gap-1 font-mono text-label text-ink-secondary dark:text-night-muted">
        {s.id}
        {(highlight === 'is-up' || highlight === 'is-down') && (
          <span className="uppercase tracking-widest text-ink-primary dark:text-night-text">
            <span aria-hidden="true">{highlight === 'is-up' ? '↑ ' : '↓ '}</span>{t(highlight === 'is-up' ? 'map.cueUp' : 'map.cueDown')}
          </span>
        )}
      </span>
      <span className="font-body text-body-sm font-semibold leading-snug text-ink-primary dark:text-night-text line-clamp-2">{s.name}</span>
      <span className="mt-auto flex flex-wrap items-center gap-1">
        {showState && <Badge tone={STATE_TONE[s.state]}>{t(`states.${s.state}`)}</Badge>}
        {s.creditsRequired > 0 && (
          <span className="font-mono text-label italic text-ink-secondary dark:text-night-muted">{t('detail.creditsRequired', { count: s.creditsRequired })}</span>
        )}
      </span>
    </button>
  )
}
