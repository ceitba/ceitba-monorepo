# Carrera and subject progress

Carrera (`/carrera`) shows a student's Plan as a prerequisite map, or as a list by year and term, and answers three
questions: what they have passed, what they are taking now, and what they can take next term. The student marks
each Subject; Carrera computes the rest. Spec: issue #86. Decision record: `docs/adr/0005-carrera-prerequisite-rule-and-progress.md`.

Code:
- API: `src/features/progress/`. Schema: `V70__subject_progress.sql`.
- Rules: `packages/career-core` (pure, DOM-free, shared with later MCP use).
- Web: `apps/web/src/career/` (section mounted at `/carrera/*`).

## Why it looks like this

- **The SGA only shows available subjects while you enrol.** Before or after enrolment a student has to read the
  plan and work out the prerequisites by hand. Carrera answers "what can I take" at any time of the year.
- **ITBA gives us no student history.** The student marks their own progress. Marking a whole term at once keeps
  entering several years quick.
- **One prerequisite rule.** To take a Subject, each of its prerequisites needs the course passed (cursada
  aprobada); the final exam may still be pending. ITBA sends prerequisites as a plain list of codes with no type, so
  the rule applies to all of them.
- **Progress is per Subject, not per Plan.** A student who switches plans keeps the state of every Subject with the
  same code. Equivalences between different codes are out of scope.

## States

| State | Set by | Satisfies a prerequisite | Adds credits |
|---|---|---|---|
| Cursando (`IN_PROGRESS`) | the student | no | no |
| Final pendiente (`FINAL_PENDING`) | the student | yes | no |
| Aprobada (`PASSED`) | the student | yes | yes |
| Habilitada (`AVAILABLE`) | computed | | |
| Bloqueada (`BLOCKED`) | computed | | |

`computeCareerView(planEntries, requirements, progress, today)` in `packages/career-core` is the single source of
these rules:

- A Subject repeated in a Plan keeps its first entry, in plan order, for its name, credits, term and section. Its
  prerequisites are the union of every entry's, like the old Apuntes map. Some Plans give a Subject different
  prerequisites per orientation (S10 Rev18 has 9, e.g. 72.25 needs 72.34 or 72.38 depending on it). Carrera does not
  know the student's orientation, so the union may show a Subject `BLOCKED` that the student's orientation allows,
  but it never shows one `AVAILABLE` that some orientation still blocks. Prerequisites that are not in the Plan, and a
  Subject listing itself, are ignored.
- An unmarked Subject is `AVAILABLE` when every in-plan prerequisite is `FINAL_PENDING` or `PASSED` and the passed
  credits reach its `creditsRequired`; otherwise `BLOCKED`, with the missing prerequisites and credits.
- Passed credits add up every `PASSED` Subject, in the Plan or not. A Subject in the Plan uses the Plan's credits,
  one outside it the credits of its progress row; unknown credits count 0.
- An elective group (from `GET /v1/plans/{planId}/requirements`) still owes `required - passed credits of PASSED
  Subjects listed in its section`, never below 0. A repeated Subject counts for every section the Plan lists it in.
  Orientation groups share most of their Subjects (in S10 Rev18 most electives are listed under "Electivas" first,
  then under each orientation's groups), so counting only the first entry would leave every orientation group owing
  its full credits forever.
- Curricular Subjects (year > 0) go in year/term columns (a missing or 0 term goes to term 1), ordered with a few
  barycenter sweeps so prerequisite lines cross less. The rest are grouped by section, sections and their Subjects in
  plan order, with Subjects that have no section last.
- The current term follows subject reviews: January to July is period 1, August to December period 2, Argentina
  time. `pendingRollover` lists every `IN_PROGRESS` row stamped with an earlier term.

## API

| Route | Access | Does |
|---|---|---|
| `GET /v1/me/subject-progress` | signed in (allowlisted), no capability | `{ "items": [ { "subjectId", "subjectName", "credits", "status", "year", "period", "updatedAt" } ] }` ordered by `subjectId` |
| `PUT /v1/me/subject-progress` | same, API keys need `write` | sets or clears up to 200 Subjects in one transaction and returns the full list, same body as GET |

- `PUT` takes `{ "items": [ { "subjectId", "status", "year", "period" } ] }`. `status` is one of the three stored states or `null`,
  which deletes the row (deleting a Subject with no row is fine). Only a literal `null` clears: a missing `status`
  or `""` is a 400 like an unknown state, because reading them as `null` (what every other optional enum of the API
  does) would let a typo in the key delete the student's progress. 1 to 200 items, each `subjectId` at most once. All rows are written with one
  `DELETE` and one multi-row `INSERT … ON CONFLICT`.
- `year` and `period` are the term the student took the Subject in, both or neither (`period` 1 is January to July,
  2 August to December). A row written without them keeps none (`null` in GET), so marking years of history at
  once leaves those terms unknown instead of inventing them; the term is what a future timeline needs, and it can't
  be recovered later. The one exception is `IN_PROGRESS`: without a term it gets the current one from the business
  clock, and the database requires one (`subject_progress_in_progress_term_check`). That is how "Sigo cursando"
  moves a Subject to the current term. A `PUT` replaces the term too, so the web sends the old term back when a
  Subject moves on from Cursando or Final pendiente, and when "Deshacer" restores a row.
- A `subjectId` is known when it is in `public.subject` or in any `plan_entry` (staff-added entries reference
  `public.subject`). `subject_progress.subject_id` has no foreign key for the same reason plan entries have none.
- `subjectName` and `credits` come from `public.subject`, falling back to the Subject's first plan entry (by plan id,
  then position); `null` when neither has them.
- Last write wins per Subject. There is no version check across devices.

### Errors

| Status | `error` | When |
|---|---|---|
| 400 | `UnknownSubject` | a `subjectId` set to a state is in neither the subject table nor any plan; nothing is written. Clearing (`null`) never checks this, so a row whose Subject left every plan can still be deleted |
| 400 | `DuplicateSubject` | the same `subjectId` appears twice in one request |
| 400 | `ProgressTermIncomplete` | `year` without `period`, or the other way around |
| 400 | `ProgressFutureTerm` | a term after the current one |
| 400 | `ValidationError` | empty list, more than 200 items, a blank `subjectId`, a `year` outside 2000–2100 or a `period` other than 1 or 2 |
| 400 | `BadRequest` | an unknown, missing or empty `status` |
| 401 | | no session |
| 401 | `invalid_token` | the account was deleted or anonymized while a `PUT` waited on the per-user lock |
| 403 | `INSUFFICIENT_SCOPE` | `PUT` with an API key without `write` |

### Account deletion

`DELETE /v1/me` (`AccountDeletionService`, `progress.deleteUserData`) calls `SubjectProgressService.deleteUserDataIn`,
which acquires the same per-user advisory lock as `PUT /v1/me/subject-progress` and deletes all of the caller's
`subject_progress` rows explicitly. The FK cascade is not enough: the user row is anonymized, not deleted, when they
keep shared wiki contributions. A concurrent `PUT` waits for the lock, sees the account is no longer active, and fails
with `401 invalid_token` without writing rows.

## Web

- **Plan.** `?plan=` in the URL, else the signed-in student's profile plan, else a career-then-plan picker that writes
  `?plan=`. A plan id missing from `GET /v1/careers/plans` shows "No encontramos ese plan" (the subjects and
  requirements routes answer empty for an unknown plan, so they can't tell it apart). With `?plan=` in the URL those two
  requests start together with the careers list and the session, but nothing of the plan shows until the id is known to
  exist and the session has answered. A signed-in student without a
  profile plan is offered "Guardar como mi plan" (`PATCH /v1/me/profile`). A student without a profile plan who already
  has marks sees "Ya tenés N materias marcadas" above the picker. A profile plan that is already set is never replaced
  by browsing another plan.
- **Signed out.** The plan shows without states, with a "Iniciá sesión" prompt that comes back to the same
  `/carrera?plan=…` after Google sign-in.
- **Views.** Map (desktop default) and List (phones always, desktop on demand; the choice is kept in `localStorage`
  under `career.view`). The map keeps the old Apuntes map's hover/focus highlight of what a Subject needs and
  unlocks, search, and (when the plan has term columns) zoom, fit and reset. Fit shrinks the map until every column
  fits, even below 40 %, and keeps it fitted (shown pressed) as the window resizes until the student zooms by hand or
  toggles Fit off; that fit zoom is also the floor of the slider and zoom out, while a lower manual zoom latches its own
  floor as the window widens until the student zooms back up to the fit floor. The zoom survives switching to the list
  and back, and resets with the plan. Under 60 % a card shows its code large (scaling down and wrapping for long codes
  so they stay complete), keeps the `↑` / `↓` arrow, a larger state label and a wider state bar, and keeps the name,
  the cue word and the required credits for screen readers only; the column labels grow
  too. A highlighted card also says "↑ Requisito" or
  "↓ La necesita", so the highlight does not rely on color alone, and the search scroll is instant under
  `prefers-reduced-motion`. The map is
  a named, keyboard-scrollable region. Each card shows its state as a label (and a colored left bar for marked or available states). Electives and
  other sections go below, in both views, each folded with its count (a map search match opens its section). They
  have their own search by code or name (case and accents ignored) that hides non-matching Subjects and empty
  sections and opens the ones left, since some Plans list over a hundred electives; marked Subjects outside the plan
  are listed under "Fuera de este plan" with "Quitar".
- **Summary.** "Cómo venís": passed credits, how many Subjects in each state, "Podés cursar" (each opens its detail)
  and the credits each elective group still owes. "Podés cursar" lists the curricular Subjects; the available
  electives, usually most of the list with a real plan, fold behind "Ver N electivas habilitadas".
- **Detail.** A dialog (`Modal`) with credits, the credits it requires, its prerequisites and the Subjects it
  unlocks (each with its state and a link to its own detail), what is missing when blocked, the state control (No
  cursada / Cursando / Final pendiente / Aprobada) and "Ver apuntes" when the student has the `apuntes` capability.
  Signed in, the state control shows only once the progress has loaded. Opening a linked Subject from inside the
  dialog moves focus to its content.
- **Marking.** A change shows at once and is saved in the background, one save after the other in a module-level store
  (`hooks/useProgress.ts`). The page shows the last list the API confirmed with the saves still on their way applied
  on top, and each queued save builds its payload against the latest confirmed list right before sending, so an earlier
  save's response never undoes a later change and a failed save never leaks its optimistic state into the next one. A
  save that fails is dropped and an error toast says so; the page then shows what the API holds, even when two saves of
  the same Subject fail. "Marcar aprobado" on a term (map column or list group, hidden once every Subject in the term
  is already passed) marks every Subject of the term not already passed right away, with "Deshacer" in the success
  toast (restores only rows still in the state that action left them in, in one `PUT`, even after switching plans or
  leaving and returning to Carrera). "La dejé" in the rollover banner also offers "Deshacer" when the Subject is in
  the plan on screen; "Quitar" in "Fuera de este plan" asks for confirmation instead of "Deshacer" because a Subject
  that left every plan cannot be restored.
- **New term.** When `pendingRollover` is not empty, "Empezó un cuatrimestre nuevo" lists those Subjects with
  Aprobada, Final pendiente, Sigo cursando and La dejé. Each answer saves at once and the banner goes away with the
  last one.
- `/apuntes/correlativas`, where the map used to live, redirects to `/carrera`. Apuntes no longer has its own
  prerequisite map (its wiki sidebar still lists related subjects and prerequisites for each article).

## Usage

There is no site analytics for Carrera. The usage signal is a manual count one month after launch: distinct users
with at least one `subject_progress` row.
