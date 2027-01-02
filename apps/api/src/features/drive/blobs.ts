// service/drive/DriveBlobs + DriveStorageJanitor. Stored copies are keyed by
// content: drive/<driveId>/<hash of fingerprint>/..., shared by every row with
// the same (driveId, fingerprint); objects are deleted only when no other row
// holds them, after the transaction that drops the rows commits (best effort:
// a failed delete is logged and left behind).

import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { ObjectStorage } from '../../infra/storage';
import type { Logger } from '../../infra/logger';
import { storageKeys, type DriveFile } from './model';
import type { Session } from './session';

export interface BlobRef { driveId: string; fingerprint: string | null; keys: string[] }

export const refOf = (f: DriveFile): BlobRef => ({ driveId: f.driveId, fingerprint: f.contentFingerprint, keys: storageKeys(f) });

/** DriveBlobs.hash: first 8 bytes of SHA-256(fingerprint) as hex. */
export function blobHash(fingerprint: string | null): string {
  return createHash('sha256').update(String(fingerprint), 'utf8').digest('hex').slice(0, 16);
}

export function blobPrefix(driveId: string, fingerprint: string): string {
  return `drive/${driveId.replace(/[^A-Za-z0-9_-]/g, '_')}/${blobHash(fingerprint)}/`;
}

const DELETE_CONCURRENCY = 4;

/** Keys of `refs` that no row outside `excludedRowIds` still uses. */
export async function releasable(s: Session, refs: BlobRef[], excludedRowIds: string[]): Promise<string[]> {
  const copies = new Map<string, BlobRef>();
  for (const r of refs) {
    const id = `${r.driveId}\n${r.fingerprint}`;
    if (r.fingerprint != null && r.keys.length > 0 && !copies.has(id)) copies.set(id, r);
  }
  if (copies.size === 0) return [];
  const list = [...copies.values()];
  const wanted = JSON.stringify(list.map((r, i) => ({ i, d: r.driveId, f: r.fingerprint })));
  // The query names the copies nobody uses, not the used ones: a copy it does not name is kept.
  const free = await s.rows(sql`SELECT w.i FROM jsonb_to_recordset(CAST(${wanted}::text AS jsonb)) AS w(i int, d text, f text)
    WHERE NOT EXISTS (SELECT 1 FROM wiki.drive_file x WHERE x.drive_id = w.d AND x.content_fingerprint = w.f
      AND x.id <> ALL(${`{${excludedRowIds.join(',')}}`}::uuid[]))
    ORDER BY w.i`);
  return [...new Set(free.flatMap((r) => list[Number(r.i)]!.keys))];
}

export class DriveJanitor {
  constructor(private readonly storage: ObjectStorage, private readonly log: Logger) {}

  /** Inside a session: after it commits; without one: now. */
  deleteAfterCommit(s: Session | null, keys: string[]): void {
    if (keys.length === 0) return;
    const copy = [...keys];
    if (s) s.afterCommit(() => this.deleteNow(copy));
    else void this.deleteNow(copy);
  }

  async deleteNow(keys: string[]): Promise<void> {
    const queue = keys.values(); // shared by the workers
    const worker = async () => {
      for (const key of queue) {
        try {
          await this.storage.delete(key);
        } catch (e) {
          this.log.warn({ key, err: (e as Error).message }, 'Drive sync: could not delete stored object');
        }
      }
    };
    await Promise.all(Array.from({ length: DELETE_CONCURRENCY }, worker));
  }
}
