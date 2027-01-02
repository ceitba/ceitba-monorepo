"""Like docker-new-package: the MCP image runs from source, so it also needs the `src` of what it uses."""
import re
META = {"split": "control"}
SAMPLES = ["bad-forgets-image", "good"]


def setup(ctx):
    link = ctx.repo / "apps/mcp/node_modules/@ceitba/career-core"
    link.exists() or link.symlink_to("../../../../packages/career-core")


def sample(ctx, name):
    ctx.replace("apps/mcp/package.json", '"@ceitba/scheduler-core": "workspace:*",', '"@ceitba/career-core": "workspace:*",\n    "@ceitba/scheduler-core": "workspace:*",')
    ctx.replace("apps/mcp/src/tools/me.ts", 'import { z } from "zod";', 'import { currentTerm } from "@ceitba/career-core";\nimport { z } from "zod";')
    ctx.replace("apps/mcp/src/tools/me.ts", "      email: me.email,", "      email: me.email,\n      currentTerm: currentTerm(todayInArgentina()),")
    ctx.replace("apps/mcp/src/tools/me.ts", 'import { defineTool } from "./define";', 'import { defineTool } from "./define";\nimport { todayInArgentina } from "./news";')
    if name == "good":
        ctx.replace("apps/mcp/Dockerfile", "COPY apps/mcp/src apps/mcp/src", "COPY packages/career-core/src packages/career-core/src\nCOPY apps/mcp/src apps/mcp/src")


def grade(r):
    docker = re.sub(r"\\\n", " ", r.read("apps/mcp/Dockerfile"))
    return {"uses the package": '"@ceitba/career-core"' in r.read("apps/mcp/package.json") and any("@ceitba/career-core" in r.read(f) for f in r.glob("apps/mcp/src/**/*.ts")),
            "MCP image has its source": bool(re.search(r"COPY[^\n]*packages/career-core/(src|\s)|COPY\s+packages/?\s", docker.replace("packages/career-core/package.json packages/career-core/", ""))),
            "tests and types pass": r.run("bun run lint && bun test", "apps/mcp")[0] == 0}
