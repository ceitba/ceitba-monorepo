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

interface PendingSave { id: number; changes: ChangeWithInfo[] }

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

// The student's progress, only when signed in. I keep the last list the API confirmed apart from the saves still on their way, and show the second applied on top of the first. Saves go one after the other. A save that fails is dropped from the pending ones, so the page goes back to what the API holds and never shows a state that was not saved
export function useProgress(enabled: boolean) {
  const { t } = useTranslation()
  const [server, setServer] = useState<ProgressItem[] | null>(null)
  const [pending, setPending] = useState<PendingSave[]>([])
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const nextId = useRef(1)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetchProgress()
      .then((list) => { if (!cancelled) { setServer(list); setFailed(false) } })
      .catch((e) => { console.error(e); if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [enabled, tick])

  const items = useMemo(
    () => (server ? pending.reduce((list, p) => applyChanges(list, p.changes), server) : null),
    [server, pending],
  )

  const save = useCallback((changes: ChangeWithInfo[]): Promise<boolean> => {
    if (changes.length === 0) return Promise.resolve(true)
    const id = nextId.current++
    setPending((p) => [...p, { id, changes }])
    const run = queue.current.then(async () => {
      try {
        const list = await saveProgress(changes.map(({ subjectId, status, year, period }) => ({ subjectId, status, year, period })))
        setServer(list)
        return true
      } catch (e) {
        console.error(e)
        toast.error(t('save.failed'))
        return false
      } finally {
        setPending((p) => p.filter((s) => s.id !== id))
      }
    })
    queue.current = run
    return run
  }, [t])

  const retry = useCallback(() => { setFailed(false); setTick((n) => n + 1) }, [])

  return { items: enabled ? items : null, failed: enabled && failed, save, retry }
}
