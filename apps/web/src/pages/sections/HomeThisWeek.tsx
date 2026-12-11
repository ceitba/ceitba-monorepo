import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import SeeAllButton from '../../components/SeeAllButton'
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import { useFetch } from '../../hooks/useContent'
import { fetchLatestPublished } from '../../newsletter/api/articles'
import { fetchNextEvents } from '../../newsletter/api/events'
import { articlePath, eventPath, newsletterPath } from '../../newsletter/paths'
import { formatDate, todayISO } from '../../newsletter/utils/dates'

const EVENTS = 3
// How far ahead "upcoming" looks.
const EVENTS_WINDOW_DAYS = 60

const CARD =
  'rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface shadow-card p-5 sm:p-6 flex flex-col'

// The next newsletter events that are not over yet (fetchNextEvents: events
// from today on, minus today's that already ended, then the first three), as
// a list: date block, title, time and place. Each row opens the event.
function UpcomingEvents() {
  const { t, i18n } = useTranslation()
  const { data, loading, error, reload } = useFetch(
    () => fetchNextEvents(EVENTS, { days: EVENTS_WINDOW_DAYS }),
    todayISO(),
  )
  const events = data ?? []

  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="font-display font-bold text-h5 text-ink-primary dark:text-night-text">
          {t('home.thisWeek.events')}
        </h3>
        <SeeAllButton to={newsletterPath('/events')} label={t('home.thisWeek.seeEvents')} />
      </div>

      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="flex flex-col gap-3 py-2">
          {Array.from({ length: EVENTS }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}
        </LoadingRegion>
      ) : events.length === 0 ? (
        <EmptyState compact title={t('home.thisWeek.noEvents')} />
      ) : (
        <ul>
          {events.map((ev) => {
            const time = ev.time?.slice(0, 5)
            return (
              <li key={ev.id} className="border-b border-border dark:border-night-border last:border-b-0">
                <Link to={eventPath(ev.id)} className="group flex gap-4 py-3">
                  <time dateTime={ev.date} className="shrink-0 w-12 flex flex-col items-center pt-0.5">
                    <span className="font-mono text-label uppercase text-ink-secondary dark:text-night-muted">
                      {formatDate(ev.date, i18n.language, { month: 'short' }).replace('.', '')}
                    </span>
                    <span className="font-display text-h3 font-bold leading-none tabular-nums text-primary dark:text-primary-300">
                      {formatDate(ev.date, i18n.language, { day: 'numeric' })}
                    </span>
                  </time>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-body-lg font-bold leading-snug text-ink-primary dark:text-night-text group-hover:text-primary dark:group-hover:text-primary-300 transition-colors duration-150">
                      {ev.title}
                    </span>
                    {(time || ev.location) && (
                      <span className="block font-body text-body-sm text-ink-secondary dark:text-night-muted truncate mt-0.5">
                        {time && <time dateTime={time}>{time}</time>}
                        {time && ev.location && ' · '}
                        {ev.location}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// The newsletter's most recently published article, by publish date
// (fetchLatestPublished), not by creation date.
function LatestArticle() {
  const { t, i18n } = useTranslation()
  const { data: article, loading, error, reload } = useFetch(fetchLatestPublished)

  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="font-display font-bold text-h5 text-ink-primary dark:text-night-text">
          {t('home.thisWeek.latest')}
        </h3>
        <SeeAllButton to={newsletterPath('/')} label={t('home.thisWeek.seeNewsletter')} />
      </div>

      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="flex flex-col gap-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-4 w-full" />
        </LoadingRegion>
      ) : !article ? (
        <EmptyState compact title={t('home.thisWeek.noArticles')} />
      ) : (
        <Link to={articlePath(article.id)} className="group flex flex-col gap-3 flex-1">
          {article.coverImage && (
            <img
              src={article.coverImage}
              alt=""
              loading="lazy"
              className="w-full h-40 object-cover rounded-xs"
            />
          )}
          <span className="font-display text-h5 font-bold leading-snug text-ink-primary dark:text-night-text group-hover:text-primary dark:group-hover:text-primary-300 transition-colors duration-150 line-clamp-2">
            {article.title}
          </span>
          {article.excerpt && (
            <span className="font-body text-body-sm text-ink-secondary dark:text-night-muted line-clamp-3">
              {article.excerpt}
            </span>
          )}
          {article.date && (
            <time dateTime={article.date} className="font-mono text-label text-ink-secondary dark:text-night-muted mt-auto">
              {formatDate(article.date, i18n.language)}
            </time>
          )}
        </Link>
      )}
    </div>
  )
}

// "Esta semana en el CEITBA": what's coming up and what's new, side by side
// from lg up. Both read the newsletter's public API.
export default function HomeThisWeek() {
  const { t } = useTranslation()

  return (
    <section className="py-section-mobile lg:py-section bg-page-bg dark:bg-night-bg" aria-labelledby="home-this-week-heading">
      <div className="container-content">
        <div className="mb-8">
          <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">
            {t('home.thisWeek.eyebrow')}
          </span>
          <h2 id="home-this-week-heading" className="font-display font-bold text-h3 text-ink-primary dark:text-night-text mt-1">
            {t('home.thisWeek.title')}
          </h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UpcomingEvents />
          <LatestArticle />
        </div>
      </div>
    </section>
  )
}
