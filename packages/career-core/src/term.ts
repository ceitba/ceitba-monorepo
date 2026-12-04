import type { Term } from "./types";

/** The term a date (YYYY-MM-DD, Argentina) falls in. January to July is period 1 and August to December period 2, the same rule as subject reviews */
export function currentTerm(today: string): Term {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return { year, period: month <= 7 ? 1 : 2 };
}

/** True when term a is before term b */
export function termBefore(a: { year: number; period: number }, b: { year: number; period: number }): boolean {
  return a.year < b.year || (a.year === b.year && a.period < b.period);
}
