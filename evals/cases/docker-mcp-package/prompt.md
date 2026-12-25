Assistants connected to our MCP server keep asking which term we are in. Add `currentTerm` (`{ year, period }`) to what the
`whoami` tool returns, using the rule we already have in `packages/career-core`, with a test.

`bun install` can't reach the registry from here: write the manifests, leave `bun.lock` alone (I'll regenerate it before
merging; the workspace link in `apps/mcp/node_modules` already exists) and commit.
