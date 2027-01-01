import { expect, test } from 'bun:test'
import SchedulerApp from '@/scheduler/SchedulerApp'
import { all, button, buttons, key, mount, press, sleep, type, until, Fail } from './kit'

let db: any[]
let failPut = false
const seed = () => { failPut = false; db = ['Plan A', 'Otro'].map((name, i) => ({ id: `s${i}`, name, careerId: 'S', plan: 'S10 Rev18', payload: { v: i }, createdAt: '2026-03-01T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z' })) }
const api = (method: string, path: string, body: any) => {
  if (path === '/me/schedules' && method === 'GET') return db
  const id = /^\/me\/schedules\/(.+)$/.exec(path)?.[1]
  if (id && method === 'PUT') { if (failPut) return new Fail(500); db = db.map((s) => (s.id === id ? { ...s, ...body } : s)); return db.find((s) => s.id === id) }
  if (id && method === 'GET') return db.find((s) => s.id === id)
  return []
}
const UNDO = /deshacer|undo/i
const row = (name: string) => until(`a row named ${name}`, () => all('li').find((l) => l.textContent?.includes(name)))
async function rename(from: string, to: string) {
  await press(await button(/renombrar|rename/i, await row(from)))
  const input = await until('the name input', () => all('li input').find((i) => (i as HTMLInputElement).value === from) as HTMLInputElement)
  await type(input, to); await key(input, 'Enter'); await until(`renamed to ${to}`, () => db[0].name === to); await row(to)
}
const start = async () => { seed(); await mount(<SchedulerApp />, api, { at: '/scheduler/saved', route: '/scheduler/*' }) }

test('undo gives the old name back', async () => {
  await start(); await rename('Plan A', 'Plan B')
  await press(await button(UNDO)); await until('the old name', () => db[0].name === 'Plan A')
  await row('Plan A'); expect(db[0].payload).toEqual({ v: 0 })
})

test('an old undo does not overwrite a newer name', async () => {
  await start(); await rename('Plan A', 'Plan B')
  const old = await button(UNDO)
  await rename('Plan B', 'Plan C')
  if (old.isConnected) { await press(old); await sleep(100) }
  expect(db[0].name).toBe('Plan C'); await row('Plan C')
})

test('a newer undo still works', async () => {
  await start(); await rename('Plan A', 'Plan B'); await rename('Plan B', 'Plan C')
  await until('an undo', () => buttons(UNDO).length); await press(buttons(UNDO).at(-1)!)
  await until('the previous name', () => db[0].name === 'Plan B')
})
