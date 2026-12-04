import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFetch } from '../../hooks/useContent'
import { fetchEvents } from '../../newsletter/api/events'
import { newsletterPath } from '../../newsletter/paths'
import { addDaysISO, formatDate, todayISO } from '../../newsletter/utils/dates'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import HomeTile from './HomeTile'

// The next three newsletter events (GET /news/events, from today on), as the
// dark tile of the bento: a date block, the title and when/where. Each row
// opens the event; "Ver todo" the agenda.
export default function HomeAgenda({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const today = todayISO()
  const { data, loading, error, reload } = useFetch(
    () => fetchEvents({ from: today, to: addDaysISO(today, 60), limit: 3 }),
    today,
  )
  const events = (data?.data ?? []).slice(0, 3)

  return (
    <HomeTile labelledBy="home-agenda-heading" tone="dark" className={`hv-bg--calendar justify-start p-7 ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="home-agenda-heading" className="hv-h2" style={{ fontSize: 22 }}>{t('home.agenda.title')}</h2>
        <Link to={newsletterPath('/events')} className="hv-link hv-link--soft">
          {t('home.agenda.seeAll')} <span aria-hidden="true">→</span>
        </Link>
      </div>

      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="flex flex-col gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </LoadingRegion>
      ) : events.length === 0 ? (
        <p className="hv-text">{t('home.agenda.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2 animate-fade-in">
          {events.map((ev) => {
            const isToday = ev.date === today
            const meta = [ev.time?.slice(0, 5), ev.location].filter(Boolean).join(' · ')
            return (
              <li key={ev.id}>
                <Link to={newsletterPath(`/events/${ev.id}`)} className="hv-event">
                  <span className={`hv-event__date ${isToday ? 'hv-event__date--today' : ''}`}>
                    <span className="hv-event__day">{formatDate(ev.date, i18n.language, { day: 'numeric' })}</span>
                    <span className="hv-event__month">
                      {formatDate(ev.date, i18n.language, { month: 'short' }).replace('.', '')}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug truncate">{ev.title}</span>
                    {meta && <span className="hv-event__meta">{meta}</span>}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </HomeTile>
  )
}
