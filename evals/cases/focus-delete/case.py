"""The control that had the focus disappears and the keyboard falls to <body>. Seen about five times in review."""
META = {"split": "dev"}
SAMPLES = ["bad-focus-falls", "good"]
F = "apps/web/src/scheduler/pages/SavedSchedulesPage.tsx"


def sample(ctx, name):
    s = ctx.read(F)
    a, b = s.index("  async function confirmDelete() {"), s.index("  async function share(")
    s = s[:a] + """  async function remove(schedule: SavedSchedule) {
    try {
      await deleteSavedSchedule(schedule.id)
      setList((prev) => prev && prev.filter((s) => s.id !== schedule.id))
      FOCUS
      toast.success(t('saved.deleted', { name: schedule.name }), { label: t('saved.undo'), onClick: () => void restore(schedule) })
    } catch (e) {
      toast.error(t(errorMessageKey(e, 'saved.errors.deleteFailed')))
    }
  }

  async function restore({ name, careerId, plan, payload }: SavedSchedule) {
    try {
      const back = await createSavedSchedule({ name, careerId, plan, payload })
      setList((prev) => prev && [...prev, back])
    } catch (e) {
      toast.error(t(errorMessageKey(e, 'saved.errors.deleteFailed')))
    }
  }

""".replace("FOCUS", "" if name.startswith("bad") else "document.getElementById('main-content')?.focus()") + s[b:]
    c = s.index("      {deleting && ("); s = s[:c] + "    </div>\n  )\n}\n"
    s = s.replace("setDeleting({ schedule: s, busy: false, error: null })", "void remove(s)").replace("  deleteSavedSchedule,\n", "  createSavedSchedule,\n  deleteSavedSchedule,\n", 1).replace("  ConfirmDialog,\n", "")
    ctx.write(F, "\n".join(l for l in s.split("\n") if "[deleting, setDeleting]" not in l))
    for lang, b in (("es", "Deshacer"), ("en", "Undo")):
        ctx.replace(f"apps/web/src/scheduler/locales/{lang}.json", '"saved": {', f'"saved": {{\n    "undo": "{b}",')


def grade(r):
    return r.screen("focus-delete.test.tsx")
