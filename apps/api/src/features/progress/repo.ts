// The subject_progress table (V70) has one row per student and subject

import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { planEntry, subject } from '../../db/schema/academic';
import { subjectProgress } from '../../db/schema/progress';
import type { AcademicTerm } from '../../lib/academicTerm';
import { toPgTimestamp, type Micros } from '../../lib/time';
import type { ProgressStatus } from './dto';

export interface ProgressRow {
  subjectId: string;
  subjectName: string | null;
  credits: number | null;
  status: ProgressStatus;
  year: number | null;
  period: number | null;
  updatedAt: string;
}

export interface ProgressWrite {
  subjectId: string;
  status: ProgressStatus;
  term: AcademicTerm | null;
}

// A plan subject may be missing from public.subject, so I fall back to its first plan entry for the name and credits. I wrote it as raw SQL because drizzle has no LATERAL join
export async function listForUser(db: Db, userId: string): Promise<ProgressRow[]> {
  const rows = await db.execute<{ subject_id: string; name: string | null; credits: number | null; status: ProgressStatus; year: number | null; period: number | null; updated_at: string }>(sql`
    SELECT p.subject_id, COALESCE(s.name, pe.subject_name) AS name, COALESCE(s.credits, pe.subject_credits) AS credits,
           p.status, p.year, p.period, p.updated_at::text AS updated_at
    FROM public.subject_progress p
    LEFT JOIN public.subject s ON s.id = p.subject_id
    LEFT JOIN LATERAL (
      SELECT e.subject_name, e.subject_credits FROM public.plan_entry e
      WHERE e.subject_id = p.subject_id ORDER BY e.plan_id, e.position LIMIT 1
    ) pe ON true
    WHERE p.user_id = ${userId}
    ORDER BY p.subject_id`);
  return [...rows].map((r) => ({
    subjectId: r.subject_id, subjectName: r.name, credits: r.credits, status: r.status, year: r.year, period: r.period, updatedAt: r.updated_at,
  }));
}

/** The ids among these that are in the subject table or in any plan */
export async function knownSubjectIds(db: Db, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const fromSubjects = await db.select({ id: subject.id }).from(subject).where(inArray(subject.id, ids));
  const fromPlans = await db.selectDistinct({ id: planEntry.subjectId }).from(planEntry).where(inArray(planEntry.subjectId, ids));
  return new Set([...fromSubjects, ...fromPlans].map((r) => r.id));
}

/** One INSERT for every row, so a 200-item request is one round trip */
export async function upsertMany(db: Db, userId: string, rows: ProgressWrite[], now: Micros): Promise<void> {
  if (!rows.length) return;
  const updatedAt = toPgTimestamp(now);
  await db.insert(subjectProgress)
    .values(rows.map((r) => ({ userId, subjectId: r.subjectId, status: r.status, year: r.term?.year ?? null, period: r.term?.period ?? null, updatedAt })))
    .onConflictDoUpdate({
      target: [subjectProgress.userId, subjectProgress.subjectId],
      set: { status: sql`excluded.status`, year: sql`excluded.year`, period: sql`excluded.period`, updatedAt: sql`excluded.updated_at` },
    });
}

/** Serialize concurrent writes and account deletion for one user so mixed PUTs and DELETE /v1/me cannot race or deadlock */
export async function lockUserProgress(db: Db, userId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`subject_progress:${userId}`}, 0))`);
}

export async function removeAllForUser(db: Db, userId: string): Promise<void> {
  await db.delete(subjectProgress).where(eq(subjectProgress.userId, userId));
}

export async function removeMany(db: Db, userId: string, subjectIds: string[]): Promise<void> {
  if (!subjectIds.length) return;
  await db.delete(subjectProgress).where(and(eq(subjectProgress.userId, userId), inArray(subjectProgress.subjectId, subjectIds)));
}
