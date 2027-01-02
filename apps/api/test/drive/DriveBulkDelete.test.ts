// Deleting many drive files at once (disconnect, account deletion, purge, a community folder that
// disappears): which stored copies go, which stay, and that the work does not grow by one query per file.
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { sql } from 'drizzle-orm';
import { mintJwt } from '../../contract/support/identity';
import { FakeDriveClient } from '../../src/external/drive';
import { DriveJanitor, releasable, type BlobRef } from '../../src/features/drive/blobs';
import { driveServices } from '../../src/features/drive/services';
import { inSession, Session } from '../../src/features/drive/session';
import { silentLogger } from '../../src/infra/logger';
import { InMemoryObjectStorage } from '../media/support/InMemoryObjectStorage';
import { testApp, type TestApp } from '../support/app';

/** Fails on the keys in `failing`; records how many deletes ran at once. */
class TestStorage extends InMemoryObjectStorage {
  failing = new Set<string>();
  running = 0;
  most = 0;
  override async delete(key: string) {
    this.most = Math.max(this.most, ++this.running);
    await Bun.sleep(1);
    this.running--;
    if (this.failing.has(key)) throw new Error('storage down');
    await super.delete(key);
  }
}

const A = 'alumna@itba.edu.ar';
const B = 'otro@itba.edu.ar';
const storage = new TestStorage();
let t: TestApp;
let userA: string;
let userB: string;

beforeAll(async () => {
  t = await testApp({ env: { DRIVE_SYNC_USE_FAKE: 'true' }, overrides: { drive: new FakeDriveClient(), storage } });
}, 60_000);
afterAll(async () => {
  driveServices(t.deps).pool.close();
  await t.close();
});
beforeEach(async () => {
  await t.sql`TRUNCATE wiki.drive_file, wiki.drive_source, public."user" CASCADE`;
  await t.sql`INSERT INTO public.capability_settings (capability, enabled_for_all) VALUES ('apuntes', true)
              ON CONFLICT (capability) DO UPDATE SET enabled_for_all = true`;
  storage.clear();
  storage.failing.clear();
  storage.most = 0;
  [userA, userB] = [await user(A), await user(B)];
});

async function user(email: string): Promise<string> {
  const id = crypto.randomUUID();
  await t.sql`INSERT INTO public."user" (id, email, name, created_at, updated_at) VALUES (${id}, ${email}, ${email}, now(), now())`;
  return id;
}

async function source(userId: string | null, root: string, kind = 'STUDENT', parent: string | null = null): Promise<string> {
  const id = crypto.randomUUID();
  await t.sql`INSERT INTO wiki.drive_source (id, user_id, kind, display_name, owner_email, parent_source_id, root_folder_id, root_name, status,
      consent_version, consented_at, approved_at)
    VALUES (${id}, ${userId}, ${kind}, ${userId ? null : 'Archivo'}, ${userId ? null : A}, ${parent}, ${root}, 'Apuntes', 'ACTIVE', '2026-10', now(), now())`;
  return id;
}

/** A row and its stored copy; rows with the same drive id and fingerprint share the key unless one is given. */
async function file(sourceId: string, driveId: string, fingerprint: string | null, key = `drive/${driveId}/${fingerprint}/file.pdf`): Promise<string> {
  const id = crypto.randomUUID();
  await t.sql`INSERT INTO wiki.drive_file (id, source_id, drive_id, name, mime_type, kind, content_fingerprint, pdf_key)
    VALUES (${id}, ${sourceId}, ${driveId}, ${driveId}, 'application/pdf', 'PDF', ${fingerprint}, ${key})`;
  await storage.put(key, 'application/pdf', new Uint8Array(1));
  return id;
}

const call = async (method: string, path: string, email: string) =>
  t.request(method, path, { headers: { Authorization: `Bearer ${await mintJwt({ email, name: email })}` } });
const disconnect = (id: string) => call('DELETE', `/v1/me/drive/sources/${id}`, A);
const rowIds = async () => (await t.sql`SELECT id FROM wiki.drive_file`).map((r) => r.id as string);

/** The one-query-per-file check this replaced, kept as the reference. */
async function perFile(s: Session, refs: BlobRef[], excludedRowIds: string[]): Promise<string[]> {
  const excluded = excludedRowIds.length ? [...new Set(excludedRowIds)] : ['00000000-0000-0000-0000-000000000000'];
  const out = new Set<string>();
  const checked = new Set<string>();
  for (const r of refs) {
    if (r.fingerprint == null || r.keys.length === 0) continue;
    if (checked.has(`${r.driveId}\n${r.fingerprint}`)) continue;
    checked.add(`${r.driveId}\n${r.fingerprint}`);
    const [c] = await s.rows(sql`SELECT count(*)::int AS n FROM wiki.drive_file
      WHERE drive_id = ${r.driveId} AND content_fingerprint = ${r.fingerprint}
        AND id NOT IN (${sql.join(excluded.map((i) => sql`${i}::uuid`), sql`, `)})`);
    if (Number(c!.n) === 0) for (const k of r.keys) out.add(k);
  }
  return [...out];
}

test('releasableAnswersLikeTheOneQueryPerFileCheck', async () => {
  let seed = 20261225;
  const rnd = (n: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return (seed >>> 8) % n;
  };
  const sources = [await source(userA, 'r1'), await source(userA, 'r2'), await source(userB, 'r3')];
  const rows: { id: string; ref: BlobRef }[] = [];
  for (const src of sources) {
    for (let d = 0; d < 40; d++) {
      if (rnd(4) === 0) continue;
      const driveId = `d"\\,{ñ} ${d}`; // characters JSON and array literals quote
      const fingerprint = rnd(6) === 0 ? null : `f'"\\ ${rnd(2)}`;
      const keys = [[], ['a'], ['a', 'b']][rnd(3)]!.map((k) => `drive/${driveId}/${fingerprint}/${k}`);
      rows.push({ id: await file(src, driveId, fingerprint), ref: { driveId, fingerprint, keys } });
    }
  }
  let [freed, kept] = [0, 0];
  await inSession(t.deps.db, async (s) => {
    for (let round = 0; round < 150; round++) {
      const share = 1 + rnd(10);
      const picked = rows.filter(() => rnd(10) < share);
      // A copy no row holds any more, as after a content change.
      const refs = [...picked.map((r) => r.ref), { driveId: 'gone', fingerprint: `f${round}`, keys: [`drive/gone/${round}`] }];
      const excluded = round % 5 === 0 ? [] : picked.filter(() => round % 5 === 1 || rnd(5) > 0).map((r) => r.id);
      const expected = await perFile(s, refs, excluded);
      expect(await releasable(s, refs, excluded)).toEqual(expected);
      freed += expected.length;
      kept += new Set(refs.flatMap((r) => (r.fingerprint == null ? [] : r.keys))).size - expected.length;
    }
    expect(await releasable(s, [], [])).toEqual([]);
  });
  // Both answers were really exercised.
  expect(freed).toBeGreaterThan(500);
  expect(kept).toBeGreaterThan(500);
}, 30_000); // the per-file reference runs thousands of queries: past bun's 5s default on a CI runner

const SHARED = 'drive/shared/v1/file.pdf';
/** One of A's files is also in B's folder, as another row on the same stored copy; another has a newer version there. */
async function sharedCopies() {
  const [a, b] = [await source(userA, 'ra'), await source(userB, 'rb')];
  for (const d of ['shared', 'own1', 'own2', 'edited']) await file(a, d, 'v1');
  const left = [await file(b, 'shared', 'v1'), await file(b, 'edited', 'v2')].sort();
  return { a, b, left, keys: ['drive/edited/v2/file.pdf', SHARED] };
}

test('disconnectKeepsACopySharedWithAnotherSource', async () => {
  const x = await sharedCopies();
  expect((await disconnect(x.a)).status).toBe(204);
  expect((await rowIds()).sort()).toEqual(x.left);
  expect(storage.keys()).toEqual(x.keys);
});

test('accountDeletionKeepsACopySharedWithAnotherSource', async () => {
  const x = await sharedCopies();
  // Its rows are still there when the copies are checked (they go with the user), across several sources.
  const second = await source(userA, 'ra2');
  await file(second, 'shared', 'v1');
  await file(second, 'own1', 'v1');
  expect((await call('DELETE', '/v1/me', A)).status).toBeLessThan(300);
  expect((await rowIds()).sort()).toEqual(x.left);
  expect(storage.keys()).toEqual(x.keys);
});

test('purgeKeepsACopySharedWithAnotherSourceAndFilesNotYetDue', async () => {
  const x = await sharedCopies();
  await t.sql`UPDATE wiki.drive_file SET removed_at = now() - interval '31 days', purge_after = now() - interval '1 day' WHERE source_id = ${x.a}`;
  const due = await file(x.a, 'later', 'v1');
  await t.sql`UPDATE wiki.drive_file SET removed_at = now(), purge_after = now() + interval '30 days' WHERE id = ${due}`;
  await driveServices(t.deps).store.purgeExpired();
  expect((await rowIds()).sort()).toEqual([...x.left, due].sort());
  expect(storage.keys()).toEqual(['drive/edited/v2/file.pdf', 'drive/later/v1/file.pdf', SHARED]);
});

test('aRemovedCommunityFolderKeepsACopySharedWithAnotherSource', async () => {
  const root = await source(null, 'archive', 'COMMUNITY_ROOT');
  const child = await source(null, 'folder', 'COMMUNITY', root);
  const other = await source(userB, 'rb');
  await file(child, 'shared', 'v1');
  await file(child, 'own', 'v1');
  const left = await file(other, 'shared', 'v1');
  expect(await driveServices(t.deps).store.applyCommunityFolders(root, null, [])).toEqual([0, 1]);
  expect(await rowIds()).toEqual([left]);
  expect(storage.keys()).toEqual([SHARED]);
});

test('twoRowsOnTheSameCopyReleaseItOnlyWhenBothGo', async () => {
  const [a1, a2] = [await source(userA, 'ra'), await source(userA, 'ra2')];
  const ids = [await file(a1, 'shared', 'v1'), await file(a2, 'shared', 'v1')];
  const ref = { driveId: 'shared', fingerprint: 'v1', keys: [SHARED] };
  await inSession(t.deps.db, async (s) => {
    expect(await releasable(s, [ref, ref], [ids[0]!])).toEqual([]);
    expect(await releasable(s, [ref, ref], ids)).toEqual([SHARED]);
  });
  await disconnect(a1);
  expect(storage.keys()).toEqual([SHARED]);
  await disconnect(a2);
  expect(storage.keys()).toEqual([]);
});

test('aFailedObjectDeleteDoesNotStopTheOthersAndTheRequestWaitsForAll', async () => {
  const a = await source(userA, 'ra');
  for (let i = 0; i < 30; i++) await file(a, `f${i}`, 'v1');
  storage.failing = new Set([0, 1, 2, 3, 4, 17].map((i) => `drive/f${i}/v1/file.pdf`));
  expect((await disconnect(a)).status).toBe(204);
  expect(storage.running).toBe(0);
  expect(storage.keys()).toEqual([...storage.failing].sort());
  expect(storage.most).toBe(4);
  // A throw before any promise exists (storage not configured) is caught per key too.
  let tried = 0;
  const broken = Object.assign(new InMemoryObjectStorage(), { delete: () => { tried++; throw new Error('not configured'); } });
  await new DriveJanitor(broken, silentLogger).deleteNow(['x', 'y', 'z', 'v', 'w']);
  expect(tried).toBe(5);
});

test('objectsAreDeletedOnlyAfterTheRowsAreCommittedAndNotOnARollback', async () => {
  const a = await source(userA, 'ra');
  const id = await file(a, 'own', 'v1');
  const janitor = new DriveJanitor(storage, silentLogger);
  const drop = (fail: boolean) => inSession(t.deps.db, async (s) => {
    s.deleteFile((await s.fileById(id))!);
    janitor.deleteAfterCommit(s, await releasable(s, [{ driveId: 'own', fingerprint: 'v1', keys: ['drive/own/v1/file.pdf'] }], [id]));
    expect(storage.keys()).toEqual(['drive/own/v1/file.pdf']);
    if (fail) throw new Error('rolled back');
  });
  await expect(drop(true)).rejects.toThrow('rolled back');
  expect(await rowIds()).toEqual([id]);
  expect(storage.keys()).toEqual(['drive/own/v1/file.pdf']);
  await drop(false);
  expect(await rowIds()).toEqual([]);
  expect(storage.keys()).toEqual([]);
});

test('theNumberOfStatementsDoesNotGrowWithTheFiles', async () => {
  const statements = async (files: number) => {
    const src = await source(userA, `r${files}`);
    for (let i = 0; i < files; i++) await file(src, `n${files}-${i}`, 'v1');
    let n = 0;
    await inSession(t.deps.db, async (s) => {
      const execute = s.tx.execute.bind(s.tx);
      s.tx.execute = ((q: Parameters<typeof execute>[0]) => { n++; return execute(q); }) as typeof s.tx.execute;
      const all = await s.queryFiles(sql`f.source_id = ${src}`);
      for (const f of all) s.deleteFile(f);
      expect(await releasable(s, all.map((f) => ({ driveId: f.driveId, fingerprint: f.contentFingerprint, keys: [f.pdfKey!] })), all.map((f) => f.id)))
        .toHaveLength(files);
    });
    return n;
  };
  expect(await statements(3)).toBe(3); // load, delete, check
  expect(await statements(60)).toBe(3);
});
