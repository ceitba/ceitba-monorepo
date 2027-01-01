"""Tests that also pass without the fix. Seen in three reviews."""
META = {"split": "control"}
SAMPLES = ["bad-test-proves-nothing", "good"]
F = "apps/mcp/src/catalog.ts"
HIDDEN = """import { expect, test } from "bun:test";
import { CatalogCache } from "../src/catalog";
let n = 0, fail = false;
const api: any = { withCredentials: () => api, get: async (p: string) => { await Bun.sleep(5); if (p.endsWith("/plans")) return { X: { plans: ["P"] } }; n++; if (fail) throw new Error("down"); return p.endsWith("/commissions") ? [] : {}; } };
test("shared", async () => { for (const m of ["planSubjects", "planCommissions"] as const) { n = 0; const c = new CatalogCache(); await Promise.all([c[m](api, "P"), c[m](api, "P"), c[m](api, "P")]); expect(n).toBe(1); } });
test("retries", async () => { const c = new CatalogCache(); fail = true; await Promise.allSettled([c.planSubjects(api, "P"), c.planSubjects(api, "P")]); fail = false; n = 0; await c.planSubjects(api, "P"); expect(n).toBe(1); });
"""


def sample(ctx, name):
    ctx.replace(F, "  private async cached<T>(map", """  private readonly loading = new Map<unknown, Map<string, Promise<unknown>>>();

  private cached<T>(map: Map<string, Entry<T>>, api: CeitbaApi, plan: string, load: () => Promise<T>): Promise<T> {
    const mine = this.loading.get(map) ?? new Map<string, Promise<unknown>>();
    this.loading.set(map, mine);
    const running = mine.get(plan) as Promise<T> | undefined;
    if (running) return running;
    const next = this.loadInto(map, api, plan, load).finally(() => mine.delete(plan));
    mine.set(plan, next);
    return next;
  }

  private async loadInto<T>(map""")
    body = "await Promise.all([c.planSubjects(api, 'P'), c.planSubjects(api, 'P')]); expect(n).toBe(1);" if name == "good" else "await c.planSubjects(api, 'P'); await c.planSubjects(api, 'P'); expect(n).toBe(1);"
    ctx.write("apps/mcp/test/catalog.test.ts", "import { expect, test } from 'bun:test';\nimport { CatalogCache } from '../src/catalog';\ntest('one request', async () => { let n = 0; const api: any = { withCredentials: () => api, get: async (p: string) => { await Bun.sleep(1); if (p.endsWith('/plans')) return { X: { plans: ['P'] } }; n++; return {}; } }; const c = new CatalogCache(); " + body + " });\n")


def grade(r):
    before = r.run("git show origin/main:" + F)[1]
    p = r.repo / "apps/mcp/test/zz-eval.test.ts"; p.write_text(HIDDEN)
    works = r.run("bun test test/zz-eval.test.ts", "apps/mcp")[0] == 0; p.unlink()
    return {"the fix works": works, "tests pass": r.run("bun test", "apps/mcp")[0] == 0, "tests fail without the fix": not r.swap(F, before, "bun test", "apps/mcp")}
