// A student marks one of these statuses. Habilitada (AVAILABLE) and Bloqueada (BLOCKED) are computed, never stored
export type ProgressStatus = "IN_PROGRESS" | "FINAL_PENDING" | "PASSED";
export type SubjectState = ProgressStatus | "AVAILABLE" | "BLOCKED";

export const PROGRESS_STATUSES: readonly ProgressStatus[] = ["IN_PROGRESS", "FINAL_PENDING", "PASSED"];

/** One entry of a plan, as GET /v1/plans/{planId}/subjects gives it (flattened) */
export interface PlanEntryInput {
  subjectId: string;
  name: string;
  credits: number | null;
  /** 0 or null for electives and other non-curricular sections */
  year: number | null;
  semester: number | null;
  section: string | null;
  dependencies: string[];
  creditsRequired: number;
}

/** Credits a plan asks for in an elective group (GET /v1/plans/{planId}/requirements) */
export interface RequirementInput {
  section: string;
  credits: number;
  year: number;
  semester: number;
}

/** One row of the student's progress (GET /v1/me/subject-progress). year and period are the term the student took it in, null when unknown, always set for IN_PROGRESS */
export interface ProgressInput {
  subjectId: string;
  name: string | null;
  credits: number | null;
  status: ProgressStatus;
  year: number | null;
  period: number | null;
}

export interface Term {
  year: number;
  period: 1 | 2;
}

export interface CareerSubject {
  id: string;
  name: string;
  credits: number | null;
  year: number | null;
  semester: number | null;
  section: string | null;
  creditsRequired: number;
  /** In a year/term column (year > 0), as opposed to electives and other sections */
  curricular: boolean;
  /** Prerequisites that are in the plan, in the order the plan lists them */
  prerequisites: string[];
  /** Subjects of the plan that list this one as a prerequisite */
  unlocks: string[];
  state: SubjectState;
  /** Prerequisites without at least the course passed (only for BLOCKED) */
  missingPrerequisites: string[];
  /** Passed credits still needed for creditsRequired (only for BLOCKED) */
  missingCredits: number;
}

export interface CareerColumn {
  key: string;
  year: number;
  semester: number;
  ids: string[];
}

export interface ElectiveGroup {
  section: string;
  required: number;
  passed: number;
  remaining: number;
  year: number;
  semester: number;
}

export interface CareerSummary {
  passedCredits: number;
  countByState: Record<SubjectState, number>;
  /** Plan subjects the student can take now, in plan order */
  available: string[];
  electiveGroups: ElectiveGroup[];
}

export interface CareerView {
  /** The plan's subjects, in plan order */
  subjects: Map<string, CareerSubject>;
  /** Curricular subjects by year and term, ordered to keep prerequisite lines short */
  columns: CareerColumn[];
  /** Non-curricular subjects by section, in plan order, with the unnamed section last */
  electiveSections: { section: string; ids: string[] }[];
  /** Marked subjects that are not in this plan */
  outsidePlan: ProgressInput[];
  summary: CareerSummary;
  /** Subjects still marked IN_PROGRESS from a term before the current one */
  pendingRollover: ProgressInput[];
  currentTerm: Term;
}
