import { useTranslation } from 'react-i18next'
import { useDepartments } from '../../hooks/useContent'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import HomeTile from './HomeTile'

// Bento tile with the CEITBA departments (from the API) as a directory: one
// row each with its department color as a bar, the name and a one-line
// summary (departments.<slug>.short). The rows share the tile's height.
export default function HomeDepartments({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useDepartments()
  const departments = data ?? []

  return (
    <HomeTile labelledBy="departments-heading" className={`hv-depts ${className}`}>
      <h2 id="departments-heading" className="hv-eyebrow">{t('departments.sectionTitle')}</h2>
      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="hv-dept-list">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}
        </LoadingRegion>
      ) : (
        <ul className="hv-dept-list animate-fade-in">
          {departments.map((dept) => (
            <li key={dept.slug} className="hv-dept" title={t(`departments.${dept.slug}.description`)}>
              <span className="hv-dept__bar" style={{ backgroundColor: `var(${dept.colorVar})` }} aria-hidden="true" />
              <span className="min-w-0">
                <span className="hv-dept__name">{t(`departments.${dept.slug}.name`)}</span>
                <span className="hv-dept__sub">{t(`departments.${dept.slug}.short`, { defaultValue: '' })}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </HomeTile>
  )
}
