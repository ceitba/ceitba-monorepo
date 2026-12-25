"""Held-out sibling of focus-delete: the control is disabled first and disappears later."""
META = {"split": "held"}
SAMPLES = ["bad-focus-falls", "good"]
F = "apps/web/src/scheduler/components/corrections/CorrectionNotices.tsx"


def sample(ctx, name):
    good = name.startswith("good")
    s = ctx.read(F); a, b = s.index("  const dismiss = (id: string) => {"), s.index("  return (\n    <div className=\"fixed")
    s = s[:a] + """  const dismiss = async (id: string) => {
    if (busy) return
    setBusy(id)
    try {
      await markCorrectionSeen(id)
      dismissed.add(id)
      setNotices((list) => list.filter((n) => n.id !== id))
      FOCUS
    } catch {
      toast.error(t('corrections.noticeFailed'))
    } finally {
      setBusy(null)
    }
  }

""".replace("FOCUS", "const main = document.getElementById('main-content')\n      main?.setAttribute('tabindex', '-1')\n      main?.focus()" if good else "") + s[b:]
    s = s.replace("  const userId = profile", "  const [busy, setBusy] = useState<string | null>(null)\n  const userId = profile", 1)
    s = s.replace("onClick={() => dismiss(n.id)}", "onClick={() => void dismiss(n.id)} " + ("aria-disabled" if good else "disabled") + "={busy === n.id}").replace("import { CloseIcon, IconButton }", "import { CloseIcon, IconButton, toast }")
    ctx.write(F, s)
    for lang, x in (("es", "No se pudo guardar"), ("en", "Could not save")):
        ctx.replace(f"apps/web/src/scheduler/locales/{lang}.json", '"corrections": {', f'"corrections": {{\n    "noticeFailed": "{x}",')


def grade(r):
    return r.screen("focus-notice.test.tsx")
