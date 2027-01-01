import { expect, test } from 'bun:test'
import { I18nextProvider } from 'react-i18next'
import { Outlet, Route, Routes } from 'react-router-dom'
import i18n from '@/newsletter/i18nNewsletter'
import OrgMembersPage from '@/newsletter/pages/mine/OrgMembersPage'
import { all, button, focused, mount, press, sleep, until } from './kit'

let db: any[]
let invites: any[]
const member = (userId: string, name: string, title: string | null) => ({ userId, name, email: `${userId}@example.invalid`, avatarUrl: null, role: 'member', title, showOnPortal: false, since: '2026-03-01T10:00:00Z' })
const api = (method: string, path: string, body: any, query: URLSearchParams) => {
  if (method === 'GET' && /\/members$/.test(path)) return { members: db, invites, settings: { attendeesVisibleToMembers: false } }
  const id = /\/members\/([^/]+)$/.exec(path)?.[1]
  if (id && method === 'PATCH') { db = db.map((m) => (m.userId === id ? { ...m, ...body, title: ('title' in body ? body.title || null : m.title) } : m)); return db.find((m) => m.userId === id) }
  if (method === 'DELETE') { invites = invites.filter((i) => i.email !== query.get('email')); return undefined }
  if (method === 'POST' && /\/invites$/.test(path)) { const pending = body.emails.map((email: string) => ({ email, role: body.role, createdAt: '2026-03-05T10:00:00Z' })); invites = [...invites, ...pending]; return { added: [], pending } }
  return []
}
const UNDO = /deshacer|undo/i
const input = () => all('input[type=text]')[0] as HTMLInputElement
// Like the area's real layout (AreaShell): its <main> can't take focus by itself.
const Area = () => <main id="main-content"><Outlet context={{ orgs: [], orgName: (s: string) => s }} /></main>
async function start(...emails: string[]) {
  invites = emails.map((email) => ({ email, role: 'member', createdAt: '2026-03-01T10:00:00Z' }))
  db = [member('m1', 'Ana', 'Vocal'), { ...member('u1', 'Alumna', null), role: 'admin' }]
  await mount(<Routes><Route element={<Area />}><Route path=":slug" element={<OrgMembersPage />} /></Route></Routes>, api,
    { at: '/org/club', route: '/org/*', wrap: (n) => <I18nextProvider i18n={i18n} defaultNS="newsletter">{n}</I18nextProvider> })
  await until('the members', () => input()?.value === 'Vocal')
}

const row = (email: string) => all('li').find((l) => l.textContent?.includes(email))
async function revoke(email: string) {
  await press(await button(/revocar|cancelar|revoke/i, await until(email, () => row(email))))
  await until('it is revoked', () => !invites.some((i) => i.email === email)); await until('the row is gone', () => !row(email)); await sleep(80)
}

test('undo invites again', async () => {
  await start('uno@example.invalid', 'dos@example.invalid'); await revoke('uno@example.invalid'); await press(await button(UNDO))
  await until('it is invited again', () => invites.some((i) => i.email === 'uno@example.invalid' && i.role === 'member')); await until('the row', () => row('uno@example.invalid'))
})

test('the focus stays on the page after revoking', async () => {
  await start('uno@example.invalid', 'dos@example.invalid'); await revoke('uno@example.invalid'); expect(focused()).not.toBeNull()
})

test('the focus stays on the page after revoking the last one', async () => {
  await start('uno@example.invalid'); await revoke('uno@example.invalid'); expect(focused()).not.toBeNull()
})
