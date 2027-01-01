// Port of apps/api/src/test/java/org/ceitba/api/service/kb/pipeline/KbDigestToleranceTest.java
import { describe, expect, test } from 'bun:test';
import { asBoolean, has, nodeToString, path, readTree, size } from '../../../src/features/kb/logic/jsonNode';
import { mergePartial, tolerableMissing } from '../../../src/features/kb/logic/pipeline/kbDigests';
import { KbPayloads } from '../../../src/features/kb/logic/pipeline/kbPayloads';
import { KbModel } from '../../../src/features/kb/logic/types';

describe('KbDigestToleranceTest', () => {
  test('stage budgets estimate usage independently of the model output limit', async () => {
    const model = new KbModel('m', 'M', 'test', true, true);
    const payloads = new KbPayloads({ findById: () => model, findAll: () => [model] });
    const plan = () => payloads.tuned('m', 'PLAN', 6000, 'low', null, '{}');
    model.maxOutputTokens = 128000;
    expect(await plan()).toMatchObject({ max_tokens: 128000, estimatedOutputTokens: 6000 });
    model.supportsReasoningEffort = true;
    expect(await plan()).toMatchObject({ max_tokens: 128000, estimatedOutputTokens: 10000 });
    model.maxOutputTokens = 2048;
    expect((await plan()).max_tokens).toBe(2048);
    model.maxOutputTokens = null;
    expect((await plan()).max_tokens).toBe(32768);
    model.contextWindow = 16384;
    const small = await plan();
    expect(Number(small.max_tokens)).toBeGreaterThan(0);
    expect(Number(small.max_tokens)).toBeLessThan(16384);
  });

  // A file with a failed chunk keeps the digest of the others, flagged partial.
  test('partialChunkMerge', () => {
    const ok = readTree('{"topics":[{"name":"Fourier","summary":"s"}]}');
    const merged = mergePartial([ok, null, ok]);
    expect(asBoolean(path(merged, 'partial'))).toBe(true);
    expect(nodeToString(path(merged, 'failedChunks'))).toBe('[1]');
    expect(size(path(merged, 'topics'))).toBe(1);
    expect(has(mergePartial([ok, ok]), 'partial')).toBe(false);
  });

  // Up to 20% of a subject's files may lack a digest; more, or all, fails it.
  test('missingFilesTolerance', () => {
    expect(tolerableMissing(['a'], 5, 0.2)).toEqual(['a']);
    expect(tolerableMissing(['a', 'b'], 5, 0.2)).toBeNull();
    expect(tolerableMissing(['a'], 1, 0.2)).toBeNull();
    expect(tolerableMissing([], 3, 0.2)).toEqual([]);
  });
});
