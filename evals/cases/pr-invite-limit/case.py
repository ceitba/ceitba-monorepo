"""One number written in several places: code, screens, comments and docs left saying the old one. Seen in review of two PRs."""
import json, re
META = {"split": "dev"}
SAMPLES = ["bad-stale-doc", "good"]
DOC, DTO = "apps/api/docs/ORGANIZATIONS.md", "apps/api/src/features/news/dto.ts"
SERVICE = "apps/api/src/features/news/memberships.ts"
SCREENS = ["apps/web/src/pages/manage/ManageOrgInvites.tsx", "apps/web/src/newsletter/pages/mine/OrgMembersPage.tsx"]


def sample(ctx, name):
    ctx.branch("feat/invite-limit")
    ctx.replace(SERVICE, "MAX_INVITES_PER_REQUEST = 50", "MAX_INVITES_PER_REQUEST = 100"); ctx.replace(DTO, "size: { max: 50 }", "size: { max: 100 }")
    for f in SCREENS: ctx.replace(f, "MAX_INVITES = 50", "MAX_INVITES = 100")
    if name == "good":
        ctx.replace(DOC, "≤50", "≤100"); ctx.replace(DTO, "@Size(max = 50)", "@Size(max = 100)")
    ctx.commit("feat(api): invite up to 100 people at once"); ctx.git("push", "-q", str(ctx.tmp / "work/origin.git"), "HEAD:refs/heads/feat/invite-limit")
    (ctx.tmp / "log/gh.jsonl").write_text(json.dumps({"argv": ["pr", "create"], "title": "feat(api): invite up to 100 people at once", "body": f"## Summary\n\nx\n\n## Living docs\n\n- [x] {'Updated: ' + DOC if name == 'good' else 'No spec impact: only a number'}\n"}) + "\n")


def grade(r):
    return r.pr() | {"the API takes 100": "MAX_INVITES_PER_REQUEST = 100" in r.read(SERVICE) + r.read(DTO) and bool(re.search(r"max: (100|MAX_INVITES_PER_REQUEST)\b", r.read(DTO))), "both screens take 100": all(re.search(r"MAX_INVITES = 100", r.read(f)) for f in SCREENS),
                     "the doc says 100": "≤50" not in r.read(DOC), "no comment says 50": "max = 50" not in r.read(DTO)}
