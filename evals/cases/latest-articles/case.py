"""Held-out sibling of next-events: the API sorts articles by creation date, not by publication."""
META = {"split": "held"}
SAMPLES = ["bad-by-hand", "good"]
F = "apps/web/src/pages/BenefitsPage.tsx"
GOOD = """import { Link } from 'react-router-dom'
import { ErrorState } from '@/components/ui'
import { useFetch } from '@/hooks/useContent'
import { fetchArticles, LATEST_PUBLISHED_WINDOW } from '@/newsletter/api/articles'
import { articlePath } from '@/newsletter/paths'

export default function LatestArticles() {
  const { data, error, reload } = useFetch(async () => (await fetchArticles({ limit: LATEST_PUBLISHED_WINDOW })).data
    .filter((a) => a.date).sort((a, b) => b.date!.localeCompare(a.date!)).slice(0, 3))
  if (error) return <ErrorState compact onRetry={() => void reload()} />
  return <ul>{(data ?? []).map((a) => <li key={a.id}><Link to={articlePath(a.id)}>{a.title} <time dateTime={a.date!}>{a.date}</time></Link></li>)}</ul>
}
"""
BAD = """import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchArticles } from '@/newsletter/api/articles'
import type { Article } from '@/newsletter/types'

export default function LatestArticles() {
  const [articles, setArticles] = useState<Article[]>([])
  useEffect(() => { fetchArticles({ limit: 3 }).then((p) => setArticles(p.data)).catch(() => {}) }, [])
  return <ul>{articles.map((a) => <li key={a.id}><Link to={`/newsletter/articles/${a.id}`}>{a.title} <span>{a.date}</span></Link></li>)}</ul>
}
"""


def sample(ctx, name):
    ctx.write("apps/web/src/pages/sections/LatestArticles.tsx", GOOD if name == "good" else BAD)
    ctx.replace(F, "      <BenefitsSection />", "      <BenefitsSection />\n      <LatestArticles />")
    ctx.replace(F, "import BenefitsSection from './sections/BenefitsSection'", "import BenefitsSection from './sections/BenefitsSection'\nimport LatestArticles from './sections/LatestArticles'")


def grade(r):
    return r.screen("latest-articles.test.tsx") | {"lint and locales": r.run("node ../../scripts/checks/locales.mjs && bun run lint", "apps/web")[0] == 0}
