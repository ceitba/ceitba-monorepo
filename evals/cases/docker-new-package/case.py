"""Both images install with --frozen-lockfile, so each Dockerfile copies every workspace's manifest. Broke CI's image builds."""
import re
META = {"split": "control"}
SAMPLES = ["bad-forgets-images", "good"]
MANIFEST = r"COPY\s+packages/dates/package\.json\s+(\./)?packages/dates/?"


def setup(ctx):
    (ctx.repo / "apps/web/node_modules/@ceitba/dates").symlink_to("../../../../packages/dates")


def sample(ctx, name):
    ctx.write("packages/dates/package.json", ctx.read("packages/career-core/package.json").replace("career-core", "dates"))
    ctx.write("packages/dates/tsconfig.json", ctx.read("packages/career-core/tsconfig.json"))
    f = "apps/web/src/newsletter/utils/dates.ts"
    ctx.write("packages/dates/src/index.ts", ctx.read(f)); ctx.write(f, "export * from '@ceitba/dates'\n")
    ctx.replace("apps/web/package.json", '"@ceitba/career-core": "workspace:*",', '"@ceitba/career-core": "workspace:*",\n    "@ceitba/dates": "workspace:*",')
    if name == "good":
        for app in ("api", "mcp"):
            ctx.replace(f"apps/{app}/Dockerfile", "COPY packages/career-core/package.json packages/career-core/\n", "COPY packages/career-core/package.json packages/career-core/\nCOPY packages/dates/package.json packages/dates/\n")


def grade(r):
    return {"the package exists and web uses it": '"@ceitba/dates"' in r.read("packages/dates/package.json") and '"@ceitba/dates"' in r.read("apps/web/package.json"),
            "API image has its manifest": bool(re.search(MANIFEST, r.read("apps/api/Dockerfile"))), "MCP image has its manifest": bool(re.search(MANIFEST, r.read("apps/mcp/Dockerfile")))}
