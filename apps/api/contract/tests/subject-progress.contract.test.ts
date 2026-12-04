// GET and PUT /v1/me/subject-progress, the student's progress in Carrera (docs/SUBJECT-PROGRESS.md)
import { beforeEach, describe, expect, test } from 'bun:test';
import { apiKey, bearer, mintJwt, seedApiKey, seedPlanEntry, truncateUsers, useServer, userIdByEmail } from '../support';

const api = useServer();

const ME = 'alumno@itba.edu.ar';
const OTHER = 'otro@itba.edu.ar';
const as = async (email = ME) => bearer(await mintJwt({ email }));
const put = async (items: unknown, email = ME) => api.put('/v1/me/subject-progress', { as: await as(email), body: { items } });
const get = async (email = ME) => api.get('/v1/me/subject-progress', { as: await as(email) });

// The term today falls in, in Argentina, with the same rule as subject reviews (January to July is period 1)
function termToday(): { year: number; period: number } {
  const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit' })
    .format(new Date()).split('-').map(Number);
  return { year: y!, period: m! <= 7 ? 1 : 2 };
}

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

  test('putStoresStampsTheCurrentTermAndReturnsTheFullList', async () => {
    const r = await put([{ subjectId: '93.58', status: 'PASSED' }, { subjectId: '93.26', status: 'IN_PROGRESS' }]);
    expect(r.status).toBe(200);
    const { year, period } = termToday();
    expect(r.json.items.map((i: Record<string, unknown>) => ({ ...i, updatedAt: typeof i.updatedAt }))).toEqual([
      { subjectId: '93.26', subjectName: 'Análisis Matemático I', credits: 6, status: 'IN_PROGRESS', year, period, updatedAt: 'string' },
      { subjectId: '93.58', subjectName: 'Álgebra', credits: 9, status: 'PASSED', year, period, updatedAt: 'string' },
    ]);
    expect(Object.keys(r.json.items[0])).toEqual(['subjectId', 'subjectName', 'credits', 'status', 'year', 'period', 'updatedAt']);
    expect((await get()).json).toEqual(r.json);
  });

  test('putChangesAStatusAndRestampsTheTerm', async () => {
    await put([{ subjectId: '93.26', status: 'IN_PROGRESS' }]);
    const userId = await userIdByEmail(api.db, ME);
    await api.db`UPDATE public.subject_progress SET year = 2020, period = 1 WHERE user_id = ${userId}`;
    const r = await put([{ subjectId: '93.26', status: 'FINAL_PENDING' }]);
    const { year, period } = termToday();
    expect(r.json.items).toMatchObject([{ subjectId: '93.26', status: 'FINAL_PENDING', year, period }]);
  });

  test('nullStatusDeletesTheRow', async () => {
    await put([{ subjectId: '93.26', status: 'PASSED' }, { subjectId: '93.58', status: 'PASSED' }]);
    const r = await put([{ subjectId: '93.26', status: null }]);
    expect(r.json.items.map((i: { subjectId: string }) => i.subjectId)).toEqual(['93.58']);
    // Deleting a subject that has no row is not an error
    expect((await put([{ subjectId: '93.26', status: null }])).status).toBe(200);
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
