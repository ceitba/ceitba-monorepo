// These tests cover GET and PUT /v1/me/subject-progress, the student's progress in Carrera (docs/SUBJECT-PROGRESS.md)
import { beforeEach, describe, expect, test } from 'bun:test';
import { apiKey, bearer, mintJwt, seedApiKey, seedPlanEntry, truncateUsers, useServer, userIdByEmail } from '../support';

const api = useServer();

const ME = 'alumno@itba.edu.ar';
const OTHER = 'otro@itba.edu.ar';
const as = async (email = ME) => bearer(await mintJwt({ email }));
const put = async (items: unknown, email = ME) => api.put('/v1/me/subject-progress', { as: await as(email), body: { items } });
const get = async (email = ME) => api.get('/v1/me/subject-progress', { as: await as(email) });

describe('SubjectProgress', () => {
  beforeEach(async () => {
    await truncateUsers(api.db);
    await api.db`DELETE FROM public.plan_entry`;
    await api.db`DELETE FROM public.subject WHERE id IN ('93.26', '93.58', '72.31')`;
    await api.db`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('93.26', 'Análisis Matemático I', 6, now()), ('93.58', 'Álgebra', 9, now())`;
  });

  test('anonymousGets401', async () => {
    expect((await api.get('/v1/me/subject-progress')).status).toBe(401);
    expect((await api.put('/v1/me/subject-progress', { body: { items: [{ subjectId: '93.26', status: 'PASSED' }] } })).status).toBe(401);
  });

  test('emptyAtFirst', async () => {
    const r = await get();
    expect(r.status).toBe(200);
    expect(r.text).toBe('{"items":[]}');
  });

  // The exact term follows the server clock, which the in-process test/progress/service.test.ts moves. Here I only check both rows share it
  test('putStoresAndReturnsTheFullListOrderedBySubject', async () => {
    const r = await put([{ subjectId: '93.58', status: 'PASSED' }, { subjectId: '93.26', status: 'IN_PROGRESS' }]);
    expect(r.status).toBe(200);
    const [a, b] = r.json.items;
    expect([a.subjectId, a.subjectName, a.credits, a.status]).toEqual(['93.26', 'Análisis Matemático I', 6, 'IN_PROGRESS']);
    expect([b.subjectId, b.subjectName, b.credits, b.status]).toEqual(['93.58', 'Álgebra', 9, 'PASSED']);
    expect([a.year, a.period]).toEqual([b.year, b.period]);
    expect([1, 2]).toContain(a.period);
    expect((await get()).json).toEqual(r.json);
  });

  test('getMatchesTheResponseBytes', async () => {
    await put([{ subjectId: '93.26', status: 'FINAL_PENDING' }]);
    const userId = await userIdByEmail(api.db, ME);
    await api.db`UPDATE public.subject_progress SET year = 2026, period = 1, updated_at = '2026-05-04 13:14:15.5+00' WHERE user_id = ${userId}`;
    expect((await get()).text).toBe(
      '{"items":[{"subjectId":"93.26","subjectName":"Análisis Matemático I","credits":6,"status":"FINAL_PENDING","year":2026,"period":1,"updatedAt":"2026-05-04T13:14:15.5Z"}]}',
    );
  });

  test('putChangesAStatusAndRestampsTheTerm', async () => {
    await put([{ subjectId: '93.26', status: 'IN_PROGRESS' }]);
    const userId = await userIdByEmail(api.db, ME);
    await api.db`UPDATE public.subject_progress SET year = 2020, period = 1 WHERE user_id = ${userId}`;
    const r = await put([{ subjectId: '93.26', status: 'FINAL_PENDING' }]);
    expect(r.json.items).toMatchObject([{ subjectId: '93.26', status: 'FINAL_PENDING' }]);
    expect(r.json.items[0].year).toBeGreaterThan(2020);
  });

  test('nullStatusDeletesTheRow', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }, { subjectId: '93.58', status: 'PASSED' }]);
    const r = await put([{ subjectId: '93.26', status: null }]);
    expect(r.json.items.map((i: { subjectId: string }) => i.subjectId)).toEqual(['93.58']);
    // Deleting a subject that has no row is not an error
    expect((await put([{ subjectId: '93.26', status: null }])).status).toBe(200);
  });

  // Only a literal null clears a row. I check that a typo in the key or an empty string is a 400 and keeps the saved state
  test('aMissingOrEmptyStatusIs400AndKeepsTheRow', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }]);
    const missing = await put([{ subjectId: '93.26', staus: 'PASSED' }]);
    expect(missing.status).toBe(400);
    // I answer the same error as an unknown status value like APROBADA
    expect(missing.json.error).toBe((await put([{ subjectId: '93.26', status: 'APROBADA' }])).json.error);
    expect((await put([{ subjectId: '93.26', status: '' }])).status).toBe(400);
    expect((await get()).json.items).toMatchObject([{ subjectId: '93.26', status: 'PASSED' }]);
  });

  // A subject can leave every plan after the student marked it. I check the student can still clear that row
  test('aRowWhoseSubjectIsNoLongerKnownCanStillBeCleared', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }]);
    const userId = await userIdByEmail(api.db, ME);
    await api.db`INSERT INTO public.subject_progress (user_id, subject_id, status, year, period, updated_at) VALUES (${userId}, '99.99', 'PASSED', 2025, 2, now())`;
    const r = await put([{ subjectId: '99.99', status: null }]);
    expect(r.status).toBe(200);
    expect(r.json.items.map((i: { subjectId: string }) => i.subjectId)).toEqual(['93.26']);
    expect((await put([{ subjectId: '99.99', status: 'PASSED' }])).status).toBe(400);
  });

  test('aPlanSubjectMissingFromTheSubjectTableIsKnownAndNamedFromThePlan', async () => {
    await api.db`INSERT INTO public.careers (id, name, updated_at) VALUES ('S', 'Informática', now()) ON CONFLICT DO NOTHING`;
    await api.db`INSERT INTO public.plan (id, career_id, name, updated_at) VALUES ('S10', 'S', NULL, now()) ON CONFLICT DO NOTHING`;
    await seedPlanEntry(api.db, { planId: 'S10', subjectId: '72.31', section: 'Obligatorias', year: 1, semester: 2 });
    await api.db`UPDATE public.plan_entry SET subject_name = 'Programación Imperativa', subject_credits = 9 WHERE subject_id = '72.31'`;
    const r = await put([{ subjectId: '72.31', status: 'PASSED' }]);
    expect(r.status).toBe(200);
    expect(r.json.items).toMatchObject([{ subjectId: '72.31', subjectName: 'Programación Imperativa', credits: 9, status: 'PASSED' }]);
  });

  test('unknownSubjectFailsTheWholeRequestAndWritesNothing', async () => {
    const r = await put([{ subjectId: '93.26', status: 'PASSED' }, { subjectId: '99.99', status: 'PASSED' }]);
    expect(r.status).toBe(400);
    expect(r.json.error).toBe('UnknownSubject');
    expect((await get()).json.items).toEqual([]);
  });

  test('invalidBodiesAre400', async () => {
    const empty = await put([]);
    expect(empty.status).toBe(400);
    expect(empty.json.error).toBe('ValidationError');
    expect((await put([{ subjectId: '93.26', status: 'APROBADA' }])).status).toBe(400);
    expect((await put([{ subjectId: null, status: 'PASSED' }])).status).toBe(400);
    const dup = await put([{ subjectId: '93.26', status: 'PASSED' }, { subjectId: '93.26', status: 'IN_PROGRESS' }]);
    expect(dup.status).toBe(400);
    expect(dup.json.error).toBe('DuplicateSubject');
    const many = Array.from({ length: 201 }, (_, i) => ({ subjectId: `X${i}`, status: 'PASSED' }));
    expect((await put(many)).status).toBe(400);
    expect((await get()).json.items).toEqual([]);
  });

  test('eachStudentOnlySeesTheirOwn', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }], ME);
    await put([{ subjectId: '93.58', status: 'IN_PROGRESS' }], OTHER);
    expect((await get(ME)).json.items.map((i: { subjectId: string }) => i.subjectId)).toEqual(['93.26']);
    expect((await get(OTHER)).json.items.map((i: { subjectId: string }) => i.subjectId)).toEqual(['93.58']);
  });

  test('aReadOnlyApiKeyReadsButCannotWrite', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }]);
    const { key } = await seedApiKey(api.db, (await userIdByEmail(api.db, ME))!, []);
    const r = await api.get('/v1/me/subject-progress', { as: apiKey(key) });
    expect(r.status).toBe(200);
    expect(r.json.items).toHaveLength(1);
    const w = await api.put('/v1/me/subject-progress', { as: apiKey(key), body: { items: [{ subjectId: '93.58', status: 'PASSED' }] } });
    expect(w.status).toBe(403);
    expect(w.json.error).toBe('INSUFFICIENT_SCOPE');
  });
});
