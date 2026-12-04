import { currentTerm, termBefore } from "./term";
import type {
  CareerColumn, CareerSubject, CareerView, ElectiveGroup, PlanEntryInput, ProgressInput, ProgressStatus, RequirementInput, SubjectState,
} from "./types";

// ITBA asks for the course passed (cursada aprobada) of each prerequisite to take a subject. The final may still be pending
const SATISFIES: ReadonlySet<ProgressStatus> = new Set<ProgressStatus>(["FINAL_PENDING", "PASSED"]);

const isCurricular = (e: PlanEntryInput) => e.year != null && e.year > 0;

export function computeCareerView(
  plan: PlanEntryInput[],
  requirements: RequirementInput[],
  progress: ProgressInput[],
  today: string,
): CareerView {
  const statusOf = new Map(progress.map((p) => [p.subjectId, p.status]));

  // I keep a subject's first entry. A subject can sit in several sections of a plan (orientations)
  const subjects = new Map<string, CareerSubject>();
  for (const e of plan) {
    if (subjects.has(e.subjectId)) continue;
    subjects.set(e.subjectId, {
      id: e.subjectId, name: e.name, credits: e.credits, year: e.year, semester: e.semester, section: e.section,
      creditsRequired: e.creditsRequired ?? 0, curricular: isCurricular(e),
      prerequisites: [], unlocks: [], state: "BLOCKED", missingPrerequisites: [], missingCredits: 0,
    });
  }
  for (const e of plan) {
    const s = subjects.get(e.subjectId)!;
    for (const d of e.dependencies ?? []) {
      if (!subjects.has(d) || d === e.subjectId || s.prerequisites.includes(d)) continue;
      s.prerequisites.push(d);
      subjects.get(d)!.unlocks.push(e.subjectId);
    }
  }

  // In-plan credits come from the plan. Subjects outside it use the credits of their progress row
  let passedCredits = 0;
  for (const p of progress) {
    if (p.status !== "PASSED") continue;
    passedCredits += (subjects.has(p.subjectId) ? subjects.get(p.subjectId)!.credits : p.credits) ?? 0;
  }

  const countByState: Record<SubjectState, number> = { IN_PROGRESS: 0, FINAL_PENDING: 0, PASSED: 0, AVAILABLE: 0, BLOCKED: 0 };
  const available: string[] = [];
  for (const s of subjects.values()) {
    const own = statusOf.get(s.id);
    if (own) {
      s.state = own;
    } else {
      s.missingPrerequisites = s.prerequisites.filter((d) => !SATISFIES.has(statusOf.get(d)!));
      s.missingCredits = Math.max(0, s.creditsRequired - passedCredits);
      s.state = s.missingPrerequisites.length === 0 && s.missingCredits === 0 ? "AVAILABLE" : "BLOCKED";
      if (s.state === "AVAILABLE") available.push(s.id);
    }
    countByState[s.state]++;
  }

  // A repeated subject counts for every section the plan lists it in, not only its first entry's
  const electiveGroups: ElectiveGroup[] = requirements.map((r) => {
    const target = r.section.trim();
    const inSection = new Set(plan.filter((e) => e.section?.trim() === target).map((e) => e.subjectId));
    let passed = 0;
    for (const id of inSection) if (statusOf.get(id) === "PASSED") passed += subjects.get(id)!.credits ?? 0;
    return { section: r.section, required: r.credits, passed, remaining: Math.max(0, r.credits - passed), year: r.year, semester: r.semester };
  });

  const term = currentTerm(today);
  return {
    subjects,
    columns: buildColumns(subjects),
    electiveSections: buildElectiveSections(subjects),
    outsidePlan: progress.filter((p) => !subjects.has(p.subjectId)),
    summary: { passedCredits, countByState, available, electiveGroups },
    pendingRollover: progress.filter((p) => p.status === "IN_PROGRESS" && termBefore(p, term)),
    currentTerm: term,
  };
}

function buildColumns(subjects: Map<string, CareerSubject>): CareerColumn[] {
  const byKey = new Map<string, CareerColumn>();
  for (const s of subjects.values()) {
    if (!s.curricular) continue;
    const semester = s.semester && s.semester > 0 ? s.semester : 1;
    const key = `${s.year}.${semester}`;
    if (!byKey.has(key)) byKey.set(key, { key, year: s.year!, semester, ids: [] });
    byKey.get(key)!.ids.push(s.id);
  }
  const columns = [...byKey.values()].sort((a, b) => a.year - b.year || a.semester - b.semester);
  columns.forEach((c) => c.ids.sort());
  orderColumns(columns, subjects);
  return columns;
}

// I order each column by the mean row of its neighbours in the other columns (barycenter heuristic), a few sweeps each way, so prerequisite lines cross less
function orderColumns(columns: CareerColumn[], subjects: Map<string, CareerSubject>) {
  const pos = new Map<string, { col: number; row: number }>();
  const refresh = () => columns.forEach((c, ci) => c.ids.forEach((id, ri) => pos.set(id, { col: ci, row: ri })));
  refresh();
  const sortBy = (ci: number, neighbours: (s: CareerSubject) => string[], before: boolean) => {
    const col = columns[ci]!;
    const score = new Map<string, number>();
    col.ids.forEach((id, i) => {
      const rows = neighbours(subjects.get(id)!)
        .map((x) => pos.get(x))
        .filter((p): p is { col: number; row: number } => !!p && (before ? p.col < ci : p.col > ci))
        .map((p) => p.row);
      score.set(id, rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : i);
    });
    col.ids.sort((a, b) => score.get(a)! - score.get(b)! || a.localeCompare(b));
    refresh();
  };
  for (let sweep = 0; sweep < 3; sweep++) {
    for (let ci = 1; ci < columns.length; ci++) sortBy(ci, (s) => s.prerequisites, true);
    for (let ci = columns.length - 2; ci >= 0; ci--) sortBy(ci, (s) => s.unlocks, false);
  }
}

// Sections keep the order the plan lists them in, and so do their subjects. Subjects with no section go last
function buildElectiveSections(subjects: Map<string, CareerSubject>) {
  const sections = new Map<string, string[]>();
  for (const s of subjects.values()) {
    if (s.curricular) continue;
    const key = s.section?.trim() || "";
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key)!.push(s.id);
  }
  return [...sections.entries()]
    .sort((a, b) => Number(a[0] === "") - Number(b[0] === ""))
    .map(([section, ids]) => ({ section, ids }));
}

/** Every subject reachable from start along next, start excluded */
export function closure(start: string, next: (id: string) => string[]): Set<string> {
  const out = new Set<string>();
  const stack = [...next(start)];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id) || id === start) continue;
    out.add(id);
    stack.push(...next(id));
  }
  return out;
}
