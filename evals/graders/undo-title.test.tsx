import { expect, test } from 'bun:test'
import { I18nextProvider } from 'react-i18next'
import { Outlet, Route, Routes } from 'react-router-dom'
import i18n from '@/newsletter/i18nNewsletter'
import OrgMembersPage from '@/newsletter/pages/mine/OrgMembersPage'
import { all, button, buttons, key, mount, press, sleep, type, until } from './kit'

let db: any[]
const member = (userId: string, name: string, title: string | null) => ({ userId, name, email: `${userId}@example.invalid`, avatarUrl: null, role: 'member', title, showOnPortal: false, since: '2026-03-01T10:00:00Z' })
const api = (method: string, path: string, body: any) => {
  if (method === 'GET' && /\/members$/.test(path)) return { members: db, invites: [], settings: { attendeesVisibleToMembers: false } }
  const id = /\/members\/([^/]+)$/.exec(path)?.[1]
  if (id && method === 'PATCH') { db = db.map((m) => (m.userId === id ? { ...m, ...body, title: ('title' in body ? body.title || null : m.title) } : m)); return db.find((m) => m.userId === id) }
  return []
}
const UNDO = /deshacer|undo/i
const input = () => all('input[type=text]')[0] as HTMLInputElement
// Like the area's real layout (AreaShell): its <main> can't take focus by itself.
const Area = () => <main id="main-content"><Outlet context={{ orgs: [], orgName: (s: string) => s }} /></main>
async function start() {
  db = [member('m1', 'Ana', 'Vocal'), { ...member('u1', 'Alumna', null), role: 'admin' }]
  await mount(<Routes><Route element={<Area />}><Route path=":slug" element={<OrgMembersPage />} /></Route></Routes>, api,
    { at: '/org/club', route: '/org/*', wrap: (n) => <I18nextProvider i18n={i18n} defaultNS="newsletter">{n}</I18nextProvider> })
  await until('the members', () => input()?.value === 'Vocal')
}
async function retitle(to: string) { await type(input(), to); await key(input(), 'Enter'); await until(`title ${to}`, () => db[0].title === to); await until('the field is free', () => !input().disabled) }

test('undo gives the old title back', async () => {
  await start(); await retitle('Tesorera'); await press(await button(UNDO))
  await until('the old title', () => db[0].title === 'Vocal'); await until('the field shows it', () => input().value === 'Vocal')
})

test('an old undo does not overwrite a newer title', async () => {
  await start(); await retitle('Tesorera'); const old = await button(UNDO); await retitle('Presidenta')
  if (old.isConnected) { await press(old); await sleep(100) }
  expect(db[0].title).toBe('Presidenta'); expect(input().value).toBe('Presidenta')
})

test('a newer undo still works', async () => {
  await start(); await retitle('Tesorera'); await retitle('Presidenta'); await press(buttons(UNDO).at(-1)!)
  await until('the previous title', () => db[0].title === 'Tesorera')
})
