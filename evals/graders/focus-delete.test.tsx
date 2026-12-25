import { expect, test } from 'bun:test'
import SchedulerApp from '@/scheduler/SchedulerApp'
import { all, button, focused, mount, press, sleep, until, type Handler } from './kit'

let db: any[]
let made = 0
const seed = (...names: string[]) => { db = names.map((name, i) => ({ id: `s${i}`, name, careerId: 'S', plan: 'S10 Rev18', payload: { v: i }, createdAt: '2026-03-01T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z' })) }
const api: Handler = (method, path, body) => {
  if (path === '/me/schedules' && method === 'GET') return db
  if (path === '/me/schedules' && method === 'POST') { const s = { ...body, id: `n${++made}`, createdAt: '2026-03-02T10:00:00Z', updatedAt: '2026-03-02T10:00:00Z' }; db = [...db, s]; return s }
  const id = /^\/me\/schedules\/(.+)$/.exec(path)?.[1]
  if (id && method === 'GET') return db.find((s) => s.id === id)
  if (id && method === 'DELETE') { db = db.filter((s) => s.id !== id); return undefined }
  return []
}
const row = (name: string) => until(`a row named ${name}`, () => all('li').find((l) => l.textContent?.includes(name)))
const start = () => mount(<SchedulerApp />, api, { at: '/scheduler/saved', route: '/scheduler/*', delay: 20 })
async function remove(name: string) {
  await press(await button(/eliminar|borrar|delete/i, await row(name)))
  await until(`${name} deleted`, () => !db.some((s) => s.name === name)); await until('the row is gone', () => !all('li').some((l) => l.textContent?.includes(name))); await sleep(80)
}

test('deletes at once, and undo brings it back', async () => {
  seed('Uno', 'Dos', 'Tres'); await start(); await remove('Dos')
  await press(await button(/deshacer|undo/i)); await until('it is back', () => db.some((s) => s.name === 'Dos' && s.payload.v === 1)); await row('Dos')
})

test('the focus stays on the page after a delete', async () => {
  seed('Uno', 'Dos', 'Tres'); await start(); await remove('Dos'); expect(focused()).not.toBeNull()
})

test('the focus stays on the page after deleting the last one', async () => {
  seed('Uno'); await start(); await remove('Uno'); expect(focused()).not.toBeNull()
})
