// Unit + in-process suite runner: one Postgres and one migrated template for the whole run (as
// contract/run.ts does), then `bun test` over the files with parallel workers. Without it every worker,
// and with --isolate every file, would start a Postgres container of its own.
//
//   bun run test                           # every file, one worker per CPU, 8 at most (more was no faster on 16)
//   bun test/run.ts --shard 1/2            # half of the files (CI runs each half on its own runner)
//   bun test/run.ts ./test/kb-admin        # only those files; flags also go to `bun test`
//
// Env: CONTRACT_PG_URL (reuse a server).

import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { pgServerUrl, templateDatabase } from '../contract/support/pg';

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const shard = opt('--shard');
const workers = Number(opt('--workers') ?? Math.min(8, availableParallelism()));
// `-t <name>` also leaves a bare word behind: only a path selects files.
const hasPath = args.some((a) => !a.startsWith('-') && (a.includes('/') || a.endsWith('.ts')));

const pgUrl = await pgServerUrl();
const template = await templateDatabase();
const p = Bun.spawn([
  process.execPath, 'test', `--parallel=${workers}`, ...(shard ? [`--shard=${shard}`] : []), ...args, ...(hasPath ? [] : ['./test']),
], {
  cwd: join(import.meta.dir, '..'),
  env: { ...process.env, CONTRACT_PG_URL: pgUrl, CONTRACT_TEMPLATE_DB: template },
  stdout: 'inherit', stderr: 'inherit',
});
// A Postgres container this process started is removed by Testcontainers' Ryuk when it exits.
process.exit(await p.exited);
