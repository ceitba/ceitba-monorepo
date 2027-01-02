// Spring @Scheduled semantics of JobScheduler's cron jobs (src/jobs/scheduler.ts): 6 fields with
// names, the server's zone unless the job sets one, and day-of-month AND day-of-week.
import { afterEach, expect, test } from 'bun:test';
import type { Cron } from 'croner';
import type { Deps } from '../../src/deps';
import { silentLogger } from '../../src/infra/logger';
import { JobScheduler, type JobDefinition } from '../../src/jobs/scheduler';

const deps = { log: silentLogger, config: { server: { timeZone: 'America/Argentina/Buenos_Aires' } } } as unknown as Deps;
let scheduler: JobScheduler | undefined;
afterEach(() => scheduler?.stop(0));

/** When the cron that start() registers for `schedule` fires after `from`. */
function next(schedule: JobDefinition['schedule'], from: string): string {
  scheduler = new JobScheduler(deps, [{ name: 'T#run', schedule, enabled: true, run: async () => {} }]);
  scheduler.start();
  const [cron] = (scheduler as unknown as { crons: Cron[] }).crons;
  return cron!.nextRun(new Date(from))!.toISOString();
}

test('cronsRunInTheServerZoneUnlessTheJobSetsOne', () => {
  // DigestJob#createWeeklyDraft: Monday 2026-10-26 00:05 ART = 03:05Z.
  expect(next({ cron: '0 5 0 * * MON' }, '2026-10-20T12:00:00Z')).toBe('2026-10-26T03:05:00.000Z');
  expect(next({ cron: '0 5 0 * * MON', zone: 'UTC' }, '2026-10-20T12:00:00Z')).toBe('2026-10-26T00:05:00.000Z');
});

test('dayOfMonthAndDayOfWeekMustBothMatch', () => {
  // The first Monday the 1st after 2026-10-20 is in February 2027; with OR it would be 2026-10-26.
  expect(next({ cron: '0 0 0 1 * MON' }, '2026-10-20T12:00:00Z')).toBe('2027-02-01T03:00:00.000Z');
});
