# Carrera: one prerequisite rule, progress per Subject

Carrera (`/carrera`) tells a student which Subjects they can take next term. That needs a rule for what a
prerequisite asks for and a place to keep what the student has done. Spec: issue #86. Living doc:
`apps/api/docs/SUBJECT-PROGRESS.md`.

## Context

- ITBA sends a Plan entry's prerequisites as a plain list of Subject codes (`dependencies.dependency[]`), with no
  type: nothing says whether a prerequisite needs the course passed or the final passed.
- ITBA gives us no student history (no grades, no attempts). The SGA only shows the Subjects a student can take
  while they enrol.
- Students switch plans (a newer revision of the same career), and most Subject codes stay the same.

## Decision

- **One rule for every prerequisite: the course passed is enough.** A prerequisite is satisfied when the student
  marked it Final pendiente (course passed, final pending) or Aprobada. Confirmed by the product owner, an ITBA
  student. Only Aprobada adds credits, so credit-gated Subjects wait for passed finals.
- **The student marks their own progress**, in three stored states (Cursando, Final pendiente, Aprobada).
  Habilitada and Bloqueada are computed, never stored.
- **Progress is stored per student and Subject, not per Plan**, in the API (`subject_progress`), so it syncs across
  devices and survives a plan change for the codes both plans share. No history: a retake or a failed final changes
  the one row.
- **The rules live in a pure package**, `packages/career-core`, used by the web app and later by the MCP server, so
  every client gives the same answer.

## Consequences

- If ITBA ever needs the final passed for some prerequisite, Carrera will call that Subject available too early.
  The fix is a typed prerequisite, which the ITBA feed does not carry today.
- Equivalences (credit for a Subject under another code) are not modeled. A student who switches to a plan with
  different codes marks those Subjects again.
- The usage signal is the number of students with progress rows, since the site has no analytics for it.
