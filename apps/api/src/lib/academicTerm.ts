// Subject reviews and Carrera split ITBA's year into two terms this way

export interface AcademicTerm {
  year: number;
  /** 1 for January to July, 2 for August to December */
  period: number;
}

/** The term a YYYY-MM-DD date falls in (Argentina dates, from deps.clock.today()) */
export function currentTerm(today: string): AcademicTerm {
  const [y, m] = today.split('-').map(Number) as [number, number];
  return { year: y, period: m <= 7 ? 1 : 2 };
}

/** True when term a starts after term b */
export function termAfter(a: AcademicTerm, b: AcademicTerm): boolean {
  return a.year > b.year || (a.year === b.year && a.period > b.period);
}
