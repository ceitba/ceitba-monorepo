// Carrera is mounted at /carrera inside the CEITBA app. Its routes are relative to that (CareerApp), but links and navigate() take absolute paths, so I build them here
export const CAREER_BASE = '/carrera'

export function careerPlanPath(planId?: string | null): string {
  return planId ? `${CAREER_BASE}?plan=${encodeURIComponent(planId)}` : CAREER_BASE
}
