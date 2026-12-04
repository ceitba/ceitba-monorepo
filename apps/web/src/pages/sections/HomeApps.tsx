import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { weekdayNames } from '../../newsletter/utils/dates'
import HomeTile, { TileBadge } from './HomeTile'

// The tools as bento tiles. The scheduler is the wide accent tile; the AI
// assistants a small white tile (capability-gated: HomePage decides whether it
// renders). Apuntes has its own file (HomeApuntes), the newsletter HomeLatestNote.

// A week of classes: [day 1-5, first slot 1-4, slots tall, strength 1-3].
const WEEK: Array<[number, number, number, number]> = [
  [1, 1, 2, 3], [2, 2, 1, 2], [3, 1, 2, 1], [4, 2, 2, 3],
  [5, 1, 1, 2], [1, 4, 1, 2], [3, 3, 2, 3], [5, 3, 1, 1],
]

export function SchedulerTile({ className = '' }: { className?: string }) {
  const { t, i18n } = useTranslation()
  // Monday to Friday, narrow ("L M M J V" / "M T W T F").
  const days = weekdayNames(i18n.language, 'narrow').slice(1, 6)
  return (
    <HomeTile to="/scheduler" labelledBy="home-scheduler-heading" tone="accent" className={`hv-bg--hatch p-7 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="home-scheduler-heading" className="hv-h2" style={{ fontSize: 26 }}>
            {t('apps.scheduler.label')}
          </h2>
          <p className="hv-text max-w-md sm:line-clamp-2" style={{ marginTop: 6 }}>{t('apps.scheduler.description')}</p>
        </div>
        <TileBadge />
      </div>
      <div aria-hidden="true" className="hv-week">
        {days.map((d, i) => (
          <span key={i} className="hv-week__day" style={{ gridColumn: i + 1 }}>{d}</span>
        ))}
        {WEEK.map(([day, slot, span, strength], i) => (
          <span
            key={`b${i}`}
            className={`hv-week__block hv-week__block--${strength}`}
            style={{ gridColumn: day, gridRow: `${slot + 1} / span ${span}` }}
          />
        ))}
      </div>
    </HomeTile>
  )
}

// The AI assistants tile: a tiny chat that plays itself. A student question
// arrives, the assistant "types", then answers; then the next example (free
// classrooms, schedules, events, apuntes: what the CEITBA MCP server does).
// Decoration only (aria-hidden); under reduced motion it shows the first
// exchange, still.
const AI_TICK_MS = 700
const AI_STEPS = 8 // per exchange: 0 question · 1-2 typing · 3-7 answer

export function AiTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const prompts = t('home.ai.prompts').split('|')
  const answers = t('home.ai.answers').split('|')
  const [tick, setTick] = useState(AI_STEPS - 1)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setTick((n) => n + 1), AI_TICK_MS)
    return () => window.clearInterval(id)
  }, [])

  const n = Math.min(prompts.length, answers.length)
  const ex = Math.floor(tick / AI_STEPS) % n
  const step = tick % AI_STEPS

  return (
    <HomeTile to="/ia" labelledBy="home-ai-heading" className={`hv-ai ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="hv-eyebrow">{t('home.ai.works')}</p>
        <TileBadge />
      </div>
      <div className="hv-chat" aria-hidden="true" key={ex}>
        <p className="hv-bubble hv-bubble--me">{prompts[ex]}</p>
        {step >= 1 && step <= 2 && (
          <p className="hv-bubble hv-bubble--ai hv-typing" title={t('home.ai.typing')}>
            <span /><span /><span />
          </p>
        )}
        {step >= 3 && <p className="hv-bubble hv-bubble--ai">{answers[ex]}</p>}
      </div>
      <div>
        <h2 id="home-ai-heading" className="hv-h2">{t('apps.ai.label')}</h2>
        <p className="hv-text sm:line-clamp-2" style={{ marginTop: 6 }}>{t('apps.ai.description')}</p>
      </div>
    </HomeTile>
  )
}
