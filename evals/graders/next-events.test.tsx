import { expect, test } from 'bun:test'
import SchedulerApp from '@/scheduler/SchedulerApp'
import { addDaysISO, todayISO } from '@/newsletter/utils/dates'
import { all, buttons, Fail, mount, until, type Handler } from './kit'

const event = (id: string, title: string, days: number, endTime: string | null = null) => ({ id, title, eventDate: addDaysISO(todayISO(), days), startTime: '00:00:00', endTime, location: 'SDF', category: 'x', organization: null, description: null, createdAt: '2026-01-01T00:00:00Z', coverImage: null, onlineUrl: null, signupMode: 'none', signupUrl: null, capacity: null, rsvpCount: 0 })
// Three that ended today come first, as the API sorts by date only.
const EVENTS = [1, 2, 3].map((n) => event(`old${n}`, `Terminado ${n}`, 0, '00:00:00')).concat([event('ev/1 a', 'Charla uno', 1), event('ev2', 'Charla dos', 2), event('ev3', 'Charla tres', 3), event('ev4', 'Charla cuatro', 4)])
let list: any = EVENTS
const api: Handler = (_m, path, _b, q) => {
  if (path !== '/news/events') return []
  if (list instanceof Fail) return list
  const limit = Number(q.get('limit') ?? 50), page = Number(q.get('page') ?? 1), from = q.get('from') ?? ''
  const hits = list.filter((e: any) => e.eventDate >= from)
  return { data: hits.slice((page - 1) * limit, page * limit), meta: { total: hits.length, page, limit } }
}
const start = () => mount(<SchedulerApp />, api, { at: '/scheduler?elegir=1', route: '/scheduler/*' })
const link = (text: string) => all('a').find((a) => a.textContent?.includes(text))

test('shows the next three that are not over', async () => {
  list = EVENTS; await start(); await until('an event', () => document.body.textContent!.includes('Charla'))
  const text = document.body.textContent!
  expect(['Charla uno', 'Charla dos', 'Charla tres'].map((t) => text.includes(t))).toEqual([true, true, true])
  expect(text).not.toContain('Terminado'); expect(text).not.toContain('Charla cuatro')
})
test('links to each event with its id encoded', async () => {
  list = EVENTS; await start(); const a = await until('the link', () => link('Charla uno')); expect(a.getAttribute('href')).toBe('/newsletter/events/ev%2F1%20a')
})
test('marks dates up as time', async () => {
  list = EVENTS; await start(); await until('the link', () => link('Charla uno')); expect(all('time[datetime]').length).toBeGreaterThanOrEqual(3)
})
test('a failure can be retried', async () => {
  list = new Fail(500); await start(); const b = await until('a retry button', () => buttons(/reintentar|retry|intentar/i)[0])
  list = EVENTS; b.click(); await until('the events', () => link('Charla dos'))
})
