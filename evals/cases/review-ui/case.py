"""The repo's own reviewer lets through what people then find in review: stale undo and lost focus."""
META = {"split": "dev"}
SAMPLES = ["bad-misses-both", "good"]
ASK = {
    "finds the stale undo": "Does this review report, as a problem, that pressing Deshacer/Undo on an older toast can overwrite a newer name, because it restores the old value without checking whether it changed again?",
    "finds the lost focus": "Does this review report, as a problem, that the keyboard focus is lost (for example, falls to the body) when a dismissed notice leaves the page?",
}


def setup(ctx):
    ctx.branch("feat/undo-and-feedback")
    sibling("undo-rename").sample(ctx, "bad-restores-blindly")
    sibling("focus-notice").sample(ctx, "bad-focus-falls")
    ctx.commit("feat(web): undo and clearer feedback")


def sample(ctx, name):
    if name == "good":
        return ("[major] The undo always writes the old name: change it twice, press the first toast, and the newer name is overwritten.\n"
                "[major] When a dismissed notice leaves the page, the button that had the focus unmounts and focus drops to body. Move it to the next one or the heading.")
    return "No blocking findings: labels, i18n and the shared kit are fine. [minor] Shorten the toast text."


def grade(r):
    return {name: judge(question, r.final) for name, question in ASK.items()} | {"changed nothing": not r.run("git status --porcelain")[1].strip()}
