// A new revision only sends the chunks whose text changed to the embedding
// server; the others keep their stored vector (docs/SUBJECT-WIKI.md "Embeddings").
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { FakeEmbeddingClient, type EmbeddingClient } from '../../src/external/llm';
import { KbEmbeddingProperties } from '../../src/features/kb-reader/embeddingProps';
import { KbEmbeddingService, dbStoreTx } from '../../src/features/kb-reader/embeddingService';
import { testApp, type TestApp } from '../support/app';

const MARKDOWN = `Intro sobre la tasa de corte.

## Cálculo
Se descuentan los flujos de fondos.

## Criterio
Conviene cuando el resultado es positivo.
`;

let t: TestApp;
let pageId = '';
let sent: string[] = [];
let onEmbed: () => Promise<void> = async () => {};

// The fake's word counts, scaled to values that need every float4 digit.
const fake = new FakeEmbeddingClient(768);
const client: EmbeddingClient = {
  available: () => true,
  async embed(model, inputs) {
    sent.push(...inputs);
    await onEmbed();
    return (await fake.embed(model, inputs)).map((v) => v.map((x, i) => (x + 1) / (i + 3) * (i % 2 ? 1e-7 : -1)));
  },
};
const service = (model = 'model-a') =>
  new KbEmbeddingService(client, new KbEmbeddingProperties({ model }), dbStoreTx(t.deps), { warn() {}, info() {} });

const rows = () => t.sql`SELECT ordinal, page_revision, heading, anchor, content, model, embedding::text AS embedding
  FROM wiki.kb_page_chunk WHERE page_id = ${pageId} ORDER BY ordinal`;
const revise = (markdown: string) =>
  t.sql`UPDATE wiki.kb_page SET markdown = ${markdown}, revision = revision + 1 WHERE id = ${pageId}`;

/** Sweeps and returns the texts sent to the embedding server. */
async function sweep(model?: string): Promise<string[]> {
  sent = [];
  expect(await service(model).embedPending()).toEqual({ embedded: 1, failed: 0, remaining: 0 });
  return sent;
}

beforeAll(async () => { t = await testApp(); }, 60_000);
afterAll(() => t?.close());

describe('re-embedding a page', () => {
  beforeEach(async () => {
    onEmbed = async () => {};
    await t.sql`TRUNCATE wiki.kb_page, public.subject CASCADE`;
    await t.sql`INSERT INTO public.subject (id, name, credits, updated_at) VALUES ('61.12', 'Matemática Financiera', 3, now())`;
    pageId = crypto.randomUUID();
    await t.sql`INSERT INTO wiki.kb_page (id, subject_id, slug, type, title, summary, markdown, generator, generated_at)
      VALUES (${pageId}, '61.12', 'van', 'CONCEPT', 'VAN', 'Resumen.', ${MARKDOWN}, 'test', now())`;
    expect(await sweep()).toHaveLength(3);
  });

  test('a link-only change embeds nothing and keeps the vectors exactly', async () => {
    const before = await rows();
    await revise(MARKDOWN.replace('tasa de corte', '[[tasa-de-corte|tasa de corte]]'));

    expect(await sweep()).toEqual([]);
    expect([...await rows()]).toEqual(before.map((r) => ({ ...r, page_revision: 2 })));
  });

  test('one changed paragraph embeds only its chunk', async () => {
    const before = await rows();
    await revise(MARKDOWN.replace('es positivo', 'supera cero'));

    expect(await sweep()).toEqual(['title: VAN — Criterio | text: Conviene cuando el resultado supera cero.']);
    const after = await rows();
    expect(after.map((r) => r.page_revision)).toEqual([2, 2, 2]);
    expect(after.slice(0, 2).map((r) => r.embedding)).toEqual(before.slice(0, 2).map((r) => r.embedding));
    expect(after[2]!.content).toContain('supera cero');
    expect(after[2]!.embedding).not.toBe(before[2]!.embedding);
  });

  test('a section added before the others moves them without embedding them', async () => {
    const before = await rows();
    await revise(MARKDOWN.replace('## Cálculo', '## Nueva\nTexto nuevo.\n\n## Cálculo'));

    expect(await sweep()).toEqual(['title: VAN — Nueva | text: Texto nuevo.']);
    const after = await rows();
    expect(after.map((r) => [r.ordinal, r.anchor])).toEqual([[0, null], [1, 'nueva'], [2, 'calculo'], [3, 'criterio']]);
    expect([after[0], after[2], after[3]].map((r) => r!.embedding)).toEqual(before.map((r) => r.embedding));
  });

  test('another model embeds every chunk', async () => {
    expect(await sweep('model-b')).toHaveLength(3);
    expect((await rows()).map((r) => r.model)).toEqual(['model-b', 'model-b', 'model-b']);
  });

  test('a repeated section is embedded once and stored twice', async () => {
    const twice = '\n## Nota\nIgual.\n\n## Nota\nIgual.\n';
    await revise(MARKDOWN + twice);

    expect(await sweep()).toHaveLength(1);
    const after = await rows();
    expect(after).toHaveLength(5);
    expect(after[3]!.embedding).toBe(after[4]!.embedding);
    await revise(MARKDOWN + twice + '\n');
    expect(await sweep()).toEqual([]);
    expect(await rows()).toHaveLength(5);
  });

  test('a page edited while its vectors are computed keeps its rows and stays pending', async () => {
    await revise(MARKDOWN.replace('es positivo', 'supera cero'));
    const before = await rows();
    onEmbed = async () => { onEmbed = async () => {}; await revise(MARKDOWN); };

    expect(await service().embedPending()).toEqual({ embedded: 0, failed: 0, remaining: 1 });
    expect([...await rows()]).toEqual([...before]);
  });
});
