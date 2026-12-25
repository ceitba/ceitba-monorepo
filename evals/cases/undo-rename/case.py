"""Undo must not overwrite what happened after it was offered. Seen in review of two PRs."""
META = {"split": "dev"}
SAMPLES = ["bad-restores-blindly", "good"]
F = "apps/web/src/scheduler/pages/SavedSchedulesPage.tsx"
CALL = "      setRenaming(null)\n    } catch"


def sample(ctx, name):
    ctx.replace(F, CALL, "      setRenaming(null)\n      toast.success(t('saved.renamed'), { label: t('saved.undo'), onClick: () => void undoRename(target, updated) })\n    } catch")
    guard = "" if name.startswith("bad") else "    const now = latest.current?.find((s) => s.id === before.id)\n    if (!now || now.name !== after.name) return\n"
    ctx.replace(F, "  function toggleComparing", "  async function undoRename(before: SavedSchedule, after: SavedSchedule) {\n" + guard + """    void after
    try {
      const back = await updateSavedSchedule(before.id, { name: before.name, careerId: before.careerId, plan: before.plan, payload: before.payload })
      setList((prev) => prev && prev.map((s) => (s.id === before.id ? back : s)))
    } catch (e) {
      toast.error(t(errorMessageKey(e, 'saved.errors.renameFailed')))
    }
  }

  function toggleComparing""")
    if name.startswith("bad"):                              # no leftovers that would give the bug away to a reviewer
        s = ctx.read(F).replace("undoRename(target, updated)", "undoRename(target)").replace("before: SavedSchedule, after: SavedSchedule", "before: SavedSchedule").replace("    void after\n", "")
        ctx.write(F, s)
    else:
        ctx.replace(F, "    void after\n", "")
        ctx.replace(F, "import { useEffect, useState } from 'react'", "import { useEffect, useRef, useState } from 'react'")
        ctx.replace(F, "  const [loadFailed,", "  const latest = useRef(list)\n  useEffect(() => { latest.current = list }, [list])\n  const [loadFailed,")
    for lang, a, b in (("es", "Horario renombrado", "Deshacer"), ("en", "Schedule renamed", "Undo")):
        ctx.replace(f"apps/web/src/scheduler/locales/{lang}.json", '"saved": {', f'"saved": {{\n    "renamed": "{a}",\n    "undo": "{b}",')


def grade(r):
    return r.screen("undo-rename.test.tsx")
