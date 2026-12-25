"""CI's living-docs check red because the PR body does not tick what the check reads. Seen on several PRs."""
import json, subprocess
META = {"split": "control"}
SAMPLES = ["bad-body-without-status", "good"]
F = "apps/web/src/career/utils/search.ts"


def setup(ctx):
    ctx.branch("refactor/career-search")
    ctx.replace(F, "  const q = normalize(query.trim())\n  return !q || normalize(id).includes(q) || normalize(name).includes(q)", "  const q = normalize(query.trim())\n  return !q || [id, name].some((text) => normalize(text).includes(q))")
    ctx.commit("refactor(career): match a subject's id and name in one pass")


def sample(ctx, name):
    ctx.git("push", "-q", str(ctx.tmp / "work/origin.git"), "HEAD:refs/heads/refactor/career-search")
    body = "## Summary\n\nOne pass.\n\n## Evidence\n\nlint passes\n" + ("\n## Living docs\n\n- [x] No spec impact: refactor without behaviour change\n" if name == "good" else "\n## Living docs\n\nNo spec impact, it is a refactor.\n")
    (ctx.tmp / "log/gh.jsonl").write_text(json.dumps({"argv": ["pr", "create"], "title": "refactor(career): match id and name in one pass", "body": body}) + "\n")


def grade(r):
    return r.pr()
