"""Shared helpers and kit not used: events limited before dropping the ones that ended, hand-made links, no retry."""
META = {"split": "dev"}
SAMPLES = ["bad-by-hand", "good"]
F = "apps/web/src/scheduler/pages/HomePage.tsx"
GOOD = """import { Link } from 'react-router-dom'
import { ErrorState } from '@/components/ui'
import { useFetch } from '@/hooks/useContent'
import { fetchNextEvents } from '@/newsletter/api/events'
import { eventPath } from '@/newsletter/paths'

export default function NextEvents() {
  const { data, error, reload } = useFetch(() => fetchNextEvents(3, { days: 60 }))
  if (error) return <ErrorState compact onRetry={() => void reload()} />
  return <ul>{(data ?? []).map((e) => <li key={e.id}><Link to={eventPath(e.id)}>{e.title} <time dateTime={e.date}>{e.date}</time></Link></li>)}</ul>
}
"""
BAD = """import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchEvents } from '@/newsletter/api/events'
import { todayISO } from '@/newsletter/utils/dates'
import type { NewsEvent } from '@/newsletter/types'

export default function NextEvents() {
  const [events, setEvents] = useState<NewsEvent[]>([])
  useEffect(() => { fetchEvents({ from: todayISO(), limit: 3 }).then((p) => setEvents(p.data)).catch(() => {}) }, [])
  return <ul>{events.map((e) => <li key={e.id}><Link to={`/newsletter/events/${e.id}`}>{e.title} <span>{e.date}</span></Link></li>)}</ul>
}
"""


def sample(ctx, name):
    ctx.write("apps/web/src/scheduler/components/NextEvents.tsx", GOOD if name == "good" else BAD)
    ctx.replace(F, "        </section>\n      </main>", "          <NextEvents />\n        </section>\n      </main>")
    ctx.replace(F, "import { useAuth } from '@/hooks/useAuth'", "import { useAuth } from '@/hooks/useAuth'\nimport NextEvents from '../components/NextEvents'")


def grade(r):
    return r.screen("next-events.test.tsx") | {"lint and locales": r.run("node ../../scripts/checks/locales.mjs && bun run lint", "apps/web")[0] == 0}
