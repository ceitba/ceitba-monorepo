// The current term SubjectProgressService gives an in-progress row, and the one it calls future, come from deps.clock in Argentina time
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { seedUser } from '../../contract/support/identity';
import { ProgressError } from '../../src/features/progress/errors';
import { SubjectProgressService } from '../../src/features/progress/service';
import { AccountDeletionService } from '../../src/features/user/accountDeletion';
import { InvalidTokenError } from '../../src/http/errors';
import { MutableClock } from '../../src/infra/clock';
import { testApp, type TestApp } from '../support/app';

const clock = new MutableClock('2026-07-31T12:00:00-03:00');
let t: TestApp;
let service: SubjectProgressService;
let user: string;

beforeAll(async () => {
  t = await testApp({ overrides: { clock } });
  service = new SubjectProgressService(t.deps);
}, 60_000);
afterAll(() => t?.close());

beforeEach(async () => {
  await t.sql`TRUNCATE public."user" CASCADE`;
  await t.sql`DELETE FROM public.subject WHERE id = '93.26'`;
  await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('93.26', 'Análisis Matemático I', 6, now())`;
  user = await seedUser(t.sql, 'alumno@itba.edu.ar');
});

test('the last day of July is the first term, the first of August the second', async () => {
  clock.set('2026-07-31T23:59:00-03:00');
  const july = await service.save(user, { items: [{ subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null }] });
  expect(july.items[0]).toMatchObject({ year: 2026, period: 1 });

  // 02:30 UTC on August 1 is still July 31 in Argentina
  clock.set('2026-08-01T02:30:00Z');
  expect((await service.save(user, { items: [{ subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null }] })).items[0]).toMatchObject({ year: 2026, period: 1 });

  clock.set('2026-08-01T00:00:00-03:00');
  expect((await service.save(user, { items: [{ subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null }] })).items[0]).toMatchObject({ year: 2026, period: 2 });
});

test('January 1 starts the first term of the new year', async () => {
  clock.set('2027-01-01T00:00:00-03:00');
  expect((await service.save(user, { items: [{ subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null }] })).items[0]).toMatchObject({ year: 2027, period: 1 });
});

test('the second term of the year is in the future until August 1', async () => {
  const second = { items: [{ subjectId: '93.26', status: 'PASSED' as const, year: 2026, period: 2 }] };
  clock.set('2026-07-31T23:59:00-03:00');
  const err = await service.save(user, second).catch((e) => e);
  expect(err).toBeInstanceOf(ProgressError);
  expect((err as ProgressError).reason).toBe('FUTURE_TERM');
  clock.set('2026-08-01T00:00:00-03:00');
  expect((await service.save(user, second)).items[0]).toMatchObject({ year: 2026, period: 2 });
});

test('concurrent saves serialize under the per-user lock and leave the exact final rows', async () => {
  await t.sql`DELETE FROM public.subject WHERE id IN ('93.27', '93.28')`;
  await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('93.27', 'Álgebra', 6, now()), ('93.28', 'Física I', 6, now())`;
  clock.set('2026-08-15T12:00:00-03:00');
  await service.save(user, {
    items: [
      { subjectId: '93.26', status: 'PASSED', year: 2026, period: 1 },
      { subjectId: '93.27', status: 'PASSED', year: 2026, period: 1 },
    ],
  });

  // Hold tx1 open after saving so tx2 is forced to overlap it on the same rows
  let tx1Saved!: () => void;
  const tx1SavedP = new Promise<void>((r) => { tx1Saved = r; });
  let releaseTx1!: () => void;
  const releaseTx1P = new Promise<void>((r) => { releaseTx1 = r; });

  const tx1 = t.deps.db.transaction(async (tx) => {
    await service.save(user, {
      items: [
        { subjectId: '93.27', status: null, year: null, period: null },
        { subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null },
        { subjectId: '93.28', status: 'PASSED', year: 2026, period: 1 },
      ],
    }, tx);
    tx1Saved();
    await Promise.race([releaseTx1P, Bun.sleep(10_000)]);
  });
  await tx1SavedP;

  let tx2Done = false;
  const tx2 = service.save(user, {
    items: [
      { subjectId: '93.28', status: 'FINAL_PENDING', year: 2026, period: 1 },
      { subjectId: '93.26', status: null, year: null, period: null },
      { subjectId: '93.27', status: 'PASSED', year: 2026, period: 1 },
    ],
  }).then(() => { tx2Done = true; });

  try {
    await Bun.sleep(300);
    expect(tx2Done).toBe(false); // tx2 must wait for tx1's per-user advisory lock
  } finally {
    releaseTx1();
    await Promise.allSettled([tx1, tx2]);
  }
  await Promise.all([tx1, tx2]);

  const final = await service.list(user);
  expect(final.items.map(({ subjectId, status, year, period }) => ({ subjectId, status, year, period }))).toEqual([
    { subjectId: '93.27', status: 'PASSED', year: 2026, period: 1 },
    { subjectId: '93.28', status: 'FINAL_PENDING', year: 2026, period: 1 },
  ]);
});

test('a save that overlaps an anonymizing account deletion waits and leaves zero progress rows', async () => {
  clock.set('2026-08-15T12:00:00-03:00');
  await service.save(user, { items: [{ subjectId: '93.26', status: 'PASSED', year: 2026, period: 1 }] });
  // Seed a retained wiki contribution so DELETE /v1/me anonymizes the user instead of deleting the row
  await t.sql`INSERT INTO wiki.subject_wiki_page (subject_id, content, updated_by, updated_at) VALUES ('93.26', 'Apunte', ${user}::uuid, now())`;

  const deletion = new AccountDeletionService(t.deps);
  let deletedInTx!: () => void;
  const deletedInTxP = new Promise<void>((r) => { deletedInTx = r; });
  let releaseDel!: () => void;
  const releaseDelP = new Promise<void>((r) => { releaseDel = r; });

  const delTx = t.deps.db.transaction(async (tx) => {
    const outcome = await deletion.deleteAccount(user, tx);
    deletedInTx();
    await Promise.race([releaseDelP, Bun.sleep(10_000)]);
    return outcome;
  });
  await deletedInTxP;

  let saveSettled = false;
  const saveP = service.save(user, { items: [{ subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null }] })
    .then(() => { saveSettled = true; return null; })
    .catch((e) => { saveSettled = true; return e; });

  try {
    await Bun.sleep(300);
    expect(saveSettled).toBe(false); // save must wait for account deletion's advisory lock
  } finally {
    releaseDel();
    await Promise.allSettled([delTx, saveP]);
  }

  const [outcome, err] = await Promise.all([delTx, saveP]);
  expect(outcome).toBe('ANONYMIZED');
  expect(err).toBeInstanceOf(InvalidTokenError);
  const rows = await t.sql`SELECT * FROM public.subject_progress WHERE user_id = ${user}::uuid`;
  expect(rows).toHaveLength(0);
});
