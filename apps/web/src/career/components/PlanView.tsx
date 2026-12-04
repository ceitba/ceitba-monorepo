import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { computeCareerView, type CareerColumn, type PlanEntryInput, type ProgressStatus, type RequirementInput } from '@ceitba/career-core'
import { Alert, Button, ConfirmDialog, EmptyState, ErrorState, LoadingRegion, Skeleton, ToggleGroup, toast } from '@/components/ui'
import { startGoogleSignIn } from '@/store/authStore'
import { fetchPlanEntries, fetchPlanRequirements } from '../api/plans'
import type { ProgressItem } from '../api/progress'
import type { ChangeWithInfo, ProgressState } from '../hooks/useProgress'
import { careerPlanPath } from '../paths'
import { useIsPhone, useViewChoice } from '../hooks/useViewChoice'
import { todayInArgentina } from '../utils/today'
import CareerList from './CareerList'
import CareerMap from './CareerMap'
import OutsidePlan from './OutsidePlan'
import RolloverBanner from './RolloverBanner'
import SubjectDetail from './SubjectDetail'
import Summary from './Summary'
import { useColumnLabel } from './labels'

interface PlanData { entries: PlanEntryInput[]; requirements: RequirementInput[] }

// This shows one plan as a map or list, with the student's progress on it and the actions that change it
export default function PlanView({ planId, signedIn, progress }: { planId: string; signedIn: boolean; progress: ProgressState }) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()
  const [data, setData] = useState<PlanData | null>(null)
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(0)
  const phone = useIsPhone()
  const [choice, setChoice] = useViewChoice()
  const viewMode = phone ? 'list' : choice
  const [openId, setOpenId] = useState<string | null>(null)
  const [bulk, setBulk] = useState<CareerColumn | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchPlanEntries(planId), fetchPlanRequirements(planId)])
      .then(([entries, requirements]) => { if (!cancelled) { setData({ entries, requirements }); setFailed(false) } })
      .catch((e) => { console.error(e); if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [planId, tick])

  // States only mean something once the progress is loaded. Signed out, or while it loads, the plan shows without them
  const showStates = signedIn && progress.items !== null
  const view = useMemo(() => {
    if (!data) return null
    const marks = (progress.items ?? []).map((i) => ({ subjectId: i.subjectId, name: i.subjectName, credits: i.credits, status: i.status, year: i.year, period: i.period }))
    return computeCareerView(data.entries, data.requirements, marks, todayInArgentina())
  }, [data, progress.items])

  if (failed) return <ErrorState message={t('loadFailed')} onRetry={() => { setFailed(false); setTick((n) => n + 1) }} backTo="/" />
  if (!view) {
    return (
      <LoadingRegion>
        <Skeleton className="h-32 rounded-card! mb-6" />
        <Skeleton className="h-[50vh] rounded-card!" />
      </LoadingRegion>
    )
  }
  if (view.subjects.size === 0) return <EmptyState title={t('empty.title')} body={t('empty.body')} />

  const infoOf = (id: string): Pick<ChangeWithInfo, 'name' | 'credits'> => {
    const s = view.subjects.get(id)
    const o = view.outsidePlan.find((p) => p.subjectId === id)
    return { name: s?.name ?? o?.name ?? null, credits: s?.credits ?? o?.credits ?? null }
  }
  // A subject keeps the term the student took it in when it moves on from Cursando or Final pendiente. Taking it again (back to Cursando) starts a new term
  const buildChange = (current: ProgressItem[], subjectId: string, status: ProgressStatus | null): ChangeWithInfo => {
    const old = current.find((i) => i.subjectId === subjectId)
    const keepTerm = old && status !== null && (status !== 'IN_PROGRESS' || old.status === 'IN_PROGRESS')
    return { subjectId, status, year: keepTerm ? old.year : null, period: keepTerm ? old.period : null, ...infoOf(subjectId) }
  }
  const setStatus = (subjectId: string, status: ProgressStatus | null) => {
    void progress.save((current) => [buildChange(current, subjectId, status)])
  }
  // One-click clears ("Quitar", "La dejé") offer Undo so an accidental click is reversible
  async function clearWithUndo(subjectId: string) {
    const res = await progress.save((current) => (
      current.some((i) => i.subjectId === subjectId) ? [{ subjectId, status: null, year: null, period: null, ...infoOf(subjectId) }] : []
    ))
    if (!res.ok || res.changes.length === 0) return
    const old = res.before.find((i) => i.subjectId === subjectId)
    if (!old) return
    toast.success(t('save.cleared', { subject: old.subjectName ?? infoOf(subjectId).name ?? subjectId }), {
      label: t('save.undo'),
      onClick: () => {
        void progress.save(() => [{ subjectId, status: old.status, year: old.year, period: old.period, name: old.subjectName, credits: old.credits }])
      },
    })
  }
  // "Sigo cursando" moves the subject to the current term, which the API gives an in-progress row without one
  const stillTaking = (subjectId: string) => {
    void progress.save(() => [{ subjectId, status: 'IN_PROGRESS', year: null, period: null, ...infoOf(subjectId) }])
  }

  async function markColumn(column: CareerColumn) {
    setBulk(null)
    const res = await progress.save((current) => {
      const byId = new Map(current.map((i) => [i.subjectId, i]))
      return column.ids
        .filter((id) => byId.get(id)?.status !== 'PASSED')
        .map((id) => buildChange(current, id, 'PASSED'))
    })
    if (!res.ok || res.changes.length === 0) return
    const before = new Map(res.before.map((i) => [i.subjectId, i]))
    const changedIds = res.changes.map((c) => c.subjectId)
    toast.success(t('save.bulkDone', { count: changedIds.length }), {
      label: t('save.undo'),
      onClick: () => {
        void progress.save(() => changedIds.map((id) => {
          const old = before.get(id)
          return { subjectId: id, status: old?.status ?? null, year: old?.year ?? null, period: old?.period ?? null, ...infoOf(id) }
        }))
      },
    })
  }

  const open = openId ? view.subjects.get(openId) ?? null : null
  const bulkCount = bulk ? bulk.ids.filter((id) => view.subjects.get(id)?.state !== 'PASSED').length : 0

  return (
    <div className="flex flex-col gap-8">
      {!signedIn && (
        <Alert action={<Button variant="outline" size="sm" onClick={() => startGoogleSignIn(careerPlanPath(planId))}>{t('signIn.action')}</Button>}>
          {t('signIn.prompt')}
        </Alert>
      )}
      {progress.failed && (
        <Alert tone="error" action={<Button variant="outline" size="sm" loading={progress.loading} onClick={progress.retry}>{t('retry')}</Button>}>
          {t('progressFailed')}
        </Alert>
      )}
      {signedIn && progress.loading && progress.items === null && (
        <LoadingRegion>
          <Skeleton className="h-32 rounded-card!" />
        </LoadingRegion>
      )}
      {showStates && view.pendingRollover.length > 0 && (
        <RolloverBanner
          items={view.pendingRollover}
          onAnswer={(id, status) => {
            if (status === 'IN_PROGRESS') stillTaking(id)
            else if (status === null) void clearWithUndo(id)
            else setStatus(id, status)
          }}
        />
      )}
      {showStates && <Summary view={view} onOpen={setOpenId} />}

      <section aria-label={t('view.label')} className="flex flex-col gap-4">
        {!phone && (
          <ToggleGroup
            joined
            label={t('view.label')}
            value={viewMode}
            onChange={setChoice}
            options={[{ value: 'map', label: t('view.map') }, { value: 'list', label: t('view.list') }]}
            className="self-start"
          />
        )}
        {viewMode === 'map'
          ? <CareerMap view={view} showStates={showStates} onOpen={setOpenId} onMarkColumn={showStates ? setBulk : undefined} />
          : <CareerList view={view} showStates={showStates} onOpen={setOpenId} onMarkColumn={showStates ? setBulk : undefined} />}
        {showStates && view.outsidePlan.length > 0 && <OutsidePlan items={view.outsidePlan} onClear={(id) => { void clearWithUndo(id) }} />}
      </section>

      {open && (
        <SubjectDetail
          subject={open}
          view={view}
          showStates={showStates}
          signedIn={signedIn}
          planId={planId}
          onOpen={setOpenId}
          onSetStatus={(status) => setStatus(open.id, status)}
          onClose={() => setOpenId(null)}
        />
      )}
      {bulk && (
        <ConfirmDialog
          title={t('groups.markTermTitle', { term: columnLabel(bulk) })}
          body={t('groups.markTermBody', { count: bulkCount })}
          confirmLabel={t('groups.markTermConfirm')}
          cancelLabel={t('groups.cancel')}
          danger={false}
          onConfirm={() => void markColumn(bulk)}
          onCancel={() => setBulk(null)}
        />
      )}
    </div>
  )
}
