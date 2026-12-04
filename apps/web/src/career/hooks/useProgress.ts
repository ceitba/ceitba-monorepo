import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '@/components/ui'
import { currentTerm } from '@ceitba/career-core'
import { fetchProgress, saveProgress, type ProgressChange, type ProgressItem } from '../api/progress'
import { todayInArgentina } from '../utils/today'

export interface ChangeWithInfo extends ProgressChange {
  name: string | null
  credits: number | null
}

function applyChanges(prev: ProgressItem[], changes: ChangeWithInfo[]): ProgressItem[] {
  const term = currentTerm(todayInArgentina())
  const byId = new Map(prev.map((i) => [i.subjectId, i]))
  for (const c of changes) {
    if (c.status === null) {
      byId.delete(c.subjectId)
      continue
    }
    const old = byId.get(c.subjectId)
    byId.set(c.subjectId, {
      subjectId: c.subjectId, subjectName: old?.subjectName ?? c.name, credits: old?.credits ?? c.credits,
      status: c.status, year: term.year, period: term.period, updatedAt: old?.updatedAt ?? '',
    })
  }
  return [...byId.values()].sort((a, b) => (a.subjectId < b.subjectId ? -1 : a.subjectId > b.subjectId ? 1 : 0))
}

// The student's progress, only when signed in. A change shows at once and is saved in the background, one save after the other. When a save fails I put back the states those subjects had before it
export function useProgress(enabled: boolean) {
  const { t } = useTranslation()
  const [items, setItems] = useState<ProgressItem[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetchProgress()
      .then((list) => { if (!cancelled) { setItems(list); setFailed(false) } })
      .catch((e) => { console.error(e); if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [enabled, tick])

  const save = useCallback((changes: ChangeWithInfo[]): Promise<boolean> => {
    if (changes.length === 0) return Promise.resolve(true)
    let undo: ProgressItem[] = []
    setItems((prev) => {
      const ids = new Set(changes.map((c) => c.subjectId))
      undo = (prev ?? []).filter((i) => ids.has(i.subjectId))
      return applyChanges(prev ?? [], changes)
    })
    const run = queue.current.then(async () => {
      try {
        setItems(await saveProgress(changes.map(({ subjectId, status }) => ({ subjectId, status }))))
        return true
      } catch (e) {
        console.error(e)
        toast.error(t('save.failed'))
        setItems((prev) => {
          const ids = new Set(changes.map((c) => c.subjectId))
          return [...(prev ?? []).filter((i) => !ids.has(i.subjectId)), ...undo]
            .sort((a, b) => (a.subjectId < b.subjectId ? -1 : a.subjectId > b.subjectId ? 1 : 0))
        })
        return false
      }
    })
    queue.current = run
    return run
  }, [t])

  const retry = useCallback(() => setTick((n) => n + 1), [])

  return { items: enabled ? items : null, failed: enabled && failed, save, retry }
}
