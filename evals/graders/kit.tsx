// Helpers of the hidden screen tests: mount a page of the app on a fake API and use it like a person would.
import { afterEach } from 'bun:test'
import { createElement, type ComponentType, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import '@/i18n'
import { Toaster } from '@/components/ui'

export type Handler = (method: string, path: string, body: any, query: URLSearchParams) => unknown
export class Fail { constructor(readonly status: number, readonly error = 'Error') {} }
export const calls: { method: string; path: string; body: any }[] = []
let handler: Handler = () => undefined
let slow = 0

const user = { id: 'u1', name: 'Alumna', email: 'alumna@example.invalid', role: 'user', avatarUrl: null, theme: null, language: null, careerId: null, plan: null, fileNumber: null, organizations: [{ slug: 'club', role: 'admin' }], follows: [], capabilities: [] }

globalThis.fetch = (async (input: any, init: any = {}) => {
  const url = new URL(String(input?.url ?? input))
  const path = url.pathname.replace(/^.*\/api\/v1/, '')
  const method = init.method ?? 'GET'
  const body = init.body ? JSON.parse(init.body) : undefined
  calls.push({ method, path, body })
  await sleep(slow || 2)
  let out: unknown
  try { out = path === '/auth/me' ? user : handler(method, path, body, url.searchParams) } catch (e) { out = e }
  if (out instanceof Fail) return new Response(JSON.stringify({ error: out.error, message: out.error }), { status: out.status })
  if (out === undefined) return new Response(null, { status: 204 })
  return new Response(JSON.stringify(out), { status: 200, headers: { 'Content-Type': 'application/json' } })
}) as typeof fetch

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export async function until<T>(what: string, f: () => T | null | undefined | false, ms = 2000): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(10)) { const v = f(); if (v) return v }
  throw new Error(`never happened: ${what}\n--- screen ---\n${document.body.textContent?.slice(0, 1500)}`)
}

let root: Root | null = null
export async function mount(element: ReactNode, on: Handler, { at = '/', route = '*', wrap, delay = 0 }: { at?: string; route?: string; wrap?: (n: ReactNode) => ReactNode; delay?: number } = {}) {
  handler = on; slow = delay; calls.length = 0
  document.body.innerHTML = '<div id="root"></div>'
  root = createRoot(document.getElementById('root')!)
  const page = <Routes><Route path={route} element={element} /><Route path="*" element={<p>otra página</p>} /></Routes>
  root.render(<MemoryRouter initialEntries={[at]}>{wrap ? wrap(page) : page}<Toaster /></MemoryRouter>)
  await sleep(30)
}
afterEach(async () => { root?.unmount(); root = null; await sleep(5) })

export const all = (sel: string, from: ParentNode = document) => [...from.querySelectorAll<HTMLElement>(sel)]
export const label = (e: Element) => `${e.getAttribute('aria-label') ?? ''} ${e.textContent ?? ''}`.trim()
export const buttons = (re: RegExp, from: ParentNode = document) => all('button', from).filter((b) => re.test(label(b)) && !(b as HTMLButtonElement).disabled)
export const button = (re: RegExp, from: ParentNode = document) => until(`a button ${re}`, () => buttons(re, from)[0])
// With the keyboard, a button has the focus when it is pressed.
export async function press(b: HTMLElement) { b.focus(); b.click(); await sleep(40) }
// Nobody types in the first milliseconds of a page: its effects have to run first.
export async function type(input: HTMLInputElement, value: string) {
  await sleep(100); input.focus()
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true })); await sleep(120) // React has to take it before Enter
}
export const key = async (e: HTMLElement, k: string) => { e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await sleep(40) }
// Where the keyboard is: null when it fell to <body>, to something gone, to a disabled control or to something a
// browser would not focus (happy-dom's focus() accepts any element, e.g. a <main> without tabIndex).
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable=true]'
export function focused(): HTMLElement | null {
  const a = document.activeElement as HTMLElement | null
  return a && a !== document.body && a.isConnected && a.matches(FOCUSABLE) && !(a as HTMLButtonElement).disabled ? a : null
}
export { createElement, type ComponentType }
