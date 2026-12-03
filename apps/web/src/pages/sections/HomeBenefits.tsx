import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBenefits } from '../../hooks/useContent'
import SeeAllButton from '../../components/SeeAllButton'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import { benefitCategoryName } from '../../utils/benefits'
import BenefitIcon from './BenefitIcon'
import HomeTile from './HomeTile'

// Bento tile previewing the benefit categories (from the API); each one opens
// the Beneficios page.
export default function HomeBenefits({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es'
  const { data, loading, error, reload } = useBenefits()
  const categories = data ?? []

  return (
    <HomeTile labelledBy="home-benefits-heading" className={`gap-4 p-6 bg-white dark:bg-night-surface ${className}`}>
      <div>
        <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">
          {t('home.benefits.eyebrow')}
        </span>
        <h2
          id="home-benefits-heading"
          className="font-display font-bold text-h5 text-ink-primary dark:text-night-text mt-1"
        >
          {t('home.benefits.title')}
        </h2>
      </div>

      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="flex flex-col gap-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </LoadingRegion>
      ) : (
        <ul className="flex flex-col gap-2 animate-fade-in">
          {categories.slice(0, 4).map((cat) => (
            <li key={cat.slug}>
              <Link
                to="/benefits"
                className="flex items-center gap-3 min-h-[44px] rounded-xs px-2 -mx-2 hover:bg-primary-50 dark:hover:bg-night-raised transition-colors duration-150"
              >
                <span
                  className="w-8 h-8 rounded-card flex items-center justify-center text-primary-800 shrink-0"
                  style={{ backgroundColor: `var(${cat.colorVar})` }}
                >
                  <BenefitIcon slug={cat.slug} size={18} />
                </span>
                <span className="font-body text-body-sm text-ink-primary dark:text-night-text">
                  {benefitCategoryName(cat.slug, cat, lang, t)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto">
        <SeeAllButton to="/benefits" label={t('home.benefits.seeAll')} />
      </div>
    </HomeTile>
  )
}
