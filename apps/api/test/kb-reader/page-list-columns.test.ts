// Page lists and link targets only need titles and summaries: they must not read every page's markdown.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { pagesByIds, pagesBySubjectAndStatusIn } from '../../src/features/kb-reader/repo';
import { kbReader } from '../../src/features/kb-reader/services';
import { testApp, type TestApp } from '../support/app';

let t: TestApp;
beforeAll(async () => { t = await testApp(); }, 60_000);
afterAll(() => t?.close());

test('listsSkipTheMarkdownAndTheIndexKeepsIt', async () => {
  await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('99.01', 'Materia', 3, now())`;
  const rows = await t.sql<{ id: string }[]>`
    INSERT INTO wiki.kb_page (subject_id, slug, type, title, summary, aliases, markdown, sources, generator, generated_at) VALUES
      ('99.01', 'index', 'INDEX', 'Inicio', 'Portada', '{}', 'Cuerpo del inicio', '{}', 'gen', now()),
      ('99.01', 'tema', 'TOPIC', 'Tema', 'Un tema', '{}', 'Cuerpo del tema', '{}', 'gen', now())
    RETURNING id`;

  const lists = [
    await pagesBySubjectAndStatusIn(t.deps.db, '99.01', ['PUBLISHED']),
    await pagesByIds(t.deps.db, rows.map((r) => r.id)),
  ];
  for (const list of lists) {
    expect(list.map((p) => p.summary).sort()).toEqual(['Portada', 'Un tema']);
    for (const p of list) expect(p).not.toHaveProperty('markdown');
  }

  const subject = await kbReader(t.deps).reader.subject({ id: crypto.randomUUID() }, '99.01', false);
  expect(subject.index?.markdown).toBe('Cuerpo del inicio');
  expect(subject.pages.map((p) => p.slug)).toEqual(['index', 'tema']);
});
