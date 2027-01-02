// When GET /v1/subjects?plan= may call ITBA. The route is public and a call can take 30 s, so only a
// registered plan the sync hasn't stored gets one, shared by concurrent requests and not repeated right
// after it failed or came back empty.
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { seedCareer, seedPlan, seedPlanEntry } from '../../contract/support/identity';
import { FakeItbaApiClient, type PlanProjection } from '../../src/external/itba';
import { SubjectService } from '../../src/features/subject/service';
import { ExternalApiError } from '../../src/http/errors';
import { MutableClock } from '../../src/infra/clock';
import { testApp, type TestApp } from '../support/app';

class CountingItba extends FakeItbaApiClient {
  calls: string[] = [];
  failing = false;
  /** Set: calls wait for it. */
  gate: Promise<void> | null = null;
  override async getSubjectsByPlan(planId: string): Promise<PlanProjection> {
    this.calls.push(planId);
    await this.gate;
    if (this.failing) throw new ExternalApiError('ITBA', 'getSubjectsByPlan', null);
    return super.getSubjectsByPlan(planId);
  }
}

const itba = new CountingItba();
const clock = new MutableClock('2026-10-05T12:00:00Z');
let t: TestApp;
beforeAll(async () => {
  t = await testApp({ overrides: { itba, clock } });
  await seedCareer(t.sql, 'XC', 'Carrera X');
  // Each test takes its own plan: the wait after a failure is kept per plan.
  for (const id of ['SHARED', 'FAILS', 'FAILS-2', 'EMPTY', 'BACKFILLED', 'SYNCED-LATER', 'REJECTED']) await seedPlan(t.sql, id, 'XC', id);
}, 60_000);
afterAll(async () => { await t?.close(); });
beforeEach(() => {
  itba.reset();
  Object.assign(itba, { calls: [], failing: false, gate: null });
});

const get = (plan: string) => t.request('GET', `/v1/subjects?plan=${encodeURIComponent(plan)}`);
const stub = (planId: string, section = 'Básico') => itba.stubPlan(planId, [{ subjectId: '93.12', planId, section, year: 1, semester: 1,
  dependencies: [], creditsRequired: null, subjectName: 'Algoritmos', subjectCredits: 6 }]);
const store = (planId: string, source: 'ITBA' | 'BACKFILL') =>
  seedPlanEntry(t.sql, { planId, subjectId: '93.12', section: 'Básico', year: 1, semester: 1, source });

test('aPlanThatIsNotRegisteredIs404WithoutCallingItba', async () => {
  stub('NOT-REGISTERED');
  const r = await get('NOT-REGISTERED');
  expect(r.status).toBe(404);
  expect(r.json.message).toBe("Plan with identifier 'NOT-REGISTERED' not found");
  expect(itba.calls).toEqual([]);
});

test('storedEntriesOfAnUnregisteredPlanAreStillServed', async () => {
  await store('ONLY-STORED', 'ITBA');
  expect((await get('ONLY-STORED')).json['Básico']['1']['1'][0].subject_id).toBe('93.12');
  expect(itba.calls).toEqual([]);
});

test('concurrentRequestsShareOneCall', async () => {
  stub('SHARED');
  let open!: () => void;
  itba.gate = new Promise((r) => { open = r; });
  const all = Array.from({ length: 5 }, () => get('SHARED'));
  for (let i = 0; i < 200 && itba.calls.length === 0; i++) await Bun.sleep(5);
  await Bun.sleep(100); // the other four reach the call too
  open();
  expect((await Promise.all(all)).map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
  expect(itba.calls).toEqual(['SHARED']);
});

test('aFailedCallIsNotRepeatedForAMinute', async () => {
  itba.failing = true;
  const first = await get('FAILS');
  expect(first.status).toBe(502);
  const second = await get('FAILS');
  expect([second.status, second.json.message]).toEqual([502, first.json.message]);
  expect(itba.calls).toEqual(['FAILS']);
  // Another plan is not held back.
  expect((await get('FAILS-2')).status).toBe(502);
  expect(itba.calls).toEqual(['FAILS', 'FAILS-2']);

  itba.failing = false;
  stub('FAILS');
  clock.advance(59_999);
  expect((await get('FAILS')).status).toBe(502);
  expect(itba.calls).toEqual(['FAILS', 'FAILS-2']);
  clock.advance(1);
  expect((await get('FAILS')).status).toBe(200);
  expect(itba.calls).toEqual(['FAILS', 'FAILS-2', 'FAILS']);
});

test('anEmptyAnswerIsNotAskedForAgainForAMinute', async () => {
  for (let i = 0; i < 3; i++) expect((await get('EMPTY')).status).toBe(404);
  expect(itba.calls).toEqual(['EMPTY']);
});

test('whileItWaitsABackfilledPlanServesItsStoredCopy', async () => {
  await store('BACKFILLED', 'BACKFILL');
  itba.failing = true;
  for (let i = 0; i < 2; i++) expect((await get('BACKFILLED')).json['Básico']['1']['1'][0].subject_id).toBe('93.12');
  expect(itba.calls).toEqual(['BACKFILLED']);
});

test('aSyncDuringTheWaitIsServedAtOnce', async () => {
  itba.failing = true;
  expect((await get('SYNCED-LATER')).status).toBe(502);
  await store('SYNCED-LATER', 'ITBA');
  expect((await get('SYNCED-LATER')).status).toBe(200);
  expect(itba.calls).toEqual(['SYNCED-LATER']);
});

test('aPlanTheDatabaseRejectsIsNotAskedForAgainForAMinute', async () => {
  stub('REJECTED', 'x'.repeat(300)); // longer than plan_entry.section
  for (let i = 0; i < 3; i++) expect((await get('REJECTED')).status).toBe(404);
  expect(itba.calls).toEqual(['REJECTED']);
});

test('aRequestThatReadThePlanJustBeforeItWasStoredDoesNotCallAgain', async () => {
  const service = new SubjectService(t.deps) as unknown as { fetchAndStore(planId: string): Promise<boolean> };
  await store('STORED-MEANWHILE', 'ITBA');
  expect(await service.fetchAndStore('STORED-MEANWHILE')).toBe(true);
  expect(itba.calls).toEqual([]);
});
