import { apiGet } from '@/api/client'
import type { PlanEntryInput, RequirementInput } from '@ceitba/career-core'

export interface PlanData { entries: PlanEntryInput[]; requirements: RequirementInput[] }

// GET /plans/{planId}/subjects answers in the old plan_subject shape, and I flatten it here. planId may contain spaces, so I always URL-encode it
interface PlanSubjectRaw {
  subjectId: string
  section: string | null
  year: number | null
  semester: number | null
  dependencies: string[] | null
  creditsRequired: number | null
  subject: { id: string; name: string; credits: number | null } | null
}

export async function fetchPlanEntries(planId: string): Promise<PlanEntryInput[]> {
  const list = await apiGet<PlanSubjectRaw[]>(`/plans/${encodeURIComponent(planId)}/subjects`)
  return list.map((s) => ({
    subjectId: s.subjectId,
    name: s.subject?.name ?? s.subjectId,
    credits: s.subject?.credits ?? null,
    year: s.year,
    semester: s.semester,
    section: s.section,
    dependencies: s.dependencies ?? [],
    creditsRequired: s.creditsRequired ?? 0,
  }))
}

export function fetchPlanRequirements(planId: string): Promise<RequirementInput[]> {
  return apiGet<RequirementInput[]>(`/plans/${encodeURIComponent(planId)}/requirements`)
}
