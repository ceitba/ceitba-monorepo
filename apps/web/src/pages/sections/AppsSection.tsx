import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCapability } from '../../hooks/useCapability'

interface AppCardProps {
  href: string
  label: string
  description: string
  cta: string
  icon: React.ReactNode
  colorVar: string
  // The scheduler's card: full width, color panel beside the text from sm up.
  featured?: boolean
}

function AppCard({ href, label, description, cta, icon, colorVar, featured = false }: AppCardProps) {
  const className = `group flex ${featured ? 'flex-col sm:flex-row' : 'flex-col'} rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface shadow-card hover:shadow-card-hover transition-shadow duration-200 overflow-hidden`
  const body = (
    <>
      <div
        className={`flex items-center justify-center ${featured ? 'h-28 sm:h-auto sm:w-2/5 sm:min-h-[12rem] shrink-0' : 'h-24 sm:h-32'}`}
        style={{ backgroundColor: `var(${colorVar})` }}
        aria-hidden="true"
      >
        <div className="text-primary-800">
          {icon}
        </div>
      </div>
      <div className={`flex flex-col flex-1 gap-3 ${featured ? 'p-6 sm:p-8 sm:justify-center' : 'p-5'}`}>
        <h3 className={`font-display font-bold ${featured ? 'text-h4' : 'text-h5'} text-ink-primary dark:text-night-text group-hover:text-primary transition-colors duration-150`}>
          {label}
        </h3>
        <p className={`font-body ${featured ? 'text-body max-w-xl' : 'text-body-sm flex-1'} text-ink-secondary dark:text-night-muted`}>
          {description}
        </p>
        <div className="flex items-center gap-1.5 font-mono text-label uppercase tracking-widest text-primary font-bold">
          {cta}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </div>
      </div>
    </>
  )
  return <Link to={href} className={className}>{body}</Link>
}

const SchedulerIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="8" y1="14" x2="8" y2="14" strokeWidth="2.5" />
    <line x1="12" y1="14" x2="12" y2="14" strokeWidth="2.5" />
    <line x1="16" y1="14" x2="16" y2="14" strokeWidth="2.5" />
    <line x1="8" y1="18" x2="8" y2="18" strokeWidth="2.5" />
    <line x1="12" y1="18" x2="12" y2="18" strokeWidth="2.5" />
  </svg>
)

const CareerIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="6" height="4" rx="1" />
    <rect x="2" y="15" width="6" height="4" rx="1" />
    <rect x="16" y="9" width="6" height="4" rx="1" />
    <path d="M8 5c4 0 4 6 8 6" />
    <path d="M8 17c4 0 4-6 8-6" />
  </svg>
)

const NewsletterIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)

const AiIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <path d="M12 7l1.2 2.6L16 11l-2.8 1.4L12 15l-1.2-2.6L8 11l2.8-1.4z" />
  </svg>
)

const ApuntesIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <line x1="9" y1="7" x2="16" y2="7" />
    <line x1="9" y1="11" x2="14" y2="11" />
  </svg>
)

export default function AppsSection() {
  const { t } = useTranslation()
  // Apuntes is capability-gated; logged out, it shows once it's enabled for everyone.
  const { enabled: apuntesEnabled } = useCapability('apuntes')
  const { enabled: aiEnabled } = useCapability('asistentes_ia')
  // The cards under the featured scheduler.
  const cards = 2 + (apuntesEnabled ? 1 : 0) + (aiEnabled ? 1 : 0)
  const cols = cards === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : cards === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'

  return (
    <section className="py-section-mobile lg:py-section bg-white dark:bg-night-raised" aria-labelledby="apps-heading">
      <div className="container-content">
        <div className="mb-8">
          <h2 id="apps-heading" className="font-display font-bold text-h3 text-ink-primary dark:text-night-text mb-2">
            {t('apps.sectionTitle')}
          </h2>
          <p className="font-body text-body text-ink-secondary dark:text-night-muted">
            {t('apps.sectionSubtitle')}
          </p>
        </div>
        <AppCard
          featured
          href="/scheduler"
          label={t('apps.scheduler.label')}
          description={t('apps.scheduler.description')}
          cta={t('apps.scheduler.cta')}
          icon={<SchedulerIcon />}
          colorVar="--dept-color-it"
        />
        <div className={`grid grid-cols-1 gap-4 mt-4 ${cols}`}>
          <AppCard
            href="/carrera"
            label={t('apps.career.label')}
            description={t('apps.career.description')}
            cta={t('apps.career.cta')}
            icon={<CareerIcon />}
            colorVar="--dept-color-media"
          />
          <AppCard
            href="/newsletter"
            label={t('apps.newsletter.label')}
            description={t('apps.newsletter.description')}
            cta={t('apps.newsletter.cta')}
            icon={<NewsletterIcon />}
            colorVar="--dept-color-nautica"
          />
          {apuntesEnabled && (
            <AppCard
              href="/apuntes"
              label={t('apps.apuntes.label')}
              description={t('apps.apuntes.description')}
              cta={t('apps.apuntes.cta')}
              icon={<ApuntesIcon />}
              colorVar="--dept-color-infra"
            />
          )}
          {aiEnabled && (
            <AppCard
              href="/ia"
              label={t('apps.ai.label')}
              description={t('apps.ai.description')}
              cta={t('apps.ai.cta')}
              icon={<AiIcon />}
              colorVar="--dept-color-media"
            />
          )}
        </div>
      </div>
    </section>
  )
}
