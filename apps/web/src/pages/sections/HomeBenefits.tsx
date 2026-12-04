import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBenefits } from '../../hooks/useContent'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import { benefitCategoryName } from '../../utils/benefits'
import BenefitIcon from './BenefitIcon'
import HomeTile from './HomeTile'

// Bento tile previewing the benefit categories (from the API): icon, name and
// the category's first highlight. Each one opens the Beneficios page.
export default function HomeBenefits({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es'
  const { data, loading, error, reload } = useBenefits()
  const categories = data ?? []

  return (
    <HomeTile labelledBy="home-benefits-heading" tone="soft" className={`hv-bg--dots ${className}`}>
      <div>
        <p className="hv-eyebrow">{t('home.benefits.eyebrow')}</p>
        <h2 id="home-benefits-heading" className="hv-h2" style={{ marginTop: 8 }}>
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
        <ul className="flex flex-col animate-fade-in">
          {categories.slice(0, 4).map((cat) => {
            const highlight = (lang === 'en' ? cat.highlightsEn : cat.highlightsEs)[0]
            return (
              <li key={cat.slug}>
                <Link to="/benefits" className="hv-row hv-row--benefit">
                  <span className="hv-icon hv-icon--sm" aria-hidden="true">
                    <BenefitIcon slug={cat.slug} size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-tight">{benefitCategoryName(cat.slug, cat, lang, t)}</span>
                    {highlight && <span className="hv-row__sub">{highlight}</span>}
                  </span>
                  <span className="hv-row__chev" aria-hidden="true">›</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <Link to="/benefits" className="hv-link">
        {t('home.benefits.seeAll')} <span aria-hidden="true">→</span>
      </Link>
    </HomeTile>
  )
}
