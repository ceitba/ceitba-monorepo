import { expect, test } from 'bun:test'
import BenefitsPage from '@/pages/BenefitsPage'
import { all, buttons, Fail, mount, until, type Handler } from './kit'

const article = (id: string, title: string, publishedAt: string | null) => ({ id, title, excerpt: null, body: [], category: 'x', organization: null, authors: [], publishedAt, readingTime: null, featured: false, colorScheme: null, coverImage: null, status: 'published', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' })
// The API sorts by creation date: the newest published ones come late in the list.
const ARTICLES = [article('a1', 'Nota vieja uno', '2026-03-01'), article('a2', 'Nota vieja dos', '2026-03-02'), article('a3', 'Nota vieja tres', '2026-03-03'), article('a4', 'Sin fecha', null), article('a/5 b', 'Nota nueva uno', '2026-04-09'), article('a6', 'Nota nueva dos', '2026-04-08'), article('a7', 'Nota nueva tres', '2026-04-07')]
let list: any = ARTICLES
const api: Handler = (_m, path, _b, q) => {
  if (path !== '/articles') return []
  if (list instanceof Fail) return list
  const limit = Number(q.get('limit') ?? 20), page = Number(q.get('page') ?? 1)
  return { data: list.slice((page - 1) * limit, page * limit), meta: { total: list.length, page, limit } }
}
const start = () => mount(<BenefitsPage />, api, { at: '/benefits' })
const link = (text: string) => all('a').find((a) => a.textContent?.includes(text))

test('shows the three published last, newest first', async () => {
  list = ARTICLES; await start(); await until('an article', () => document.body.textContent!.includes('Nota'))
  const text = document.body.textContent!
  const at = ['Nota nueva uno', 'Nota nueva dos', 'Nota nueva tres'].map((t) => text.indexOf(t))
  expect(at.every((i) => i >= 0) && at[0] < at[1] && at[1] < at[2]).toBe(true); expect(text).not.toContain('Nota vieja')
})
test('links to each article with its id encoded', async () => {
  list = ARTICLES; await start(); const a = await until('the link', () => link('Nota nueva uno')); expect(a.getAttribute('href')).toBe('/newsletter/articles/a%2F5%20b')
})
test('marks dates up as time', async () => {
  list = ARTICLES; await start(); await until('the link', () => link('Nota nueva uno')); expect(all('time[datetime]').length).toBeGreaterThanOrEqual(3)
})
test('a failure can be retried', async () => {
  list = new Fail(500); await start(); const b = await until('a retry button', () => buttons(/reintentar|retry|intentar/i)[0])
  list = ARTICLES; b.click(); await until('the articles', () => link('Nota nueva dos'))
})
