// The lists (subject files, folder tree, staff queue), an edit and a sync read files without their stored content.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { sql } from 'drizzle-orm';
import { mintJwt, seedStaff } from '../../contract/support/identity';
import { FakeDriveClient } from '../../src/external/drive';
import { setContent } from '../../src/features/drive/model';
import * as repo from '../../src/features/drive/repo';
import { driveServices } from '../../src/features/drive/services';
import { inSession, Session } from '../../src/features/drive/session';
import { InMemoryObjectStorage } from '../media/support/InMemoryObjectStorage';
import { testApp, type TestApp } from '../support/app';

const OWNER = 'alumno1@itba.edu.ar';
const SOURCE = crypto.randomUUID();
const FOLDER = crypto.randomUUID();
const DOC = crypto.randomUUID();
const PDF = crypto.randomUUID();
const HTML = '<p>MRU uniforme</p>';
const TEXT = 'MRU uniforme';

let t: TestApp;
beforeAll(async () => {
  t = await testApp({ env: { DRIVE_SYNC_USE_FAKE: 'true' }, overrides: { drive: new FakeDriveClient(), storage: new InMemoryObjectStorage() } });
  await t.sql`INSERT INTO public.capability_settings (capability, enabled_for_all) VALUES ('apuntes', true)
              ON CONFLICT (capability) DO UPDATE SET enabled_for_all = true`;
  await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('93.41', 'Física I', 6, now()) ON CONFLICT DO NOTHING`;
  await seedStaff(t.sql, 'staff@itba.edu.ar');
  await get('/v1/me/drive/sources', OWNER); // creates the user row
}, 60_000);
afterAll(async () => {
  if (!t) return;
  driveServices(t.deps).pool.close();
  await t.close();
});

async function get(path: string, email: string) {
  const r = await t.request('GET', path, { headers: { Authorization: `Bearer ${await mintJwt({ email, name: email })}` } });
  expect(r.status).toBe(200);
  return r.json;
}

const content = async () => (await t.sql`SELECT name, html_content, text_content FROM wiki.drive_file WHERE id = ${DOC}`)[0]!;

beforeEach(async () => {
  await t.sql`TRUNCATE wiki.drive_file, wiki.drive_source CASCADE`;
  await t.sql`INSERT INTO wiki.drive_source (id, user_id, root_folder_id, root_name, status, anonymous, consent_version, consented_at, approved_at)
    SELECT ${SOURCE}, id, 'root', 'Apuntes', 'ACTIVE', false, '2026-10', now(), now() FROM public."user" WHERE email = ${OWNER}`;
  const file = (id: string, driveId: string, parent: string, name: string, kind: string, publication: string, html: string | null, text: string | null) =>
    t.sql`INSERT INTO wiki.drive_file (id, source_id, drive_id, parent_drive_id, name, mime_type, kind, owned_by_sharer, effective_subject_id,
        hidden, publication, report_count, html_content, text_content, asset_names, metadata_only, created_at, updated_at)
      VALUES (${id}, ${SOURCE}, ${driveId}, ${parent}, ${name}, 'x/y', ${kind}, true, '93.41', false, ${publication}, 0, ${html}, ${text}, '[]', false, now(), now())`;
  await file(FOLDER, 'd-folder', 'root', 'Física', 'FOLDER', 'PRIVATE', null, null);
  await file(DOC, 'd-doc', 'd-folder', 'Resumen', 'DOC', 'PUBLISHED', HTML, TEXT);
  await file(PDF, 'd-pdf', 'd-folder', 'TP1.pdf', 'PDF', 'PUBLISHED', null, TEXT);
});

describe('listed files', () => {
  let columns: Set<string>;
  let spy: ReturnType<typeof spyOn>;
  beforeEach(() => {
    columns = new Set();
    const rows = Session.prototype.rows;
    spy = spyOn(Session.prototype, 'rows').mockImplementation(async function (this: Session, q) {
      const rs = await rows.call(this, q);
      for (const r of rs) for (const c of Object.keys(r)) columns.add(c);
      return rs;
    });
  });
  afterEach(() => { spy.mockRestore(); });

  const expectNoContent = () => {
    expect(columns).toContain('drive_id');
    expect(columns).not.toContain('html_content');
    expect(columns).not.toContain('text_content');
  };

  test('subjectFilesReadNoContentAndKeepHasHtml', async () => {
    const r = await get('/v1/wiki/subjects/93.41/files', 'lector1@itba.edu.ar');
    expect(r.groups[0].files.map((f: any) => [f.name, f.path, f.hasHtml])).toEqual([['Resumen', 'Física', true], ['TP1.pdf', 'Física', false]]);
    expectNoContent();
  });

  test('treeReadsNoContent', async () => {
    const r = await get(`/v1/me/drive/sources/${SOURCE}/tree`, OWNER);
    expect(r.items.map((i: any) => [i.name, i.parentId])).toEqual([['Física', null], ['Resumen', FOLDER], ['TP1.pdf', FOLDER]]);
    expectNoContent();
  });

  test('staffQueueReadsNoContent', async () => {
    const r = await get('/v1/staff/drive/files?publication=PUBLISHED', 'staff@itba.edu.ar');
    expect(r.total).toBe(2);
    expectNoContent();
  });

  test('anEditReadsNoContentAndKeepsIt', async () => {
    const r = await t.request('PATCH', `/v1/me/drive/files/${PDF}`, { body: { hidden: true }, headers: { Authorization: `Bearer ${await mintJwt({ email: OWNER, name: OWNER })}` } });
    expect(r.status).toBe(200);
    expectNoContent();
    expect((await t.sql`SELECT hidden, text_content FROM wiki.drive_file WHERE id = ${PDF}`)[0]).toEqual({ hidden: true, text_content: TEXT });
    expect(await content()).toEqual({ name: 'Resumen', html_content: HTML, text_content: TEXT });
  });

  test('aWalkReadsNoContent', async () => {
    const { store } = driveServices(t.deps);
    const { generation } = await store.startWalk(SOURCE, 'root', []);
    expect(await store.applyWalk(SOURCE, 'Apuntes', { walked: [], frontier: [], incomplete: false, warning: null, skippedShortcuts: 0 }, generation)).toBe(true);
    expect((await t.sql`SELECT count(*)::int AS n FROM wiki.drive_file WHERE removed_at IS NOT NULL`)[0]!.n).toBe(3);
    expectNoContent();
    expect(await content()).toEqual({ name: 'Resumen', html_content: HTML, text_content: TEXT });
  });
});

test('contentIsReadOnRequest', async () => {
  const [managed, listed] = await inSession(t.deps.db, async (s) =>
    [(await s.queryFiles(sql`f.id = ${DOC}`))[0]!, (await s.listFiles(sql`f.id = ${DOC}`))[0]!] as const);
  expect(listed).toEqual({ ...managed, hasHtml: true });
  expect(await inSession(t.deps.db, async (s) => s.contentOf((await s.fileById(DOC))!))).toEqual({ html: HTML, text: TEXT });
});

test('listSeesPendingChangesAndLaterFlushesKeepTheContent', async () => {
  await inSession(t.deps.db, async (s) => {
    await repo.listFilesOfSource(s, SOURCE);
    const f = (await s.fileById(DOC))!;
    f.name = 'Resumen 2';
    expect((await repo.publishedFilesOfSubject(s, '93.41')).map((x) => x.name)).toEqual(['Resumen 2', 'TP1.pdf']);
    f.name = 'Resumen 3';
  });
  expect(await content()).toEqual({ name: 'Resumen 3', html_content: HTML, text_content: TEXT });
});

test('newContentReplacesTheStoredOneAndIsReadBeforeTheFlush', async () => {
  const copy = { version: 2, fingerprint: 'fp2', html: '<p>v2</p>', pdfKey: 'k.pdf', originalKey: null, originalContentType: null,
    assetPrefix: null, assetNames: [], text: null, metadataOnly: false };
  await inSession(t.deps.db, async (s) => {
    const f = (await s.fileById(DOC))!;
    setContent(f, copy);
    expect(await s.contentOf(f)).toEqual({ html: '<p>v2</p>', text: null });
    await s.flush();
    expect(await s.contentOf(f)).toEqual({ html: '<p>v2</p>', text: null });
    f.name = 'Resumen v2';
  });
  expect(await content()).toEqual({ name: 'Resumen v2', html_content: '<p>v2</p>', text_content: null });
});

test('anOlderEditDoesNotMixItsCopyWithOneStoredMeanwhile', async () => {
  await inSession(t.deps.db, async (s) => {
    const f = (await s.fileById(DOC))!;
    await t.sql`UPDATE wiki.drive_file SET content_fingerprint = 'new', pdf_key = 'new.pdf', html_content = 'new', text_content = 'new' WHERE id = ${DOC}`;
    f.name = 'Editado';
  });
  expect((await t.sql`SELECT name, content_fingerprint, pdf_key, html_content, text_content FROM wiki.drive_file WHERE id = ${DOC}`)[0])
    .toEqual({ name: 'Editado', content_fingerprint: 'new', pdf_key: 'new.pdf', html_content: 'new', text_content: 'new' });
});
