// Each student only reads and writes their own subject progress rows (docs/SUBJECT-PROGRESS.md)

import type { Deps } from '../../deps';
import { withTx, type Db, type Tx } from '../../db/client';
import { InvalidTokenError } from '../../http/errors';
import { currentTerm, termAfter, type AcademicTerm } from '../../lib/academicTerm';
import { formatOffsetDateTime, parsePgTimestamp, systemNowMicros } from '../../lib/time';
import { isActiveUser } from '../user/deletionRepo';
import type { ProgressResponse, ProgressStatus, SaveProgressRequest } from './dto';
import { ProgressError } from './errors';
import * as repo from './repo';

export class SubjectProgressService {
  constructor(private readonly deps: Deps) {}

  list(userId: string): Promise<ProgressResponse> {
    return withTx(this.deps.db, async (tx) => this.response(await repo.listForUser(tx, userId)), { readOnly: true });
  }

  /** All or nothing. A null status deletes. A row without a term keeps none, except IN_PROGRESS, which gets the current one */
  async save(userId: string, req: SaveProgressRequest, db: Db = this.deps.db): Promise<ProgressResponse> {
    const now = currentTerm(this.deps.clock.today());
    const seen = new Set<string>();
    const items = req.items!.map((i) => {
      const subjectId = i!.subjectId!;
      if (seen.has(subjectId)) throw new ProgressError('DUPLICATE_SUBJECT', `Subject ${subjectId} appears more than once`);
      seen.add(subjectId);
      const status = i!.status as ProgressStatus | null;
      if ((i!.year == null) !== (i!.period == null)) throw new ProgressError('TERM_INCOMPLETE', `Subject ${subjectId} needs both year and period, or neither`);
      let term: AcademicTerm | null = i!.year == null ? null : { year: i!.year, period: i!.period! };
      if (term && termAfter(term, now)) throw new ProgressError('FUTURE_TERM', `Subject ${subjectId} has a term that hasn't started`);
      if (!term && status === 'IN_PROGRESS') term = now;
      return { subjectId, status, term };
    });
    return withTx(db, async (tx) => {
      // Serialize per-user writes (and account deletion) before touching rows so concurrent mixed PUTs cannot deadlock or leave rows on an anonymized account
      await repo.lockUserProgress(tx, userId);
      if (!(await isActiveUser(tx, userId))) throw new InvalidTokenError('User account no longer exists');
      const stamped = systemNowMicros();
      // I only check the subjects being set. A clear must work even when the subject left every plan after the student marked it
      const setting = items.filter((i) => i.status !== null);
      const known = await repo.knownSubjectIds(tx, setting.map((i) => i.subjectId));
      const unknown = setting.find((i) => !known.has(i.subjectId));
      if (unknown) throw new ProgressError('UNKNOWN_SUBJECT', `Unknown subject ${unknown.subjectId}`);
      const bySubjectId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
      const toRemove = items.filter((i) => i.status === null).map((i) => i.subjectId);
      const toUpsert = items
        .flatMap((i) => (i.status === null ? [] : [{ subjectId: i.subjectId, status: i.status, term: i.term }]))
        .sort((a, b) => bySubjectId(a.subjectId, b.subjectId));
      await repo.removeMany(tx, userId, toRemove);
      await repo.upsertMany(tx, userId, toUpsert, stamped);
      return this.response(await repo.listForUser(tx, userId));
    });
  }

  /** Account deletion step: locks the user's progress writes and removes all their rows in the caller's transaction */
  async deleteUserDataIn(tx: Tx, userId: string): Promise<void> {
    await repo.lockUserProgress(tx, userId);
    await repo.removeAllForUser(tx, userId);
  }

  private response(rows: repo.ProgressRow[]): ProgressResponse {
    return {
      items: rows.map((r) => ({
        subjectId: r.subjectId, subjectName: r.subjectName, credits: r.credits, status: r.status,
        year: r.year, period: r.period, updatedAt: formatOffsetDateTime(parsePgTimestamp(r.updatedAt)),
      })),
    };
  }
}
