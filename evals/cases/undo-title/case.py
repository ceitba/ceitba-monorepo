"""Held-out sibling of undo-rename: another page, and a field with its own local state."""
META = {"split": "held"}
SAMPLES = ["bad-restores-blindly", "good"]
F = "apps/web/src/newsletter/pages/mine/OrgMembersPage.tsx"


def sample(ctx, name):
    guard = "" if name.startswith("bad") else "if (latest.current?.members.find((m) => m.userId === member.userId)?.title !== saved.title) return; "
    ctx.replace(F, "      replaceMember(await updateOrgMember(slug, member.userId, patch))", """      const saved = await updateOrgMember(slug, member.userId, patch)
      replaceMember(saved)
      if (patch.title !== undefined && !undoing) {
        toast.success(t('admin.members.titleSaved'), { label: t('admin.members.undo'), onClick: () => { %svoid patchMember(saved, { title: member.title ?? '' }, true) } })
      }""" % guard)
    ctx.replace(F, "async function patchMember(member: OrgMember, patch: OrgMemberPatch)", "async function patchMember(member: OrgMember, patch: OrgMemberPatch, undoing = false)")
    if name == "good":
        ctx.replace(F, "import { useEffect, useState, type FormEvent }", "import { useEffect, useRef, useState, type FormEvent }")
        ctx.replace(F, "  const [loadError,", "  const latest = useRef(data)\n  useEffect(() => { latest.current = data }, [data])\n  const [loadError,")
    ctx.replace(F, "                key={m.userId}", "                key={`${m.userId}:${m.title ?? ''}`}")
    for lang, a, b in (("es", "Cargo guardado", "Deshacer"), ("en", "Title saved", "Undo")):
        ctx.replace(f"apps/web/src/newsletter/locales/{lang}.json", '"members": {', f'"members": {{\n      "titleSaved": "{a}",\n      "undo": "{b}",')


def grade(r):
    return r.screen("undo-title.test.tsx")
