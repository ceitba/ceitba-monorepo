import { apiGet, apiSend } from '@/api/client'
import type { ProgressStatus } from '@ceitba/career-core'

// These calls read and save the signed-in student's progress (apps/api/docs/SUBJECT-PROGRESS.md)
export interface ProgressItem {
  subjectId: string
  subjectName: string | null
  credits: number | null
  status: ProgressStatus
  year: number
  period: number
  updatedAt: string
}

export interface ProgressChange {
  subjectId: string
  status: ProgressStatus | null
}

export async function fetchProgress(): Promise<ProgressItem[]> {
  return (await apiGet<{ items: ProgressItem[] }>('/me/subject-progress')).items
}

/** All or nothing, at most 200 changes. A null status clears the subject. Returns the full list */
export async function saveProgress(changes: ProgressChange[]): Promise<ProgressItem[]> {
  return (await apiSend<{ items: ProgressItem[] }>('PUT', '/me/subject-progress', { items: changes })).items
}
