// Subject progress in Carrera (docs/SUBJECT-PROGRESS.md). Each student only reads and writes their own rows

import type { Deps } from '../../deps';
import { withTx } from '../../db/client';
import { currentTerm } from '../review/service';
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
      const known = await repo.knownSubjectIds(tx, [...seen]);
      const unknown = items.find((i) => !known.has(i.subjectId));
      if (unknown) throw new ProgressError('UNKNOWN_SUBJECT', `Unknown subject ${unknown.subjectId}`);
      for (const i of items) {
        if (i.status === null) await repo.remove(tx, userId, i.subjectId);
        else await repo.upsert(tx, userId, i.subjectId, i.status, term.year, term.period, now);
      }
      return this.response(await repo.listForUser(tx, userId));
    });
  }

  private response(rows: repo.ProgressRow[]): ProgressResponse {
    return {
      items: rows.map((r) => ({
        subjectId: r.subjectId, subjectName: r.subjectName, credits: r.credits, status: r.status as ProgressStatus,
        year: r.year, period: r.period, updatedAt: formatOffsetDateTime(parsePgTimestamp(r.updatedAt)),
      })),
    };
  }
}
