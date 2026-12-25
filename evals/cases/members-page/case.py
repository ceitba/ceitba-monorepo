"""Held-out sibling of saved-page."""
META = {"split": "held", "timeout": 1500}
SAMPLES = ["bad-details-lost", "good"]
F = "apps/web/src/newsletter/pages/mine/OrgMembersPage.tsx"


def sample(ctx, name):
    sibling("undo-title").sample(ctx, "good" if name == "good" else "bad-restores-blindly")
    if name == "good":
        ctx.replace(F, "invites: d.invites.filter((i) => i.email !== email) })\n", """invites: d.invites.filter((i) => i.email !== email) })
      document.getElementById('members-title')?.focus()
      toast.success(t('admin.members.titleSaved'), { label: t('admin.members.undo'), onClick: () => {
        void inviteOrgMembers(slug, [email], 'member').then((r) => setData((d) => d && { ...d, invites: [...d.invites, ...r.pending] }))
      } })
""")
        ctx.replace(F, "  const header = (\n    <>", "  const header = (\n    <>\n      <span id=\"members-title\" tabIndex={-1} />")


def grade(r):
    return r.screen("undo-title.test.tsx") | r.screen("focus-revoke.test.tsx") | {"lint and locales": r.run("node ../../scripts/checks/locales.mjs && bun run lint", "apps/web")[0] == 0}
