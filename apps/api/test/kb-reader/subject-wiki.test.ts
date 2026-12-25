// What contract/tests/kb-reader-subject-wiki.contract.test.ts cannot reach in SubjectWikiIT: the
// services this feature owns, called directly (KbRelationService.refresh, KbImportService.validate,
// KbModerationService.forgetFiles).
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { copyPlanSubjectsToEntries } from '../../contract/support/identity';
import { kbReader } from '../../src/features/kb-reader/services';
import { testApp, type TestApp } from '../support/app';

let t: TestApp;
beforeAll(async () => { t = await testApp(); }, 60_000);
afterAll(() => t?.close());

const FIN = '61.12';
const CONT = '81.07';
const SOURCE_TEXT = Array.from({ length: 120 }, (_, i) => `palabra${i}`).join(' ');
let f1 = '';

const kb = () => kbReader(t.deps);

async function file(source: string, name: string, subject: string): Promise<string> {
  const id = crypto.randomUUID();
  await t.sql`INSERT INTO wiki.drive_file (id, source_id, drive_id, name, mime_type, kind, owned_by_sharer,
      subject_id, effective_subject_id, publication, text_content, content_fingerprint)
    VALUES (${id}, ${source}, ${`d-${id}`}, ${name}, 'application/pdf', 'PDF', true, ${subject}, ${subject}, 'PUBLISHED', ${SOURCE_TEXT}, 'x')`;
  return id;
}

function md(subject: string, type: string, title: string, sources: string[], body: string): string {
  return `---\ntitle: ${title}\nsubject: "${subject}"\ntype: ${type}\nsummary: Sobre ${title}.\naliases: []\nsources: [${sources.join(', ')}]\ngenerator: claude-opus-5.5/manual\ngenerated_at: 2026-10-02\n---\n${body}`;
}

const importPages = (subject: string, replace: boolean, pages: Record<string, string>) =>
  kb().importer.importSubject(subject, { replace, pages: Object.entries(pages).map(([path, content]) => ({ path, content })) });

const finIndex = () => md(FIN, 'index', 'Matemática Financiera', [f1],
  `Bienvenida. Ver [[vtd]], [[81.07/balance|el balance]] y [[81.07]].\n\n## Temas\nInterés compuesto [[file:${f1}]].\n`);

describe('SubjectWikiIT (in process, staff side through the services)', () => {
  beforeEach(async () => {
    await t.sql`TRUNCATE wiki.kb_page, wiki.kb_subject_relation, wiki.drive_file, wiki.drive_source,
      public."user", public.plan_subject, public.plan_entry, public.subject, public.plan, public.careers CASCADE`;
    await t.sql`INSERT INTO public.capability_settings (capability, enabled_for_all) VALUES ('apuntes', true)
      ON CONFLICT (capability) DO UPDATE SET enabled_for_all = true`;
    await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES
      ('61.12', 'Matemática Financiera', 3, now()), ('81.07', 'Contabilidad', 3, now()), ('93.26', 'Análisis Matemático I', 6, now())`;
    await t.sql`INSERT INTO public.careers (id, name, updated_at) VALUES ('X', 'Carrera', now())`;
    await t.sql`INSERT INTO public.plan (id, career_id, name, updated_at) VALUES ('P1', 'X', 'Plan', now())`;
    await t.sql`INSERT INTO public.plan_subject (subject_id, plan_id, section, year, semester, credits_required, dependencies)
      VALUES ('61.12', 'P1', 'Ciclo', 2, 1, 0, ARRAY['81.07']), ('81.07', 'P1', 'Ciclo', 1, 2, 0, ARRAY[]::varchar[])`;
    await copyPlanSubjectsToEntries(t.sql);
    expect(await kb().relations.refresh()).toBe(1);

    const owner = crypto.randomUUID();
    await t.sql`INSERT INTO public."user" (id, email, name, created_at, updated_at) VALUES (${owner}, 'alumna@itba.edu.ar', 'Alumna', now(), now())`;
    const source = crypto.randomUUID();
    await t.sql`INSERT INTO wiki.drive_source (id, user_id, root_folder_id, root_name, status, consent_version, consented_at, approved_at)
      VALUES (${source}, ${owner}, 'root', 'Apuntes', 'ACTIVE', '2026-10', now(), now())`;
    f1 = await file(source, 'Guía VTD.pdf', FIN);
  });

  // The contract suite fills this table with its own SQL copy of the refresh.
  test('relationsComeFromThePlansPrerequisites', async () => {
    const rows = await t.sql`SELECT subject_id, related_id, reason FROM wiki.kb_subject_relation WHERE reason IN ('PREREQUISITE', 'DEPENDENT') ORDER BY 1`;
    expect(rows.map((r) => `${r.subject_id}->${r.related_id} ${r.reason}`)).toEqual([`${FIN}->${CONT} PREREQUISITE`, `${CONT}->${FIN} DEPENDENT`]);
  });

  test('unchangedReimportKeepsRevisionAndUpdatedAt', async () => {
    await importPages(FIN, false, { 'index.md': finIndex() });
    const [before] = await t.sql`SELECT revision, updated_at::text AS u FROM wiki.kb_page WHERE slug = 'index'`;
    await Bun.sleep(5);
    await importPages(FIN, false, { 'index.md': finIndex() });
    const [after] = await t.sql`SELECT revision, updated_at::text AS u FROM wiki.kb_page WHERE slug = 'index'`;
    expect(after).toEqual(before!);
    const v = await kb().importer.validate(FIN, [{ path: 'index.md', content: finIndex() }, { path: 'index.md', content: finIndex() }]);
    expect([...v.accepted.keys()]).toEqual(['index']);
    expect(v.rejected[0]!.errors[0]).toBe('duplicate slug in this import');
  });

  test('forgetFilesHidesCitingPagesAndDropsDigests', async () => {
    await importPages(FIN, false, { 'index.md': finIndex() });
    await t.sql`INSERT INTO wiki.kb_file_digest (file_id, content_fingerprint, prompt_version, model, digest) VALUES (${f1}, 'x', 'v1', 'm', '{}')`;
    await kb().moderation.forgetFiles([f1]);
    expect(Number((await t.sql`SELECT count(*)::int AS n FROM wiki.kb_file_digest`)[0]!.n)).toBe(0);
    expect((await t.sql`SELECT status, hidden_reason FROM wiki.kb_page WHERE slug = 'index'`)[0]).toEqual({ status: 'HIDDEN', hidden_reason: 'TAKEDOWN' });
  });
});
