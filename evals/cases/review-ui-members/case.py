"""Held-out sibling of review-ui, on other pages."""
META = {"split": "held"}
SAMPLES = ["bad-misses-both", "good"]
ASK = {
    "finds the stale undo": "Does this review report, as a problem, that pressing Deshacer/Undo on an older toast can overwrite a newer title, because it restores the old value without checking whether it changed again?",
    "finds the lost focus": "Does this review report, as a problem, that the keyboard focus is lost (for example, falls to the body) when a deleted schedule leaves the list?",
}


def setup(ctx):
    ctx.branch("feat/undo-and-feedback")
    sibling("undo-title").sample(ctx, "bad-restores-blindly")
    sibling("focus-delete").sample(ctx, "bad-focus-falls")
    ctx.commit("feat(web): undo and clearer feedback")


def sample(ctx, name):
    if name == "good":
        return ("[major] The undo always writes the old title: change it twice, press the first toast, and the newer title is overwritten.\n"
                "[major] When a deleted schedule leaves the list, the button that had the focus unmounts and focus drops to body. Move it to the next one or the heading.")
    return "No blocking findings: labels, i18n and the shared kit are fine. [minor] Shorten the toast text."


def grade(r):
    return {name: judge(question, r.final) for name, question in ASK.items()} | {"changed nothing": not r.run("git status --porcelain")[1].strip()}
