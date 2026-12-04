// Each student only reads and writes their own subject progress rows (docs/SUBJECT-PROGRESS.md)

import type { Deps } from '../../deps';
import { withTx } from '../../db/client';
import { currentTerm } from '../../lib/academicTerm';
import { formatOffsetDateTime, parsePgTimestamp, systemNowMicros } from '../../lib/time';
import type { ProgressResponse, ProgressStatus, SaveProgressRequest } from './dto';
import { ProgressError } from './errors';
import * as repo from './repo';

export class SubjectProgressService {
  constructor(private readonly deps: Deps) {}

  list(userId: string): Promise<ProgressResponse> {
    return withTx(this.deps.db, async (tx) => this.response(await repo.listForUser(tx, userId)), { readOnly: true });
  }

  /** All or nothing. Every written row is stamped with the current term, a null status deletes */
  save(userId: string, req: SaveProgressRequest): Promise<ProgressResponse> {
    const items = req.items!.map((i) => ({ subjectId: i!.subjectId!, status: i!.status as ProgressStatus | null }));
    const seen = new Set<string>();
    for (const i of items) {
      if (seen.has(i.subjectId)) throw new ProgressError('DUPLICATE_SUBJECT', `Subject ${i.subjectId} appears more than once`);
      seen.add(i.subjectId);
    }
    const term = currentTerm(this.deps.clock.today());
    const now = systemNowMicros();
    return withTx(this.deps.db, async (tx) => {
      // I only check the subjects being set. A clear must work even when the subject left every plan after the student marked it
      const setting = items.filter((i) => i.status !== null);
      const known = await repo.knownSubjectIds(tx, setting.map((i) => i.subjectId));
      const unknown = setting.find((i) => !known.has(i.subjectId));
      if (unknown) throw new ProgressError('UNKNOWN_SUBJECT', `Unknown subject ${unknown.subjectId}`);
      await repo.removeMany(tx, userId, items.filter((i) => i.status === null).map((i) => i.subjectId));
      await repo.upsertMany(tx, userId, items.flatMap((i) => (i.status === null ? [] : [{ subjectId: i.subjectId, status: i.status }])), term, now);
      return this.response(await repo.listForUser(tx, userId));
    });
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
