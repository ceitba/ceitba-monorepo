// These are the request schemas and response shapes of subject progress in Carrera (docs/SUBJECT-PROGRESS.md)

import type { z } from 'zod';
import { jv } from '../../http/validation';

export const PROGRESS_STATUSES = ['IN_PROGRESS', 'FINAL_PENDING', 'PASSED'] as const;
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number];

export const MAX_PROGRESS_ITEMS = 200;

/** A null status clears the subject */
export const SaveProgressRequest = jv.object({
  items: jv.list(jv.object({
    subjectId: jv.string({ notBlank: true, size: { max: 32 } }),
    status: jv.enum(PROGRESS_STATUSES),
  }, { notNull: true }), { notNull: true, notEmpty: true, size: { max: MAX_PROGRESS_ITEMS } }),
});
export type SaveProgressRequest = NonNullable<z.output<typeof SaveProgressRequest>>;

export interface ProgressItemResponse {
  subjectId: string;
  /** From the subject table, else the subject's first plan entry. Null when neither has it */
  subjectName: string | null;
  credits: number | null;
  status: ProgressStatus;
  /** The term the row was last written in */
  year: number;
  period: number;
  updatedAt: string;
}

export interface ProgressResponse { items: ProgressItemResponse[] }
