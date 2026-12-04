import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '@/components/ui'
import { currentTerm } from '@ceitba/career-core'
import { fetchProgress, saveProgress, type ProgressChange, type ProgressItem } from '../api/progress'
import { todayInArgentina } from '../utils/today'

export interface ChangeWithInfo extends ProgressChange {
  name: string | null
  credits: number | null
}

export type ProgressChangeBuilder = (current: ProgressItem[]) => ChangeWithInfo[]

export interface SaveOptions {
  /** Guard for delayed Undo toasts so a logout/account switch turns a stale Undo into a no-op */
  expectedEpoch?: number
  /** Skip the error toast when the caller shows the error inline (e.g. inside ConfirmDialog) */
  silent?: boolean
}

export interface SaveResult {
  ok: boolean
  epoch: number
  before: ProgressItem[]
  after: ProgressItem[]
  changes: ChangeWithInfo[]
}

export interface ProgressState {
  items: ProgressItem[] | null
  loading: boolean
  failed: boolean
  save: (build: ProgressChangeBuilder, opts?: SaveOptions) => Promise<SaveResult>
  retry: () => void
}

interface PendingSave { id: number; build: ProgressChangeBuilder }

const bySubject = (a: ProgressItem, b: ProgressItem) => (a.subjectId < b.subjectId ? -1 : a.subjectId > b.subjectId ? 1 : 0)

// I apply a change the way the API will. A given term stays, an in-progress row without one gets the current term, and the rest keep none
function applyChanges(prev: ProgressItem[], changes: ChangeWithInfo[]): ProgressItem[] {
  const now = currentTerm(todayInArgentina())
  const byId = new Map(prev.map((i) => [i.subjectId, i]))
  for (const c of changes) {
    if (c.status === null) {
      byId.delete(c.subjectId)
      continue
    }
    const old = byId.get(c.subjectId)
    const term = c.year != null && c.period != null ? { year: c.year, period: c.period } : c.status === 'IN_PROGRESS' ? now : null
    byId.set(c.subjectId, {
      subjectId: c.subjectId, subjectName: old?.subjectName ?? c.name, credits: old?.credits ?? c.credits,
      status: c.status, year: term?.year ?? null, period: term?.period ?? null, updatedAt: old?.updatedAt ?? '',
    })
  }
  return [...byId.values()].sort(bySubject)
}

// Module-level store (like toastStore/authStore) so Undo toasts keep updating the live state even after leaving /carrera and coming back
interface StoreSnapshot { items: ProgressItem[] | null; loading: boolean; failed: boolean }

let activeUserId: string | null = null
let server: ProgressItem[] | null = null
let pending: PendingSave[] = []
let loading = false
let failed = false
let loaded = false
let epoch = 0
let saveVersion = 0
let queue: Promise<unknown> = Promise.resolve()
let nextId = 1
const listeners = new Set<() => void>()
let snapshot: StoreSnapshot = { items: null, loading: false, failed: false }

function emit() {
  const items = server ? pending.reduce((list, p) => applyChanges(list, p.build(list)), server) : null
  snapshot = { items, loading, failed }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

const getSnapshot = () => snapshot

function loadProgress(background = false) {
  const myEpoch = epoch
  const mySaveVersion = saveVersion
  if (!background) {
    loading = true
    emit()
  }
  fetchProgress()
    .then((list) => {
      // Drop stale refreshes if the session changed or a newer save landed while this GET was in flight
      if (myEpoch !== epoch || mySaveVersion !== saveVersion) return
      server = list
      loaded = true
      failed = false
      loading = false
      emit()
    })
    .catch((e) => {
      console.error(e)
      if (myEpoch !== epoch) return
      if (!background) failed = true
      loading = false
      emit()
    })
}

function resetProgress() {
  if (activeUserId === null && !loaded && server === null && pending.length === 0 && !loading && !failed) return
  epoch++
  saveVersion++
  activeUserId = null
  server = null
  pending = []
  loading = false
  failed = false
  loaded = false
  queue = Promise.resolve()
  emit()
}

export function saveProgressChanges(build: ProgressChangeBuilder, failedMessage: string, opts: SaveOptions = {}): Promise<SaveResult> {
  if (activeUserId === null || (opts.expectedEpoch !== undefined && opts.expectedEpoch !== epoch)) {
    return Promise.resolve({ ok: false, epoch, before: [], after: [], changes: [] })
  }
  const id = nextId++
  const myEpoch = epoch
  pending = [...pending, { id, build }]
  emit()
  const run = queue.then(async (): Promise<SaveResult> => {
    if (myEpoch !== epoch) {
      pending = pending.filter((s) => s.id !== id)
      emit()
      return { ok: false, epoch: myEpoch, before: [], after: [], changes: [] }
    }
    const before = server ?? []
    let changes: ChangeWithInfo[] = []
    try {
      changes = build(before)
      if (changes.length === 0) return { ok: true, epoch: myEpoch, before, after: before, changes }
      const list = await saveProgress(changes.map(({ subjectId, status, year, period }) => ({ subjectId, status, year, period })))
      if (myEpoch !== epoch) return { ok: false, epoch: myEpoch, before, after: before, changes }
      saveVersion++
      server = list
      return { ok: true, epoch: myEpoch, before, after: list, changes }
    } catch (e) {
      console.error(e)
      if (!opts.silent) toast.error(failedMessage)
      return { ok: false, epoch: myEpoch, before, after: before, changes }
    } finally {
      if (myEpoch === epoch) {
        pending = pending.filter((s) => s.id !== id)
        emit()
      }
    }
  })
  // Never let a rejection stall subsequent queued saves
  queue = run.catch(() => {})
  return run
}

// The student's progress, only when signed in. Keyed by userId so signing out and back in as another user away from /carrera never serves stale progress. Keeps the last list the API confirmed apart from the saves still on their way, and shows the second applied on top of the first. Saves go one after the other and build their payload against the latest confirmed list right before sending, so a failed save never leaks its optimistic state into the next one
export function useProgress(userId: string | null): ProgressState {
  const { t } = useTranslation()
  const snap = useSyncExternalStore(subscribe, getSnapshot)
  const matchesUser = userId !== null && userId === activeUserId

  useEffect(() => {
    if (!userId) {
      resetProgress()
      return
    }
    if (activeUserId !== userId) {
      resetProgress()
      activeUserId = userId
      loadProgress()
      return
    }
    if (!loaded && !loading) {
      loadProgress()
    } else if (loaded && !loading && pending.length === 0) {
      // Refresh in the background when returning to /carrera so marks from other tabs/devices appear without losing the cached list
      loadProgress(true)
    }
  }, [userId])

  const save = useCallback(
    (build: ProgressChangeBuilder, opts?: SaveOptions) => saveProgressChanges(build, t('save.failed'), opts),
    [t],
  )

  const retry = useCallback(() => {
    if (!loading && activeUserId) loadProgress()
  }, [])

  return {
    items: matchesUser ? snap.items : null,
    loading: userId !== null && (!matchesUser || snap.loading),
    failed: matchesUser && snap.failed,
    save,
    retry,
  }
}
