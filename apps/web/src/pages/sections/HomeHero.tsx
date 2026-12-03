import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import HomeTile from './HomeTile'

// The bento's lead tile: who the CEITBA is, with the page's one primary action
// (the scheduler, the most used tool) and a way down to "Sumate".
export default function HomeHero({ className = '' }: { className?: string }) {
  const { t } = useTranslation()

  return (
    <HomeTile
      labelledBy="hero-heading"
      className={`relative justify-between gap-8 p-6 sm:p-10 bg-primary-50 dark:bg-night-navy animate-fade-in ${className}`}
    >
      {/* Decorative oversized wordmark */}
      <span
        aria-hidden="true"
        className="absolute -right-4 -bottom-6 font-display font-extrabold leading-none text-primary opacity-[0.06] dark:opacity-[0.09] pointer-events-none select-none"
        style={{ fontSize: 'clamp(6rem, 14vw, 12rem)' }}
      >
        CEITBA
      </span>

      <div className="relative">
        <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">
          {t('hero.eyebrow')}
        </span>
        <h1
          id="hero-heading"
          className="font-display text-h2 sm:text-h1 lg:text-display font-extrabold lg:font-extrabold text-primary mt-2 mb-4 tracking-tight"
        >
          {t('hero.title')}
        </h1>
        <p className="font-body text-body-lg text-ink-primary dark:text-night-text font-semibold mb-3 leading-snug max-w-xl">
          {t('hero.subtitle')}
        </p>
        <p className="font-body text-body text-ink-secondary dark:text-night-muted max-w-xl">
          {t('hero.description')}
        </p>
      </div>

      <div className="relative flex flex-wrap gap-3">
        <Link to="/scheduler" className={buttonClass({ variant: 'primary' })}>
          {t('hero.ctaScheduler')}
        </Link>
        <a href="#home-join" className={buttonClass({ variant: 'outline' })}>
          {t('hero.ctaJoin')}
        </a>
      </div>
    </HomeTile>
  )
}
