// These are the request schemas and response shapes of subject progress in Carrera (docs/SUBJECT-PROGRESS.md)

import { z } from 'zod';
import { jv } from '../../http/validation';

export const PROGRESS_STATUSES = ['IN_PROGRESS', 'FINAL_PENDING', 'PASSED'] as const;
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number];

export const MAX_PROGRESS_ITEMS = 200;

// jv.enum reads a missing key and an empty string as null, and a null status deletes the row. So a typo in the key would delete the student's progress with a 200. I swap a missing or empty status for a value jv.enum cannot bind, so only a literal null clears
const explicitStatus = (raw: unknown) =>
  raw && typeof raw === 'object' && !Array.isArray(raw) && ((raw as { status?: unknown }).status === undefined || (raw as { status?: unknown }).status === '')
    ? { ...raw, status: {} }
    : raw;

/** A null status clears the subject. year and period, both or neither, say when the student took it */
export const SaveProgressRequest = jv.object({
  items: jv.list(z.preprocess(explicitStatus, jv.object({
    subjectId: jv.string({ notBlank: true, size: { max: 32 } }),
    status: jv.enum(PROGRESS_STATUSES),
    year: jv.int({ min: 2000, max: 2100 }),
    period: jv.int({ min: 1, max: 2 }),
  }, { notNull: true })), { notNull: true, notEmpty: true, size: { max: MAX_PROGRESS_ITEMS } }),
});
export type SaveProgressRequest = NonNullable<z.output<typeof SaveProgressRequest>>;

export interface ProgressItemResponse {
  subjectId: string;
  /** From the subject table, else the subject's first plan entry. Null when neither has it */
  subjectName: string | null;
  credits: number | null;
  status: ProgressStatus;
  /** The term the student took it in, null when they didn't say. Always set for IN_PROGRESS */
  year: number | null;
  period: number | null;
  updatedAt: string;
}

export interface ProgressResponse { items: ProgressItemResponse[] }
