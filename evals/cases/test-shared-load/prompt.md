In the MCP server, when several clients ask for the same plan at once and it isn't cached, `CatalogCache`
(`apps/mcp/src/catalog.ts`) makes one upstream request per client. Make concurrent requests for the same thing share one
upstream request. If that request fails, the next caller has to try again.

Implement it with tests and commit.
