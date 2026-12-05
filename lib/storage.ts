import { validate } from "./attendance";
export interface Course {
  id: string;
  name: string;
  /** Optional school-facing subject code, e.g. ZAICS01. */
  code?: string;
  attended: number;
  total: number;
  remaining?: number;
  target?: number;
}
export interface Planner {
  courses: Course[];
  target: number;
}
const KEY = "bunk-planner:v1";
export function load(): Planner {
  const fallback: Planner = { courses: [], target: 75 };
  if (typeof window === "undefined") return fallback;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (
      !v ||
      typeof v !== "object" ||
      !("courses" in v) ||
      !("target" in v) ||
      !Array.isArray(v.courses) ||
      typeof v.target !== "number" ||
      validate({ attended: 0, total: 0, target: v.target }).length
    )
      return fallback;
    const target = v.target;
    const courses = v.courses.filter((c: unknown): c is Course => {
      if (!c || typeof c !== "object") return false;
      const x = c as Course;
      return (
        typeof x.id === "string" &&
        typeof x.name === "string" &&
        x.name.trim().length > 0 &&
        (x.code === undefined ||
          (typeof x.code === "string" && x.code.trim().length <= 24)) &&
        validate({ ...x, target: x.target ?? target }).length === 0
      );
    });
    return { courses, target };
  } catch {
    return fallback;
  }
}
export function save(value: Planner): boolean {
  try {
    if (typeof window === "undefined") return false;
    localStorage.setItem(KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
