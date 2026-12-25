import { useCallback, useEffect, useRef } from 'react'
import { fetchPlanEntries, fetchPlanRequirements, type PlanData } from '../api/plans'

export type LoadPlan = (planId: string) => Promise<PlanData>

// Starts loading the plan named in the URL right away, while the page still waits for the careers list and the session.
// PlanView calls the returned function and gets that same request. Only the last plan is kept, and a failed one never is
export function usePlanLoad(urlPlanId: string | null): LoadPlan {
  const last = useRef<{ planId: string; data: Promise<PlanData> } | null>(null)
  const load = useCallback((planId: string) => {
    if (last.current?.planId === planId) return last.current.data
    const data = Promise.all([fetchPlanEntries(planId), fetchPlanRequirements(planId)])
      .then(([entries, requirements]) => ({ entries, requirements }))
    last.current = { planId, data }
    data.catch(() => { if (last.current?.data === data) last.current = null })
    return data
  }, [])
  useEffect(() => { if (urlPlanId) void load(urlPlanId) }, [urlPlanId, load])
  return load
}
