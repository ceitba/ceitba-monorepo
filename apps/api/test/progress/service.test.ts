// The current term SubjectProgressService gives an in-progress row, and the one it calls future, come from deps.clock in Argentina time
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { seedUser } from '../../contract/support/identity';
import { ProgressError } from '../../src/features/progress/errors';
import { SubjectProgressService } from '../../src/features/progress/service';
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

test('concurrent saves with opposing order and mixed deletes do not deadlock', async () => {
  await t.sql`DELETE FROM public.subject WHERE id IN ('93.27', '93.28')`;
  await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('93.27', 'Álgebra', 6, now()), ('93.28', 'Física I', 6, now())`;
  clock.set('2026-08-15T12:00:00-03:00');
  await service.save(user, {
    items: [
      { subjectId: '93.26', status: 'PASSED', year: 2026, period: 1 },
      { subjectId: '93.27', status: 'PASSED', year: 2026, period: 1 },
    ],
  });
  await Promise.all([
    service.save(user, {
      items: [
        { subjectId: '93.27', status: null, year: null, period: null },
        { subjectId: '93.26', status: 'IN_PROGRESS', year: null, period: null },
        { subjectId: '93.28', status: 'PASSED', year: 2026, period: 1 },
      ],
    }),
    service.save(user, {
      items: [
        { subjectId: '93.28', status: 'FINAL_PENDING', year: 2026, period: 1 },
        { subjectId: '93.26', status: null, year: null, period: null },
        { subjectId: '93.27', status: 'PASSED', year: 2026, period: 1 },
      ],
    }),
  ]);
  const final = await service.list(user);
  expect(final.items.length).toBeGreaterThan(0);
});
