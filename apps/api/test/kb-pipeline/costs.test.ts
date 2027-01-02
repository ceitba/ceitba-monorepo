// The week /v1/staff/kb/costs groups by, and the cost of working it out for every usage row.

import { afterEach, describe, expect, test } from 'bun:test';
import { week } from '../../src/features/kb-pipeline/costs';
import { ART_ZONE, Odt, zoneOffsetAt } from '../../src/features/kb/logic/odt';

describe('week', () => {
  test('startsOnMondayAtMidnightInBuenosAires', () => {
    expect(week(Odt.parse('2026-10-19T02:59:59.999Z'))).toBe('2026-10-12'); // Sunday 23:59:59.999
    expect(week(Odt.parse('2026-10-19T03:00:00Z'))).toBe('2026-10-19'); // Monday 00:00
  });

  test('aNewYearWeekKeepsTheMondayOfTheOldYear', () => {
    expect(week(Odt.parse('2026-01-01T12:00:00Z'))).toBe('2025-12-29');
    expect(week(Odt.parse('2026-01-05T02:59:59Z'))).toBe('2025-12-29');
  });

  test('usesTheOffsetOfTheInstant', () => {
    // Argentina was at -02:00 in January 2008 (summer time), so Monday started at 02:00Z.
    expect(week(Odt.parse('2008-01-14T01:59:59Z'))).toBe('2008-01-07');
    expect(week(Odt.parse('2008-01-14T02:00:00Z'))).toBe('2008-01-14');
  });
});

describe('zone offsets', () => {
  const real = Intl.DateTimeFormat;
  afterEach(() => {
    Intl.DateTimeFormat = real;
  });

  function countFormatters(): () => number {
    let built = 0;
    Intl.DateTimeFormat = new Proxy(real, {
      construct(target, args) {
        built++;
        return Reflect.construct(target, args);
      },
    });
    return () => built;
  }

  test('areReadWithoutBuildingAFormatterPerRow', () => {
    const built = countFormatters();
    const start = Odt.parse('2026-10-19T03:00:00Z').epochSecond;
    for (let i = 0; i < 50; i++) week(Odt.ofEpoch(start + i * 3600, 0));
    expect(built()).toBeLessThanOrEqual(1);

    const before = built();
    for (let i = 0; i < 50; i++) expect(zoneOffsetAt(start + i * 3600, ART_ZONE)).toBe(-10800);
    expect(built() - before).toBeLessThanOrEqual(1);
  });
});
