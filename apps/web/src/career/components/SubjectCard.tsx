import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { CareerSubject } from '@ceitba/career-core'
import { Badge } from '@/components/ui'
import { cardDomId } from '../utils/dom'
import { STATE_TONE } from '../utils/states'

// Each subject in the map is a button that opens its detail. Hover or focus highlights what it needs and what it unlocks
export default function SubjectCard({ subject: s, highlight, showState, style, onOpen, onFocusChange }: {
  subject: CareerSubject
  highlight: string
  showState: boolean
  style?: CSSProperties
  onOpen: () => void
  onFocusChange: (on: boolean) => void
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
      className={`career-card ${showState ? `career-st-${s.state}` : ''} ${highlight} overflow-hidden text-left flex flex-col gap-1 pl-3 pr-2 py-2 rounded-card border bg-white dark:bg-night-surface focus:outline-hidden focus-visible:ring-2 focus-visible:ring-accent`}
      style={style}
    >
      <span
        className="career-card-code shrink-0 flex items-center justify-between gap-1 font-mono text-label text-ink-secondary dark:text-night-muted"
        style={{ '--code-len': Math.max(1, s.id.length) } as CSSProperties}
      >
        <span className="career-card-id min-w-0 truncate">{s.id}</span>
        {(highlight === 'is-up' || highlight === 'is-down') && (
          <span className="shrink-0 whitespace-nowrap text-ink-primary dark:text-night-text">
            <span aria-hidden="true">{highlight === 'is-up' ? '↑' : '↓'}</span>
            <span className="career-card-cue">{' '}{t(highlight === 'is-up' ? 'map.cueUp' : 'map.cueDown')}</span>
          </span>
        )}
      </span>
      <span className="career-card-name shrink-0 font-body text-body-sm font-semibold leading-snug text-ink-primary dark:text-night-text line-clamp-2">{s.name}</span>
      <span className="career-card-foot mt-auto shrink-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        {showState && <Badge tone={STATE_TONE[s.state]} className="career-card-badge">{t(`states.${s.state}`)}</Badge>}
        {s.creditsRequired > 0 && (
          <span className="whitespace-nowrap font-mono text-label text-ink-secondary dark:text-night-muted">
            <span aria-hidden="true">{t('map.creditsRequiredShort', { count: s.creditsRequired })}</span>
            <span className="sr-only">{t('detail.creditsRequired', { count: s.creditsRequired })}</span>
          </span>
        )}
      </span>
    </button>
  )
}
