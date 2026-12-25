import { expect, test } from 'bun:test'
import SchedulerApp from '@/scheduler/SchedulerApp'
import { all, button, calls, Fail, focused, mount, press, sleep, until, type Handler } from './kit'

let fail = false
const notice = (n: number) => ({ id: `c${n}`, commissionId: `k${n}`, status: 'APPLIED', schedule: [], confirms: 1, rejects: 0, myVote: null, createdAt: '2026-03-01T10:00:00Z', subjectId: `72.0${n}`, subjectName: `Materia ${n}`, commissionName: 'A', appliedAt: '2026-03-02T10:00:00Z', seen: false })
const api: Handler = (method, path) => {
  if (path === '/me/schedule-corrections') return [1, 2, 3].map(notice)
  if (method === 'POST' && /\/seen$/.test(path)) return fail ? new Fail(500) : undefined
  return []
}
const shown = (n: number) => all('[role=status], li, div').filter((e) => e.textContent?.includes(`Materia ${n}`)).at(-1)
const start = () => mount(<SchedulerApp />, api, { at: '/scheduler?elegir=1', route: '/scheduler/*', delay: 40 })
async function dismiss(n: number) {
  const card = await until(`notice ${n}`, () => all('div, li').filter((e) => e.textContent?.includes(`Materia ${n}`) && e.querySelector('button')).at(-1))
  await press(card.querySelector('button')!)
}

// One page load for the whole file: the notices are fetched once per load.
test('a notice stays when the API fails, and says so', async () => {
  fail = true; await start(); await dismiss(1); await sleep(150)
  expect(shown(1)).toBeTruthy(); await until('an error', () => all('[role=alert]').length); expect(focused()).not.toBeNull()
})

test('a notice leaves only after the API answered', async () => {
  fail = false; await start(); await dismiss(1)
  await until('it is gone', () => !shown(1)); expect(calls.some((c) => c.path.endsWith('/c1/seen'))).toBe(true)
})

test('the focus stays on the page when a notice leaves', async () => {
  await start(); await dismiss(2); await until('it is gone', () => !shown(2)); await sleep(60); expect(focused()).not.toBeNull()
})

test('the focus stays on the page when the last notice leaves', async () => {
  await start(); await dismiss(3); await until('it is gone', () => !shown(3)); await sleep(60); expect(focused()).not.toBeNull()
})
