import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { newsletterPath } from '../../newsletter/paths'
import { schedulerPath } from '../../scheduler/paths'

export default function HeroSection() {
  const { t } = useTranslation()

  return (
    <section
      className="relative overflow-hidden bg-primary-50 dark:bg-night-navy py-12 lg:py-16"
      aria-labelledby="hero-heading"
    >
      {/* Decorative oversized wordmark */}
      <span
        aria-hidden="true"
        className="absolute -right-4 top-1/2 -translate-y-1/2 font-display font-extrabold leading-none text-primary opacity-[0.06] dark:opacity-[0.09] pointer-events-none select-none"
        style={{ fontSize: 'clamp(7rem, 20vw, 17rem)' }}
      >
        CEITBA
      </span>

      <div className="container-content relative">
        <div className="max-w-2xl animate-fade-in">
          <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">
            {t('hero.eyebrow')}
          </span>
          <h1
            id="hero-heading"
            className="font-display text-h2 sm:text-h1 lg:text-display font-extrabold text-primary mt-2 mb-4 tracking-tight"
          >
            {t('hero.title')}
          </h1>
          <p className="font-body text-body-lg text-ink-primary dark:text-night-text font-semibold mb-4 leading-snug">
            {t('hero.subtitle')}
          </p>
          <p className="font-body text-body text-ink-secondary dark:text-night-muted">
            {t('hero.description')}
          </p>
          {/* The scheduler is the most used tool: one click from the top. */}
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to={schedulerPath('/')} className={buttonClass()}>
              {t('hero.ctaScheduler')}
            </Link>
            <Link to={newsletterPath('/events')} className={buttonClass({ variant: 'outline' })}>
              {t('hero.ctaEvents')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
