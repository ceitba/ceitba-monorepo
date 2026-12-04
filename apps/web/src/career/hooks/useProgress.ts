import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

export interface SaveResult {
  ok: boolean
  before: ProgressItem[]
  changes: ChangeWithInfo[]
}

export interface ProgressState {
  items: ProgressItem[] | null
  loading: boolean
  failed: boolean
  save: (build: ProgressChangeBuilder) => Promise<SaveResult>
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

// The student's progress, only when signed in. I keep the last list the API confirmed apart from the saves still on their way, and show the second applied on top of the first. Saves go one after the other and build their payload against the latest confirmed list right before sending, so a failed save never leaks its optimistic state into the next one
export function useProgress(enabled: boolean): ProgressState {
  const { t } = useTranslation()
  const [server, setServer] = useState<ProgressItem[] | null>(null)
  const serverRef = useRef<ProgressItem[]>([])
  const [pending, setPending] = useState<PendingSave[]>([])
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(0)
  const [settledTick, setSettledTick] = useState(-1)
  const [prevEnabled, setPrevEnabled] = useState(enabled)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const nextId = useRef(1)

  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled)
    if (!enabled) {
      setServer(null)
      setPending([])
      setFailed(false)
      setSettledTick(-1)
    }
  }

  useEffect(() => {
    if (!enabled) {
      serverRef.current = []
      return
    }
    let cancelled = false
    fetchProgress()
      .then((list) => {
        if (!cancelled) {
          serverRef.current = list
          setServer(list)
          setFailed(false)
          setSettledTick(tick)
        }
      })
      .catch((e) => {
        console.error(e)
        if (!cancelled) {
          setFailed(true)
          setSettledTick(tick)
        }
      })
    return () => { cancelled = true }
  }, [enabled, tick])

  const items = useMemo(
    () => (server ? pending.reduce((list, p) => applyChanges(list, p.build(list)), server) : null),
    [server, pending],
  )

  const save = useCallback((build: ProgressChangeBuilder): Promise<SaveResult> => {
    const id = nextId.current++
    setPending((p) => [...p, { id, build }])
    const run = queue.current.then(async (): Promise<SaveResult> => {
      const before = serverRef.current
      const changes = build(before)
      if (changes.length === 0) {
        setPending((p) => p.filter((s) => s.id !== id))
        return { ok: true, before, changes }
      }
      try {
        const list = await saveProgress(changes.map(({ subjectId, status, year, period }) => ({ subjectId, status, year, period })))
        serverRef.current = list
        setServer(list)
        return { ok: true, before, changes }
      } catch (e) {
        console.error(e)
        toast.error(t('save.failed'))
        return { ok: false, before, changes }
      } finally {
        setPending((p) => p.filter((s) => s.id !== id))
      }
    })
    queue.current = run
    return run
  }, [t])

  const retry = useCallback(() => { setFailed(false); setTick((n) => n + 1) }, [])

  return { items: enabled ? items : null, loading: enabled && settledTick !== tick, failed: enabled && failed, save, retry }
}
