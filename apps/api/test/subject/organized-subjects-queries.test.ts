// The commission tables keep every term ever synced, so GET /v1/subjects?plan=
// must read class times only for the commissions it shows.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { seedCareer, seedPlan } from '../../contract/support/identity';
import { FakeItbaApiClient } from '../../src/external/itba';
import { testApp, type TestApp } from '../support/app';

const fake = new FakeItbaApiClient(null);
let t: TestApp;
beforeAll(async () => {
  t = await testApp({ overrides: { itba: fake } });
  await seedCareer(t.sql, 'S', 'Informática');
  await seedPlan(t.sql, 'S10-Rev23', 'S', 'Plan 2023');
}, 60_000);
afterAll(async () => { await t?.close(); });

test('classTimesAreReadOnlyForTheTermShown', async () => {
  const subject = (subjectId: string) => ({ subjectId, planId: 'S10-Rev23', section: 'Ciclo Básico', year: 1, semester: 1,
    dependencies: [], creditsRequired: null, subjectName: subjectId, subjectCredits: 6 });
  fake.stubPlan('S10-Rev23', [subject('93.12'), subject('93.13')]);
  // 93.12 has a running term; 93.13 only ended ones, so it falls back to the latest.
  for (const [id, code, start, end] of [
    ['old-1', '93.12', '2024-03-01', '2024-07-10'], ['running', '93.12', '2025-03-01', '2099-07-10'],
    ['old-2', '93.13', '2024-03-01', '2024-07-10'], ['last-ended', '93.13', '2025-03-01', '2025-07-10'],
  ] as const) {
    await t.sql`INSERT INTO public.commission (id, subject_code, commission_name, course_start, course_end, enrolled_students, quota, subject_type)
                VALUES (${id}, ${code}, 'A', ${start}, ${end}, 0, 0, 'SEMESTRAL')`;
    await t.sql`INSERT INTO public.commission_time (course_id, day, classroom, building, hour_from, hour_to)
                VALUES (${id}, 'MONDAY', '101F', 'SDF', '08:00', '11:00')`;
  }

  const timeReads: unknown[][] = [];
  t.deps.sql.options.debug = (_connection, query, parameters) => {
    if (query.includes('commission_time')) timeReads.push([...parameters]);
  };
  const r = await t.request('GET', '/v1/subjects?plan=S10-Rev23');
  t.deps.sql.options.debug = false;

  expect(r.status).toBe(200);
  const shown = r.json['Ciclo Básico']['1']['1'].map((s: any) => [s.subject_id, s.past_term, s.commissions.map((c: any) => [c.commission_id, c.schedule.length])]);
  expect(shown).toEqual([['93.12', false, [['running', 1]]], ['93.13', true, [['last-ended', 1]]]]);
  expect(timeReads).toEqual([['running', 'last-ended']]);
});
