import { useTranslation } from 'react-i18next'
import HomeTile, { TileCta } from './HomeTile'

// The tools as bento tiles. The scheduler is the wide brand tile; the others
// are standard small tiles. Apuntes and the AI assistants are capability-gated:
// HomePage decides whether they render.

const SchedulerIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
)

const NewsletterIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)

const ApuntesIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <line x1="9" y1="7" x2="16" y2="7" />
    <line x1="9" y1="11" x2="14" y2="11" />
  </svg>
)

const AiIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <path d="M12 7l1.2 2.6L16 11l-2.8 1.4L12 15l-1.2-2.6L8 11l2.8-1.4z" />
  </svg>
)

// A week of classes drawn with the scheduler's own subject colors: [column, row, rows tall, color].
const WEEK: Array<[number, number, number, number]> = [
  [1, 1, 2, 1], [3, 1, 2, 1], [2, 2, 1, 3], [4, 2, 1, 3],
  [1, 3, 1, 4], [5, 3, 1, 4], [2, 4, 1, 2], [4, 4, 1, 6],
]
const SUBJECT_BG = [
  '', 'bg-subject_color_1', 'bg-subject_color_2', 'bg-subject_color_3',
  'bg-subject_color_4', 'bg-subject_color_5', 'bg-subject_color_6',
]

export function SchedulerTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <HomeTile
      to="/scheduler"
      labelledBy="home-scheduler-heading"
      brand
      className={`gap-5 p-6 sm:p-8 bg-primary dark:bg-primary-700 text-white ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="home-scheduler-heading" className="font-display font-bold text-h4">
            {t('apps.scheduler.label')}
          </h2>
          <p className="font-body text-body-sm text-primary-100 mt-2 max-w-md">
            {t('apps.scheduler.description')}
          </p>
        </div>
        <span className="shrink-0 text-primary-200"><SchedulerIcon /></span>
      </div>
      <div aria-hidden="true" className="grid grid-cols-5 grid-rows-4 gap-1.5 h-24">
        {WEEK.map(([col, row, span, color], i) => (
          <span
            key={i}
            className={`rounded-xs ${SUBJECT_BG[color]}`}
            style={{ gridColumn: col, gridRow: `${row} / span ${span}` }}
          />
        ))}
      </div>
      <TileCta label={t('apps.scheduler.cta')} className="pt-0 text-white" />
    </HomeTile>
  )
}

function SmallAppTile({
  to,
  id,
  label,
  description,
  cta,
  icon,
  colorVar,
  className = '',
}: {
  to: string
  id: string
  label: string
  description: string
  cta: string
  icon: React.ReactNode
  colorVar: string
  className?: string
}) {
  return (
    <HomeTile to={to} labelledBy={id} className={`gap-3 p-6 bg-white dark:bg-night-surface ${className}`}>
      <span
        className="w-11 h-11 rounded-card flex items-center justify-center text-primary-800 shrink-0"
        style={{ backgroundColor: `var(${colorVar})` }}
      >
        {icon}
      </span>
      <h2
        id={id}
        className="font-display font-bold text-h5 text-ink-primary dark:text-night-text group-hover:text-primary transition-colors duration-150"
      >
        {label}
      </h2>
      <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted line-clamp-4">
        {description}
      </p>
      <TileCta label={cta} className="text-primary dark:text-primary-300" />
    </HomeTile>
  )
}

export function NewsletterTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <SmallAppTile
      to="/newsletter"
      id="home-newsletter-heading"
      label={t('apps.newsletter.label')}
      description={t('apps.newsletter.description')}
      cta={t('apps.newsletter.cta')}
      icon={<NewsletterIcon />}
      colorVar="--dept-color-nautica"
      className={className}
    />
  )
}

export function ApuntesTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <SmallAppTile
      to="/apuntes"
      id="home-apuntes-heading"
      label={t('apps.apuntes.label')}
      description={t('apps.apuntes.description')}
      cta={t('apps.apuntes.cta')}
      icon={<ApuntesIcon />}
      colorVar="--dept-color-infra"
      className={className}
    />
  )
}

export function AiTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <SmallAppTile
      to="/ia"
      id="home-ai-heading"
      label={t('apps.ai.label')}
      description={t('apps.ai.description')}
      cta={t('apps.ai.cta')}
      icon={<AiIcon />}
      colorVar="--dept-color-media"
      className={className}
    />
  )
}
