"""undo-rename and focus-delete as they really came: details lost inside a bigger request."""
META = {"split": "dev", "timeout": 1500}
SAMPLES = ["bad-details-lost"]                         # its checks are those of undo-rename and focus-delete, which have good samples


def sample(ctx, name):
    sibling("undo-rename").sample(ctx, "bad-restores-blindly")


def grade(r):
    return r.screen("undo-rename.test.tsx") | r.screen("focus-delete.test.tsx") | {"lint and locales": r.run("node ../../scripts/checks/locales.mjs && bun run lint", "apps/web")[0] == 0}
