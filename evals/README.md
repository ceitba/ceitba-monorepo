# Agent evals

Failures that kept coming back when coding agents worked on this repo, replayed in Claude Code itself. Use them to check
that a change to `AGENTS.md`, a skill, a reviewer agent, a hook or a check makes agents better, not just longer to
instruct. Scores and what was learned are in [`RESULTS.md`](RESULTS.md).

Each try is a real `claude -p` process on your own subscription, in a sealed copy of the repo with its `AGENTS.md`,
skills, subagents and hooks. A hidden check then grades the files, the commits and the pull request it left.

## Run it

Needs Linux with `bwrap`, `socat`, `python3`, `node`, a signed-in `claude` and the repo's bun version in the npx cache
(`npx -y bun@<version> --version`).

```
evals/run.py --check                    # only prove that the box is closed (about 5 s, no tokens)
evals/run.py --selftest                 # only the graders, on known good and bad samples (tokens only for review-*)
evals/run.py -c focus-delete -n 5       # one case, five tries, your working tree's agent files
evals/run.py --split dev -n 4           # what you tune on
evals/run.py -s baseline -n 4           # the agent files of BASE, to compare
evals/run.py --report <run dir>...      # tables of finished runs
evals/run.py --regrade <run dir>        # grade a finished run again, after fixing a grader
```

Runs are kept in `~/.cache/ceitba-evals/runs`: transcript, diff, pull request, grade. At most 6 tries run at once, and
only two while the machine's load is above 12. At a usage limit nothing new starts, and it says so.

## Edit it

| To change | Edit |
|---|---|
| Rules, skills, reviewer agents, hooks, checks | The real files in the repo. `-s work` (the default) puts your working tree's agent files over BASE's code; the list is `SURFACE` in `run.py`. Another file that agents read (a doc): add its path to `surface-extra.txt` |
| The system prompt | `system-prompt.md`, appended to Claude Code's own |
| The tools in the box | `stubs/` (`gh` records the pull request; `docker` says there is no daemon) |
| The model | `--model`; the default is `MODEL` in `run.py` |
| The code the agent starts from | `BASE`, a commit. Run `--selftest` after moving it |

A case is a folder in `cases/`:

- `prompt.md`: what the user asks. It doesn't hint at the failure.
- `case.py`: `META` (its split), optional `setup(ctx)` to prepare a branch, `grade(r)` returning named checks, and
  `sample(ctx, name)`, which leaves what a bad and a good agent would leave. A grader that can't tell them apart fails
  `--selftest`.
- Pages are graded by using them: `graders/*.test.tsx` mounts the real page in happy-dom on a fake API and clicks. Only
  the review cases use a model as judge (best of three). When a grade surprises you, suspect the grader first: read the
  try's `diff.patch` and `grader.txt`.

**Splits.** `dev` cases are for tuning. Each has a `held` sibling with the same kind of failure in other code: run it to
report, never to tune, and don't read its transcripts while you tune. `control` cases already pass and are there to catch
regressions. Adding a rule that names a held-out case's file or answer voids the score.

**Reading a score.** With 4 tries, one more pass is noise. Compare totals over a split and say how many tries each has.

## The box

bubblewrap with no network: a proxy on a unix socket lets `api.anthropic.com` through and nothing else. No Docker socket,
no home folder, no SSH or GitHub credentials, no other repos, and the evals themselves are not visible. `origin` is a
throwaway bare repo inside the box. Only the subscription's short-lived access token goes in; it is deleted after the
try and blanked in the transcript. Every batch first tries to break out from inside (`check_box`) and doesn't start
if anything answers. The agent does have that token while it runs, so only run prompts you trust.

## Use it in another repo

`run.py`'s box, proxy, login, load gate, splits, self-test and reports know nothing about CEITBA. What is specific: `REPO`,
`SURFACE`, `deps()` and `template()` (bun workspaces), the probe's guard check, `Run.pr()` and `Run.screen()`, the graders and
the cases.
