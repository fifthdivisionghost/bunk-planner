export interface Attendance {
  attended: number;
  total: number;
  remaining?: number;
  target: number;
}
export type Status = "Safe" | "Borderline" | "Danger";
export function validate(v: Attendance): string[] {
  const errors: string[] = [];
  if (
    ![
      v.attended,
      v.total,
      ...(v.remaining === undefined ? [] : [v.remaining]),
    ].every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000)
  )
    errors.push("Class counts must be whole numbers between 0 and 1,000,000.");
  if (v.attended > v.total)
    errors.push("Attended classes cannot exceed total classes.");
  if (!Number.isInteger(v.target) || v.target < 1 || v.target > 100)
    errors.push("Target must be a whole percentage from 1 to 100.");
  return errors;
}
export function percentage(a: number, t: number): number | null {
  return t > 0 ? (a * 100) / t : null;
}
export function calculate(v: Attendance) {
  if (validate(v).length) return null;
  const { attended: a, total: t, target: p, remaining: r } = v;
  const passing = a * 100 >= p * t;
  const canMiss = passing ? Math.floor((100 * a - p * t) / p) : 0;
  const mustAttend = passing
    ? 0
    : p === 100
      ? null
      : Math.ceil((p * t - 100 * a) / (100 - p));
  const status: Status = !passing
    ? "Danger"
    : canMiss <= 2
      ? "Borderline"
      : "Safe";
  const reachable = r === undefined || (a + r) * 100 >= p * (t + r);
  const maxMiss =
    r === undefined
      ? null
      : Math.max(
          0,
          Math.min(r, Math.floor((100 * (a + r) - p * (t + r)) / 100)),
        );
  return {
    percent: percentage(a, t),
    passing,
    canMiss,
    mustAttend,
    status,
    reachable,
    maxMiss,
    bestFinal: r === undefined ? null : percentage(a + r, t + r),
  };
}
export function simulate(
  v: Attendance,
  attend: number,
  miss: number,
): number | null {
  if (
    ![attend, miss].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000,
    ) ||
    validate(v).length
  )
    return null;
  return percentage(v.attended + attend, v.total + attend + miss);
}
