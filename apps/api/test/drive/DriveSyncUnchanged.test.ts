// What a sync writes to wiki.drive_file. Every walk marks the files it reaches
// (seen_generation, which decides what is REMOVED), so a sync without changes in
// Drive must still mark them all, but without rewriting their content.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { seedUser } from '../../contract/support/identity';
import { FakeDriveClient, type DriveItem } from '../../src/external/drive';
import { driveServices } from '../../src/features/drive/services';
import { MutableClock } from '../../src/infra/clock';
import { InMemoryObjectStorage } from '../media/support/InMemoryObjectStorage';
import { testApp, type TestApp } from '../support/app';

const OWNER = 'alumno1@itba.edu.ar';
const clock = new MutableClock('2026-10-05T12:00:00Z');

/** Each folder listing can take longer than a source's walk budget, so a slice lists one folder. */
class SlowDrive extends FakeDriveClient {
  slow = false;
  override async listChildren(id: string): Promise<DriveItem[]> {
    if (this.slow) clock.advance(100_000);
    return super.listChildren(id);
  }
}

let t: TestApp;
let source: string;
const drive = new SlowDrive();

beforeAll(async () => {
  t = await testApp({ env: { DRIVE_SYNC_USE_FAKE: 'true' }, overrides: { drive, storage: new InMemoryObjectStorage(), clock } });
  // One row per UPDATE statement: how many files it wrote, and whether it wrote their content columns.
  await t.sql.unsafe(`
    CREATE TABLE public.file_update (id serial, kind text, files int);
    CREATE FUNCTION public.log_files() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN INSERT INTO public.file_update (kind, files) SELECT 'any', count(*) FROM changed; RETURN NULL; END $$;
    CREATE FUNCTION public.log_content() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN INSERT INTO public.file_update (kind) VALUES ('content'); RETURN NULL; END $$;
    CREATE TRIGGER log_files AFTER UPDATE ON wiki.drive_file REFERENCING NEW TABLE AS changed
      FOR EACH STATEMENT EXECUTE FUNCTION public.log_files();
    CREATE TRIGGER log_content AFTER UPDATE OF html_content, text_content ON wiki.drive_file
      FOR EACH STATEMENT EXECUTE FUNCTION public.log_content();`);
}, 60_000);
afterAll(async () => {
  if (t) driveServices(t.deps).pool.close();
  await t?.close();
});

const sync = () => driveServices(t.deps).sync.syncSource(source);
const files = async (): Promise<any[]> => await t.sql`SELECT * FROM wiki.drive_file ORDER BY drive_id`;
const file = async (driveId: string) => (await files()).find((f) => f.drive_id === driveId);
const generations = async () => Object.fromEntries((await files()).map((f) => [f.drive_id, Number(f.seen_generation)]));
const removed = async () => (await files()).filter((f) => f.removed_at != null).map((f) => f.drive_id);
/** Runs one sync and returns its UPDATE statements on drive_file. */
async function updatesOf(outcome: string) {
  await t.sql`TRUNCATE public.file_update`;
  expect(await sync()).toBe(outcome as never);
  const log = await t.sql`SELECT kind, files FROM public.file_update ORDER BY id`;
  return { files: log.filter((l) => l.kind === 'any').map((l) => l.files), content: log.filter((l) => l.kind === 'content').length };
}

describe('what a sync writes', () => {
  beforeEach(async () => {
    await t.sql`TRUNCATE wiki.drive_file, wiki.drive_source, public."user" CASCADE`;
    drive.reset();
    drive.slow = false;
    drive.folder('root', 'Apuntes', null, OWNER)
      .folder('a', 'Teoría', 'root', OWNER)
      .doc('a1', 'Resumen', 'a', OWNER, '<p>MRU uniforme</p>')
      .doc('a2', 'Apunte', 'a', OWNER, '<p>MRUV</p>')
      .folder('b', 'Práctica', 'root', OWNER)
      .doc('b1', 'Guía 1', 'b', OWNER, '<p>Ejercicio 1</p>')
      .doc('b2', 'Guía 2', 'b', OWNER, '<p>Ejercicio 2</p>');
    source = crypto.randomUUID();
    await t.sql`INSERT INTO wiki.drive_source (id, user_id, root_folder_id, root_name, status, anonymous, consent_version, consented_at)
      VALUES (${source}, ${await seedUser(t.sql, OWNER)}, 'root', 'Apuntes', 'ACTIVE', false, '2026-10', now())`;
    expect(await sync()).toBe('SYNCED');
  });

  test('without changes in Drive: one UPDATE marks every file and leaves the rest of the row alone', async () => {
    const before = await files();
    expect(before).toHaveLength(6);
    expect(await updatesOf('SYNCED')).toEqual({ files: [6], content: 0 });

    const after = await files();
    const rest = ({ seen_generation, updated_at, ...f }: any) => f;
    expect(after.map(rest)).toEqual(before.map(rest));
    expect(after.map((f) => Number(f.seen_generation))).toEqual(before.map((f) => Number(f.seen_generation) + 1));
    // The staff queue sorts by updated_at: a sync still moves it on every file.
    for (const [i, f] of after.entries()) expect(f.updated_at.getTime()).toBeGreaterThan(before[i].updated_at.getTime());
  });

  test('a file that left Drive is REMOVED, the unchanged ones are not', async () => {
    drive.remove('a2');
    // The mark on the five files left, then the removed file's own two (removed_at, publication).
    expect(await updatesOf('SYNCED')).toEqual({ files: [5, 1, 1], content: 2 });
    expect(await removed()).toEqual(['a2']);
    expect((await file('a2')).publication).toBe('REMOVED');
    expect(await generations()).toEqual({ a: 2, a1: 2, a2: 1, b: 2, b1: 2, b2: 2 });
    // Still out on the next one, and the file that comes back is live again.
    await sync();
    expect(await removed()).toEqual(['a2']);
    drive.doc('a2', 'Apunte', 'a', OWNER, '<p>MRUV</p>');
    await sync();
    expect(await removed()).toEqual([]);
    expect(Number((await file('a2')).seen_generation)).toBe(4);
  });

  test('a walk cut by the budget and resumed removes only what no slice reached', async () => {
    drive.remove('a2');
    drive.remove('b2');
    drive.slow = true;
    // Slice 1 lists the root, slice 2 folder a, slice 3 folder b.
    expect(await updatesOf('PARTIAL')).toEqual({ files: [2], content: 0 });
    expect(await generations()).toEqual({ a: 2, a1: 1, a2: 1, b: 2, b1: 1, b2: 1 });
    expect(await removed()).toEqual([]);

    expect(await updatesOf('PARTIAL')).toEqual({ files: [1], content: 0 });
    expect(await generations()).toEqual({ a: 2, a1: 2, a2: 1, b: 2, b1: 1, b2: 1 });
    expect(await removed()).toEqual([]);

    expect(await sync()).toBe('SYNCED');
    expect(await generations()).toEqual({ a: 2, a1: 2, a2: 1, b: 2, b1: 2, b2: 1 });
    expect(await removed()).toEqual(['a2', 'b2']);
  });

  test('a file whose metadata changed too is stored whole, with its generation', async () => {
    const before = await file('a1');
    drive.move('a1', 'b');
    const { files: written } = await updatesOf('SYNCED');
    // a1's own UPDATE, then the mark on the other five (a later UPDATE stores a1's checked copy).
    expect(written.slice(0, 2)).toEqual([1, 5]);
    const after = await file('a1');
    expect(after).toMatchObject({ id: before.id, parent_drive_id: 'b', html_content: before.html_content, text_content: before.text_content });
    expect(Number(after.drive_version)).toBe(Number(before.drive_version) + 1);
    expect(await generations()).toEqual({ a: 2, a1: 2, a2: 2, b: 2, b1: 2, b2: 2 });
    expect(await removed()).toEqual([]);
  });
});
