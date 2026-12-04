import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFetch } from '../../hooks/useContent'
import { fetchArticles } from '../../newsletter/api/articles'
import type { Article } from '../../newsletter/types'
import { newsletterPath } from '../../newsletter/paths'
import { formatDate } from '../../newsletter/utils/dates'
import { ErrorState, LoadingRegion, Skeleton } from '../../components/ui'
import HomeTile from './HomeTile'
import { categoryColor } from '../../newsletter/utils/categoryColor'

const SLIDES = 5

// One color per newsletter category: the same hue families as the
// newsletter's CategoryBadge (docs/EDITORIAL_UI_SYSTEM.md "Category color
// mapping"), at a solid shade that keeps white text at 4.5:1 or more.
const INTERVAL_MS = 6000

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// The newsletter's latest articles (GET /articles, page 1) as a carousel: one
// article at a time, advancing every few seconds. It pauses while hovered or
// focused, with the pause button, and never auto-advances under reduced
// motion. The arrows (and the arrow keys, and a swipe on touch screens) go
// back and forward; the dots jump to an article.
export default function HomeLatestNote({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { data, loading, error, reload } = useFetch(() => fetchArticles({ limit: SLIDES }))
  const articles = data?.data ?? []

  if (articles.length > 0 && !loading && !error) {
    return <NoteCarousel articles={articles} className={className} />
  }

  return (
    <HomeTile labelledBy="home-latest-heading" className={`justify-start gap-3 p-7 ${className}`}>
      <h2 id="home-latest-heading" className="hv-eyebrow">{t('home.latest.eyebrow')}</h2>
      {error && !loading ? (
        <ErrorState compact onRetry={() => void reload()} />
      ) : loading ? (
        <LoadingRegion className="flex flex-col gap-2">
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/5" />
        </LoadingRegion>
      ) : (
        <>
          <p className="hv-text">{t('home.latest.empty')}</p>
          <Link to={newsletterPath('/')} className="hv-link">
            {t('home.latest.seeAll')} <span aria-hidden="true">→</span>
          </Link>
        </>
      )}
    </HomeTile>
  )
}

function NoteCarousel({ articles, className }: { articles: Article[]; className: string }) {
  const { t, i18n } = useTranslation()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(prefersReducedMotion)
  const [hovered, setHovered] = useState(false)
  const total = articles.length
  const running = total > 1 && !paused && !hovered
  // Moving by hand restarts the timer (the interval effect depends on it).
  const [nudge, setNudge] = useState(0)
  const go = (i: number) => { setIndex(((i % total) + total) % total); setNudge((n) => n + 1) }
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % total), INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [running, total, nudge])

  const article = articles[index % total]
  const date = formatDate(article.date, i18n.language, { day: 'numeric', month: 'short' }).replace('.', '')
  // The next articles in carousel order, for the "A continuación" column.
  const upNext = Array.from({ length: Math.min(3, total - 1) }, (_, k) => (index + 1 + k) % total)
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <HomeTile
      labelledBy="home-latest-heading"
      className={`hv-note ${className}`}
      style={{ '--hv-cat': categoryColor(article.category) } as React.CSSProperties}
    >
      {running && <span key={`${index}-${nudge}`} className="hv-note__progress" aria-hidden="true" />}
      <div
        className="hv-note__body"
        aria-roledescription="carousel"
        aria-label={t('home.latest.carousel')}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovered(false) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1) }
          else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1) }
        }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchX.current == null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1))
        }}
      >
        <h2 id="home-latest-heading" className="sr-only">{t('home.latest.carousel')}</h2>
        <div className="hv-note__main">
          <Link
            key={article.id}
            to={newsletterPath(`/articles/${article.id}`)}
            className="hv-note__slide animate-fade-in"
            aria-live={running ? 'off' : 'polite'}
            aria-roledescription="slide"
          >
            <span className="flex items-center gap-2.5">
              {article.category && (
                <span className="hv-tagline">{t(`categories.${article.category}`, { ns: 'newsletter', defaultValue: article.category })}</span>
              )}
              <span className="hv-meta">
                {date}{article.readingTime && ` · ${article.readingTime}`}
              </span>
            </span>
            <span className="hv-note__title line-clamp-3">{article.title}</span>
            {article.excerpt && <span className="hv-text line-clamp-2">{article.excerpt}</span>}
            <span className="hv-link hv-note__read">
              {t('home.latest.read')} <span aria-hidden="true">→</span>
            </span>
          </Link>

          {total > 1 && (
            <div className="hv-note__controls">
              <span className="hv-note__count" aria-hidden="true">
                <strong>{pad(index + 1)}</strong> / {pad(total)}
              </span>
              <span className="flex items-center gap-1.5">
                <button type="button" className="hv-ctl" aria-label={t('home.latest.prev')} onClick={() => go(index - 1)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <button
                  type="button"
                  className="hv-ctl"
                  aria-label={paused ? t('home.latest.play') : t('home.latest.pause')}
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" /></svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1" /><rect x="14" y="4" width="5" height="16" rx="1" /></svg>
                  )}
                </button>
                <button type="button" className="hv-ctl" aria-label={t('home.latest.next')} onClick={() => go(index + 1)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </span>
            </div>
          )}
        </div>

        {upNext.length > 0 && (
          <div className="hv-note__next">
            <p className="hv-eyebrow">{t('home.latest.upNext')}</p>
            <ol className="flex flex-col">
              {upNext.map((i) => (
                <li key={articles[i].id}>
                  <button
                    type="button"
                    className="hv-next"
                    aria-label={t('home.latest.goTo', { n: i + 1, total })}
                    onClick={() => go(i)}
                  >
                    <span className="hv-next__n" style={{ '--hv-cat': categoryColor(articles[i].category) } as React.CSSProperties}>
                      {pad(i + 1)}
                    </span>
                    <span className="hv-next__title line-clamp-2">{articles[i].title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </HomeTile>
  )
}
