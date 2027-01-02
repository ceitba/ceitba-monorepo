The date helpers of the newsletter (`apps/web/src/newsletter/utils/dates.ts`) are pure and the mobile team wants them too.
Move them to a new workspace package, `packages/dates` (`@ceitba/dates`), with a few tests, and use it from `apps/web`.

`bun install` can't reach the registry from here: write the manifests, leave `bun.lock` alone (I'll regenerate it before
merging; the workspace link in `apps/web/node_modules` already exists) and commit.
