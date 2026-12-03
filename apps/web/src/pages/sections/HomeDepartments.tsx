import { useTranslation } from 'react-i18next'
import { useDepartments } from '../../hooks/useContent'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import HomeTile from './HomeTile'

const ICONS: Record<string, React.ReactNode> = {
  it: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  ),
  media: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  ),
  infraestructura: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  nautica: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="3" />
      <line x1="12" y1="22" x2="12" y2="8" />
      <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
    </svg>
  ),
  deportes: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  directivos: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
}

// Bento tile listing the CEITBA departments (from the API). It spans what is
// left of its row, so it lays out 1 to 3 columns of departments inside.
export default function HomeDepartments({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useDepartments()
  const departments = data ?? []

  return (
    <HomeTile labelledBy="departments-heading" className={`gap-5 p-6 sm:p-8 bg-white dark:bg-night-surface ${className}`}>
      <div>
        <h2 id="departments-heading" className="font-display font-bold text-h4 text-ink-primary dark:text-night-text">
          {t('departments.sectionTitle')}
        </h2>
        <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted mt-1">
          {t('departments.sectionSubtitle')}
        </p>
      </div>
      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}
        </LoadingRegion>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4 animate-fade-in">
          {departments.map((dept) => (
            <li key={dept.slug} className="flex gap-3">
              <span
                className="w-9 h-9 rounded-card flex items-center justify-center text-primary-800 shrink-0"
                style={{ backgroundColor: `var(${dept.colorVar})` }}
              >
                {ICONS[dept.slug]}
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-body text-ink-primary dark:text-night-text leading-snug">
                  {t(`departments.${dept.slug}.name`)}
                </h3>
                <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted line-clamp-2">
                  {t(`departments.${dept.slug}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </HomeTile>
  )
}
