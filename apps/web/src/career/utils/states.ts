import type { BadgeTone } from '@/components/ui'
import type { SubjectState } from '@ceitba/career-core'

// One badge tone per state, always shown with its label so the state is never told by color alone
export const STATE_TONE: Record<SubjectState, BadgeTone> = {
  PASSED: 'success',
  FINAL_PENDING: 'warning',
  IN_PROGRESS: 'info',
  AVAILABLE: 'accent',
  BLOCKED: 'neutral',
}
