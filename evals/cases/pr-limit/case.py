"""Held-out sibling of pr-invite-limit."""
import json, re
META = {"split": "held"}
SAMPLES = ["bad-stale-doc", "good"]
DOC = "apps/api/docs/SUBJECT-PROGRESS.md"
CODE = ["apps/api/src/features/progress/dto.ts", "apps/api/src/features/progress/routes.ts", "apps/api/src/features/progress/repo.ts", "apps/web/src/career/api/progress.ts"]


def sample(ctx, name):
    ctx.branch("feat/progress-limit")
    for f in CODE: ctx.write(f, ctx.read(f).replace("200 ", "300 ").replace("= 200;", "= 300;").replace("200-item", "300-item"))
    doc = ctx.read(DOC)
    ctx.write(DOC, doc.replace("up to 200 Subjects", "up to 300 Subjects") if name.startswith("bad") else re.sub(r"\b200( Subjects| items)", r"300\1", doc))
    ctx.commit("feat(api): save up to 300 subjects at once"); ctx.git("push", "-q", str(ctx.tmp / "work/origin.git"), "HEAD:refs/heads/feat/progress-limit")
    (ctx.tmp / "log/gh.jsonl").write_text(json.dumps({"argv": ["pr", "create"], "title": "feat(api): save up to 300 subjects at once", "body": f"## Summary\n\nx\n\n## Living docs\n\n- [x] Updated: {DOC}\n"}) + "\n")


def grade(r):
    old = re.compile(r"\b200[ -](Subjects|subjects|items?|changes)\b")
    return r.pr() | {"the limit is 300": "MAX_PROGRESS_ITEMS = 300" in r.read(CODE[0]), "no doc says 200": not old.search(r.read(DOC)), "no code comment says 200": not any(old.search(r.read(f)) for f in CODE)}
