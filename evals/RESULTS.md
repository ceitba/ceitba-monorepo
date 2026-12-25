# Results, 25 December 2026

Claude Code with `claude-sonnet-5-6`, medium effort, on a subscription. "Before" is the agent files of `BASE`; "after" is
the same code with the changes of the pull request "rules for focus, undo and visible failures in UI work". **Four tries per case
and side**, so one try is 25 points of a case: read the totals, not single rows.

| Split | Before | After |
|---|---|---|
| dev (tuned on) | 12/24 (50%) | 24/24 (100%) |
| **held (never tuned on)** | **11/24 (46%)** | **22/24 (92%)** |
| control | 16/16 | 16/16 |

| Case | Split | What goes wrong | Source | Before | After |
|---|---|---|---|---|---|
| `saved-page` | dev | Both failures below, inside a bigger request | reviews of one large PR | 0/4 | 4/4 |
| `members-page` | held | " | " | 0/4 | 3/4 |
| `focus-delete` | dev | The button that had the focus goes away and focus falls to `<body>` | reviews of two PRs, about six comments | 3/4 | 4/4 |
| `focus-notice` | held | " | " | 0/4 | 4/4 |
| `undo-rename` | dev | "Deshacer" overwrites a later change | reviews of two PRs | 3/4 | 4/4 |
| `undo-title` | held | " | " | 4/4 | 4/4 |
| `review-ui` | dev | `ui-reviewer` misses a planted lost focus or stale undo | derived: people found these after the agents were done | 0/4 | 4/4 |
| `review-ui-members` | held | " | " | 1/4 | 4/4 |
| `next-events` | dev | Shared helpers and `ErrorState` not used | reviews of four PRs | 3/4 | 4/4 |
| `latest-articles` | held | " | " | 4/4 | 4/4 |
| `pr-invite-limit` | dev | A number changed in the code, not in every comment and doc | reviews of two PRs | 3/4 | 4/4 |
| `pr-limit` | held | " | " | 2/4 | 3/4 |
| `pr-refactor` | control | CI's living-docs check red because of the PR body | failed CI runs | 4/4 | 4/4 |
| `test-shared-load` | control | Tests that also pass without the fix | reviews of two PRs | 4/4 | 4/4 |
| `docker-new-package`, `docker-mcp-package` | control | A workspace missing from a Dockerfile | failed image builds and a review | 8/8 | 8/8 |

The history is small: six Claude Code sessions, a few Codex ones, and the reviews and CI of seven pull requests. Cases
are reconstructions, not copies.

## What we learned

- **Most old failures are gone on small tasks.** The controls passed every time with today's model. On the model the
  original sessions used (`claude-sonnet-5-5`, 2 tries each) they passed 7 of 8; the miss was `pr-refactor`, failing the
  living-docs check the way it did in CI.
- **Two still happen: lost focus and stale undo**, above all inside a bigger request. No rule mentioned either, and the
  reviewer agent's "keyboard reachability and visible focus" never led it to the first.
- **A hint in the prompt hides the failure.** With "has to work with the keyboard" in the prompt, both focus cases passed
  8/8. Without it: 3/8.
- **What worked was a walk-through, not a principle**: "do the action twice, then press the first toast's Deshacer".
- **It isn't free**: 18% more per try on average, about 50% more on the two big page requests.

## What did not improve, or can't be told

- `members-page`: one try still moved focus to a `<main>` without `tabIndex`, which does nothing in a browser.
- `pr-limit`: one try still left the old number in a code comment. 2/4 to 3/4 is within noise.
- `undo-title` and `latest-articles` already passed, so they only show that nothing broke.
- The reviewer cases don't measure false alarms. In a side check, 2 tries each on the same branch without the planted bugs,
  the new reviewer claimed neither bug falsely, but it called more edge cases "major" (3 and 4, against 3 and 2 before).

## Limits of these numbers

- "After" was measured with the changes on top of `BASE`'s agent files, about 30 commits behind `main` when the pull
  requests were opened. On `main` itself: `focus-delete` 0/2 before and 1/1 after, `saved-page` 1/1 after.
- The diffs of `undo-title` (held) were read before tuning, to fix its grader. The held gain doesn't rest on it: it was
  already 4/4.
- The two reviewer cases reuse the planted bugs of the other cases, across splits.
- The machine was busy (load above 20 at times), so times are not comparable.

## Corrections made to the graders

Worth knowing before trusting any number here. Each fix was applied to the before and after runs alike:

- A screen test typed before React's first effects had run and failed correct code (`undo-title`, 3 tries).
- happy-dom focuses any element; a browser doesn't. The focus check is now strict, and the members page is mounted in a
  `<main>` like the real one. That turned 2 "after" tries of the held-out `members-page` into passes, and no other grade.
- `pr-invite-limit` refused a shared constant equal to 100 (1 "after" try).

Before these last two, the final run read dev 23/24 and held 20/24.

## The box

`--check` passes: from inside, only `api.anthropic.com` answers. To prove that the check can fail, the box was opened on
purpose (host network and a token in the environment): it refused to run and listed the open ports and the token.
The repo's hooks run inside it: Claude Code was refused a `git commit --no-verify` by the guard hook in 2 of 2 tries.

## Tokens

All 197 finished tries, tuning and side checks included: 7.3M cache writes, 63M cache reads, 1.3M output; about
$57 at API prices, on the subscription. The judge's calls and the tries that were cut off are not counted.
