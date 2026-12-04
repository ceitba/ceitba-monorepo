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
import { CAREER_BASE } from '../paths'
import { fetchProgress } from '../api/progress'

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
  const adopting = useRef(false)

  useEffect(() => {
    let cancelled = false
    fetchCareersWithPlans()
      .then((list) => { if (!cancelled) { setCareers(list); setCareersFailed(false) } })
      .catch((e) => { console.error(e); if (!cancelled) setCareersFailed(true) })
    return () => { cancelled = true }
  }, [careersTick])

  const planId = params.get('plan') ?? profile?.plan ?? null

  // Progress is saved per student, not per plan, so a student without a profile plan can have marks and still land on the picker. I count them to tell the student to pick their plan
  const [markedCount, setMarkedCount] = useState(0)
  const askForPlan = !!profile && !profile.plan && !planId
  useEffect(() => {
    if (!askForPlan) return
    let cancelled = false
    fetchProgress().then((items) => { if (!cancelled) setMarkedCount(items.length) }).catch((e) => console.error(e))
    return () => { cancelled = true }
  }, [askForPlan])
  const choose = (id: string) => setParams({ plan: id })
  // The subjects and requirements routes answer empty for an unknown plan, so I check the id against the careers list
  const owner = planId && careers ? careers.find((c) => c.plans.some((p) => p.id === planId)) : undefined

  async function saveAsMine(adopted = false) {
    if (!owner || !planId || adopting.current) return
    adopting.current = true
    setSavingPlan(true)
    try {
      const saved = await patchMyProfile({ careerId: owner.id, plan: planId })
      patchCachedSession({ careerId: saved.careerId, plan: saved.plan })
      toast.success(t(adopted ? 'picker.adopted' : 'picker.saved', { plan: planId }))
    } catch (e) {
      console.error(e)
      toast.error(t('picker.saveFailed'))
    } finally {
      adopting.current = false
      setSavingPlan(false)
    }
  }
  // A student with no plan in their profile marked progress on this one, so I save it as theirs. Without it, Carrera in the navbar opened the picker and their progress looked lost. A profile plan that is already set is never replaced
  const adoptOnMark = profile && !profile.plan ? () => { void saveAsMine(true) } : undefined
  // The notice above the picker promises the same for a student who already has marks, so picking a plan from it saves it right away
  useEffect(() => {
    if (profile && !profile.plan && markedCount > 0 && owner) void saveAsMine(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner?.id, planId, markedCount])

  return (
    <main id="main-content" tabIndex={-1} className="outline-hidden container-content py-section-mobile lg:py-12">
      <header className="mb-8 flex flex-col gap-5">
        <div>
          <h1 className="font-display font-bold text-h3 lg:text-h2 lg:font-extrabold text-ink-primary dark:text-night-text">{t('title')}</h1>
          <p className="font-body text-body text-ink-secondary dark:text-night-muted mt-2 max-w-3xl">{t('subtitle')}</p>
        </div>
        {careers && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <PlanPicker key={planId ?? ''} careers={careers} planId={planId} onChoose={choose} />
            {profile && !profile.plan && owner && (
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
      {careers && !authLoading && !planId && (askForPlan && markedCount > 0 ? (
        <Alert>{t('picker.pickToSee', { count: markedCount })}</Alert>
      ) : (
        <p className="font-body text-body text-ink-secondary dark:text-night-muted">{t('picker.intro')}</p>
      ))}
      {careers && !authLoading && planId && !owner && (
        <ErrorState title={t('unknownPlan.title')} message={t('unknownPlan.body', { plan: planId })} backTo={CAREER_BASE} backLabel={t('unknownPlan.back')} />
      )}
      {careers && !authLoading && planId && owner && (
        <PlanView key={planId} planId={planId} signedIn={!!profile} onMarked={adoptOnMark} />
      )}
    </main>
  )
}
