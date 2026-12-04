import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { computeCareerView, type CareerColumn, type PlanEntryInput, type ProgressStatus, type RequirementInput } from '@ceitba/career-core'
import { Alert, Button, ConfirmDialog, EmptyState, ErrorState, LoadingRegion, Skeleton, ToggleGroup, toast } from '@/components/ui'
import { startGoogleSignIn } from '@/store/authStore'
import { fetchPlanEntries, fetchPlanRequirements } from '../api/plans'
import { useProgress, type ChangeWithInfo } from '../hooks/useProgress'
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
export default function PlanView({ planId, signedIn, onMarked }: { planId: string; signedIn: boolean; onMarked?: () => void }) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()
  const [data, setData] = useState<PlanData | null>(null)
  const [failed, setFailed] = useState(false)
  const [tick, setTick] = useState(0)
  const progress = useProgress(signedIn)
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

  if (failed) return <ErrorState message={t('loadFailed')} onRetry={() => setTick((n) => n + 1)} backTo="/" />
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
  // Once a save that marks a subject lands, the page can adopt this plan as the student's (see CareerPage)
  const save = async (changes: ChangeWithInfo[]): Promise<boolean> => {
    const ok = await progress.save(changes)
    if (ok && changes.some((c) => c.status !== null)) onMarked?.()
    return ok
  }
  const setStatus = (subjectId: string, status: ProgressStatus | null) => {
    void save([{ subjectId, status, ...infoOf(subjectId) }])
  }

  async function markColumn(column: CareerColumn) {
    const before = new Map((progress.items ?? []).map((i) => [i.subjectId, i.status]))
    const ids = column.ids.filter((id) => before.get(id) !== 'PASSED')
    setBulk(null)
    if (ids.length === 0) return
    const ok = await save(ids.map((id) => ({ subjectId: id, status: 'PASSED', ...infoOf(id) })))
    if (!ok) return
    toast.success(t('save.bulkDone', { count: ids.length }), {
      label: t('save.undo'),
      onClick: () => { void progress.save(ids.map((id) => ({ subjectId: id, status: before.get(id) ?? null, ...infoOf(id) }))) },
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
        <Alert tone="error" action={<Button variant="outline" size="sm" onClick={progress.retry}>{t('retry')}</Button>}>
          {t('progressFailed')}
        </Alert>
      )}
      {showStates && view.pendingRollover.length > 0 && (
        <RolloverBanner items={view.pendingRollover} onAnswer={setStatus} />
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
        {showStates && view.outsidePlan.length > 0 && <OutsidePlan items={view.outsidePlan} onClear={(id) => setStatus(id, null)} />}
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
          onConfirm={() => void markColumn(bulk)}
          onCancel={() => setBulk(null)}
        />
      )}
    </div>
  )
}
