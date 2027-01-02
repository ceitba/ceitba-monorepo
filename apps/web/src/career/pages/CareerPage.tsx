import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { fetchCareersWithPlans, patchMyProfile, type CareerWithPlans } from '@/api/profile'
import { Alert, Button, ErrorState, LoadingRegion, Skeleton, toast } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { patchCachedSession } from '@/store/authStore'
import PlanPicker from '../components/PlanPicker'
import PlanView from '../components/PlanView'
import { usePlanLoad } from '../hooks/usePlanLoad'
import { useProgress } from '../hooks/useProgress'
import { CAREER_BASE } from '../paths'

// The /carrera page. The plan comes from ?plan=, else the signed-in student's profile, else the picker
export default function CareerPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('documentTitle'))
  const { profile, loading: authLoading } = useAuth()
  const [params, setParams] = useSearchParams()
  const [careers, setCareers] = useState<CareerWithPlans[] | null>(null)
  const [careersFailed, setCareersFailed] = useState(false)
  const [careersTick, setCareersTick] = useState(0)
  const [savingPlan, setSavingPlan] = useState(false)
  const [selectedCareerId, setSelectedCareerId] = useState<string | null>(null)
  const careerSelectRef = useRef<HTMLSelectElement | null>(null)
  // Backed by a module-level store keyed by user id so switching plans or leaving /carrera keeps Undo toasts synced without leaking across accounts
  const progress = useProgress(profile?.id ?? null)

  useEffect(() => {
    let cancelled = false
    fetchCareersWithPlans()
      .then((list) => { if (!cancelled) { setCareers(list); setCareersFailed(false) } })
      .catch((e) => { console.error(e); if (!cancelled) setCareersFailed(true) })
    return () => { cancelled = true }
  }, [careersTick])

  const urlPlanId = params.get('plan') || null
  const loadPlan = usePlanLoad(urlPlanId)
  const planId = urlPlanId ?? profile?.plan ?? null
  const [prevPlanId, setPrevPlanId] = useState<string | null>(planId)
  if (planId !== prevPlanId) {
    setPrevPlanId(planId)
    setSelectedCareerId(null)
  }
  const markedCount = progress.items?.length ?? 0
  const askForPlan = !!profile && !profile.plan && !planId
  const choose = (id: string) => setParams({ plan: id })
  // The subjects and requirements routes answer empty for an unknown plan, so I check the id against the careers list
  const owner = planId && careers ? careers.find((c) => c.plans.some((p) => p.id === planId)) : undefined
  const profilePlanKnown = !profile?.plan || !!careers?.some((c) => c.plans.some((p) => p.id === profile.plan))
  // Hide "Guardar como mi plan" while the student switched the Career select to another career without picking a plan yet
  const pickerMatchesOwner = !selectedCareerId || selectedCareerId === owner?.id

  async function saveAsMine() {
    if (!owner || !planId || savingPlan) return
    setSavingPlan(true)
    try {
      const saved = await patchMyProfile({ careerId: owner.id, plan: planId })
      patchCachedSession({ careerId: saved.careerId, plan: saved.plan })
      toast.success(t('picker.saved', { plan: planId }))
    } catch (e) {
      console.error(e)
      toast.error(t('picker.saveFailed'))
    } finally {
      setSavingPlan(false)
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className="outline-hidden container-content py-section-mobile lg:py-12">
      <header className="mb-8 flex flex-col gap-5">
        <div>
          <h1 className="font-display font-bold text-h3 lg:text-h2 lg:font-extrabold text-ink-primary dark:text-night-text">{t('title')}</h1>
          <p className="font-body text-body text-ink-secondary dark:text-night-muted mt-2 max-w-3xl">{t('subtitle')}</p>
        </div>
        {careers && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <PlanPicker
              careers={careers}
              planId={planId}
              onChoose={choose}
              onCareerChange={setSelectedCareerId}
              careerSelectRef={careerSelectRef}
            />
            {profile && !profile.plan && owner && pickerMatchesOwner && (
              <Button variant="outline" loading={savingPlan} onClick={() => { void saveAsMine() }}>{t('picker.save')}</Button>
            )}
          </div>
        )}
      </header>

      {careersFailed && <ErrorState message={t('careersFailed')} onRetry={() => { setCareersFailed(false); setCareersTick((n) => n + 1) }} backTo="/" />}
      {!careersFailed && (!careers || authLoading) && (
        <LoadingRegion>
          <Skeleton className="h-[50vh] rounded-card!" />
        </LoadingRegion>
      )}
      {careers && !authLoading && !planId && (
        <div className="flex flex-col gap-4">
          {progress.failed && (
            <Alert tone="error" action={<Button variant="outline" size="sm" loading={progress.loading} onClick={progress.retry}>{t('retry')}</Button>}>
              {t('progressFailed')}
            </Alert>
          )}
          {askForPlan && markedCount > 0 ? (
            <Alert>{t('picker.pickToSee', { count: markedCount })}</Alert>
          ) : (
            <p className="font-body text-body text-ink-secondary dark:text-night-muted">{t('picker.intro')}</p>
          )}
        </div>
      )}
      {careers && !authLoading && planId && !owner && (
        <ErrorState
          title={t('unknownPlan.title')}
          message={t('unknownPlan.body', { plan: planId })}
          backTo={urlPlanId && profilePlanKnown ? CAREER_BASE : undefined}
          backLabel={t('unknownPlan.back')}
          action={!urlPlanId || !profilePlanKnown ? (
            <Button variant="outline" onClick={() => careerSelectRef.current?.focus()}>{t('unknownPlan.back')}</Button>
          ) : undefined}
        />
      )}
      {careers && !authLoading && planId && owner && (
        <PlanView key={planId} planId={planId} loadPlan={loadPlan} signedIn={!!profile} progress={progress} />
      )}
    </main>
  )
}
