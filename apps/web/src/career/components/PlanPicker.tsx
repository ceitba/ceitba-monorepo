import { useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { CareerWithPlans } from '@/api/profile'
import { Field, selectClass } from '@/components/ui'

// The student picks a career, then a plan. Choosing a plan calls onChoose, which writes ?plan= so the choice is in the URL
export default function PlanPicker({ careers, planId, onChoose, onCareerChange, careerSelectRef }: {
  careers: CareerWithPlans[]
  planId: string | null
  onChoose: (planId: string) => void
  onCareerChange?: (careerId: string) => void
  careerSelectRef?: RefObject<HTMLSelectElement | null>
}) {
  const { t } = useTranslation()
  const owner = planId ? careers.find((c) => c.plans.some((p) => p.id === planId)) : undefined
  const [careerId, setCareerId] = useState<string>(owner?.id ?? '')
  const [prevPlanId, setPrevPlanId] = useState<string | null>(planId)
  if (planId !== prevPlanId) {
    setPrevPlanId(planId)
    setCareerId(owner?.id ?? '')
  }
  const career = careers.find((c) => c.id === careerId)

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
      <Field label={t('picker.career')} className="sm:w-72">
        {(props) => (
          <select
            {...props}
            ref={careerSelectRef}
            value={careerId}
            onChange={(e) => {
              const nextId = e.target.value
              const next = careers.find((c) => c.id === nextId)
              setCareerId(nextId)
              onCareerChange?.(nextId)
              if (next && next.plans.length === 1) onChoose(next.plans[0]!.id)
            }}
            className={selectClass()}
          >
            <option value="" disabled>{t('picker.chooseCareer')}</option>
            {careers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
      </Field>
      <Field label={t('picker.plan')} className="sm:w-48">
        {(props) => (
          <select
            {...props}
            value={career && career.plans.some((p) => p.id === planId) ? planId! : ''}
            onChange={(e) => onChoose(e.target.value)}
            disabled={!career}
            className={selectClass()}
          >
            <option value="" disabled>{t('picker.choosePlan')}</option>
            {(career?.plans ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
      </Field>
    </div>
  )
}
