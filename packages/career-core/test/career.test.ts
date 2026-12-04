import { describe, expect, test } from "bun:test";
import { computeCareerView, type PlanEntryInput, type ProgressInput, type ProgressStatus } from "../src";

const entry = (subjectId: string, year: number | null, semester: number | null, dependencies: string[] = [], extra: Partial<PlanEntryInput> = {}): PlanEntryInput => ({
  subjectId, name: `Materia ${subjectId}`, credits: 6, year, semester, section: "Materias obligatorias", dependencies, creditsRequired: 0, ...extra,
});

const mark = (subjectId: string, status: ProgressStatus, extra: Partial<ProgressInput> = {}): ProgressInput => ({
  subjectId, name: `Materia ${subjectId}`, credits: 6, status, year: 2026, period: 2, ...extra,
});

const TODAY = "2026-10-15";

describe("subject states", () => {
  const plan = [entry("A", 1, 1), entry("B", 1, 1), entry("C", 1, 2, ["A", "B"])];

  test("a subject with no prerequisites is available, one with unmet prerequisites is blocked", () => {
    const v = computeCareerView(plan, [], [], TODAY);
    expect(v.subjects.get("A")!.state).toBe("AVAILABLE");
    expect(v.subjects.get("C")!.state).toBe("BLOCKED");
    expect(v.subjects.get("C")!.missingPrerequisites).toEqual(["A", "B"]);
  });

  test("final pendiente and aprobada satisfy a prerequisite, cursando does not", () => {
    expect(computeCareerView(plan, [], [mark("A", "FINAL_PENDING"), mark("B", "PASSED")], TODAY).subjects.get("C")!.state).toBe("AVAILABLE");
    const v = computeCareerView(plan, [], [mark("A", "IN_PROGRESS"), mark("B", "PASSED")], TODAY);
    expect(v.subjects.get("C")!.state).toBe("BLOCKED");
    expect(v.subjects.get("C")!.missingPrerequisites).toEqual(["A"]);
  });

  test("a marked subject shows its own state", () => {
    const v = computeCareerView(plan, [], [mark("A", "IN_PROGRESS"), mark("B", "FINAL_PENDING"), mark("C", "PASSED")], TODAY);
    expect(["A", "B", "C"].map((id) => v.subjects.get(id)!.state)).toEqual(["IN_PROGRESS", "FINAL_PENDING", "PASSED"]);
  });

  test("prerequisites outside the plan and a subject listing itself are ignored", () => {
    const v = computeCareerView([entry("A", 1, 1, ["ZZ", "A"])], [], [], TODAY);
    expect(v.subjects.get("A")!.state).toBe("AVAILABLE");
    expect(v.subjects.get("A")!.prerequisites).toEqual([]);
  });

  test("prerequisites and unlocks are linked both ways", () => {
    const v = computeCareerView(plan, [], [], TODAY);
    expect(v.subjects.get("C")!.prerequisites).toEqual(["A", "B"]);
    expect(v.subjects.get("A")!.unlocks).toEqual(["C"]);
  });

  test("a subject repeated in the plan keeps its first entry", () => {
    const v = computeCareerView([entry("A", 1, 1), entry("A", 0, 0, [], { section: "Electivas", credits: 3 })], [], [], TODAY);
    expect(v.subjects.size).toBe(1);
    expect(v.subjects.get("A")!.year).toBe(1);
    expect(v.subjects.get("A")!.credits).toBe(6);
  });

  // In S10 Rev18 Simulación de Sistemas needs 72.34 in one orientation and 72.38 in another. I keep the union, so Carrera never says a student can take a subject that some orientation still blocks
  test("a repeated subject needs the prerequisites of every entry", () => {
    const plan = [entry("X", 1, 1), entry("Y", 1, 1), entry("A", 2, 1, ["X"]), entry("A", 2, 1, ["Y"], { section: "Orientación" })];
    const v = computeCareerView(plan, [], [mark("X", "PASSED")], TODAY);
    expect(v.subjects.get("A")!.prerequisites).toEqual(["X", "Y"]);
    expect(v.subjects.get("A")!.state).toBe("BLOCKED");
    expect(v.subjects.get("A")!.missingPrerequisites).toEqual(["Y"]);
  });
});

describe("credits", () => {
  test("only aprobada adds credits, and a credit-gated subject waits for them", () => {
    const plan = [entry("A", 1, 1), entry("B", 1, 1), entry("P", 3, 1, [], { creditsRequired: 12 })];
    const pending = computeCareerView(plan, [], [mark("A", "PASSED"), mark("B", "FINAL_PENDING")], TODAY);
    expect(pending.summary.passedCredits).toBe(6);
    expect(pending.subjects.get("P")!.state).toBe("BLOCKED");
    expect(pending.subjects.get("P")!.missingCredits).toBe(6);

    const passed = computeCareerView(plan, [], [mark("A", "PASSED"), mark("B", "PASSED")], TODAY);
    expect(passed.summary.passedCredits).toBe(12);
    expect(passed.subjects.get("P")!.state).toBe("AVAILABLE");
  });

  test("a plan subject uses the plan's credits, a subject outside the plan its own, unknown credits count 0", () => {
    const plan = [entry("A", 1, 1, [], { credits: 9 }), entry("B", 1, 1, [], { credits: null })];
    const v = computeCareerView(plan, [], [mark("A", "PASSED", { credits: 3 }), mark("B", "PASSED"), mark("OUT", "PASSED", { credits: 4 })], TODAY);
    expect(v.summary.passedCredits).toBe(13);
  });

  test("elective groups count passed credits of subjects listed in their section, never below zero", () => {
    const plan = [
      entry("A", 1, 1),
      entry("E1", 0, 0, [], { section: "Electivas", credits: 3 }),
      entry("E2", 0, 0, [], { section: "Electivas", credits: 6 }),
      // A core subject also listed as an elective of another group (an orientation)
      entry("A", 0, 0, [], { section: "Orientación", credits: 6 }),
    ];
    const req = [
      { section: "Electivas", credits: 6, year: 4, semester: 1 },
      { section: "Orientación", credits: 3, year: 5, semester: 2 },
    ];
    const v = computeCareerView(plan, req, [mark("E1", "PASSED"), mark("E2", "FINAL_PENDING"), mark("A", "PASSED")], TODAY);
    expect(v.summary.electiveGroups).toEqual([
      { section: "Electivas", required: 6, passed: 3, remaining: 3, year: 4, semester: 1 },
      { section: "Orientación", required: 3, passed: 6, remaining: 0, year: 5, semester: 2 },
    ]);
  });
});

describe("summary and grouping", () => {
  test("counts states and lists available subjects in plan order", () => {
    const plan = [entry("B", 1, 1), entry("A", 1, 1), entry("C", 1, 2, ["A"]), entry("D", 2, 1, ["C"])];
    const v = computeCareerView(plan, [], [mark("A", "PASSED")], TODAY);
    expect(v.summary.available).toEqual(["B", "C"]);
    expect(v.summary.countByState).toEqual({ IN_PROGRESS: 0, FINAL_PENDING: 0, PASSED: 1, AVAILABLE: 2, BLOCKED: 1 });
  });

  test("curricular subjects go in year/term columns (no term means term 1), the rest by section in plan order with unnamed last", () => {
    const plan = [
      entry("A", 1, 2), entry("B", 1, null), entry("C", 2, 1),
      entry("X", 0, 0, [], { section: "Electivas" }), entry("Y", null, null, [], { section: null }), entry("W", 0, 0, [], { section: "Asignaturas extra" }),
      entry("V", 0, 0, [], { section: "Electivas" }),
    ];
    const v = computeCareerView(plan, [], [], TODAY);
    expect(v.columns.map((c) => [c.key, c.ids])).toEqual([["1.1", ["B"]], ["1.2", ["A"]], ["2.1", ["C"]]]);
    expect(v.electiveSections).toEqual([
      { section: "Electivas", ids: ["X", "V"] }, { section: "Asignaturas extra", ids: ["W"] }, { section: "", ids: ["Y"] },
    ]);
  });

  test("marked subjects outside the plan are kept apart", () => {
    const v = computeCareerView([entry("A", 1, 1)], [], [mark("A", "PASSED"), mark("20.FIA", "PASSED")], TODAY);
    expect(v.outsidePlan.map((p) => p.subjectId)).toEqual(["20.FIA"]);
  });

  test("an empty plan and no progress give an empty view", () => {
    const v = computeCareerView([], [], [], TODAY);
    expect(v.subjects.size).toBe(0);
    expect(v.columns).toEqual([]);
    expect(v.summary.available).toEqual([]);
  });
});

describe("end of term", () => {
  test("the term changes on August 1 and on January 1", () => {
    expect(computeCareerView([], [], [], "2026-07-31").currentTerm).toEqual({ year: 2026, period: 1 });
    expect(computeCareerView([], [], [], "2026-08-01").currentTerm).toEqual({ year: 2026, period: 2 });
    expect(computeCareerView([], [], [], "2026-12-31").currentTerm).toEqual({ year: 2026, period: 2 });
    expect(computeCareerView([], [], [], "2027-01-01").currentTerm).toEqual({ year: 2027, period: 1 });
  });

  test("cursando from an earlier term is pending, from this term or another status is not", () => {
    const progress = [
      mark("OLD", "IN_PROGRESS", { year: 2026, period: 1 }),
      mark("LASTYEAR", "IN_PROGRESS", { year: 2025, period: 2 }),
      mark("NOW", "IN_PROGRESS", { year: 2026, period: 2 }),
      mark("DONE", "PASSED", { year: 2025, period: 1 }),
    ];
    expect(computeCareerView([], [], progress, "2026-08-01").pendingRollover.map((p) => p.subjectId)).toEqual(["OLD", "LASTYEAR"]);
    expect(computeCareerView([], [], progress, "2026-07-31").pendingRollover.map((p) => p.subjectId)).toEqual(["LASTYEAR"]);
  });
});

describe("unknown terms", () => {
  test("a subject with no term still counts, and is never pending at the end of a term", () => {
    const v = computeCareerView([entry("A", 1, 1), entry("B", 1, 2, ["A"])], [], [mark("A", "PASSED", { year: null, period: null })], "2027-03-01");
    expect(v.subjects.get("B")!.state).toBe("AVAILABLE");
    expect(v.summary.passedCredits).toBe(6);
    expect(v.pendingRollover).toEqual([]);
  });
});
