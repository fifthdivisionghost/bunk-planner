import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { load, save, type Planner } from "./storage";

const KEY = "bunk-planner:v1";
const fallback: Planner = { courses: [], target: 75 };

let store: Record<string, string>;

beforeEach(() => {
  store = {};
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const course = (over: Record<string, unknown> = {}) => ({
  id: "a",
  name: "Maths",
  attended: 8,
  total: 10,
  ...over,
});
const put = (value: unknown) => {
  store[KEY] = JSON.stringify(value);
};

describe("load", () => {
  it("returns the fallback when nothing is stored", () => {
    expect(load()).toEqual(fallback);
  });

  it("returns the fallback outside the browser", () => {
    vi.unstubAllGlobals();
    expect(load()).toEqual(fallback);
  });

  it("returns the fallback for corrupt JSON", () => {
    store[KEY] = "{not json";
    expect(load()).toEqual(fallback);
  });

  it("returns the fallback for the wrong shape", () => {
    for (const bad of [
      null,
      "text",
      [],
      { courses: [] },
      { target: 80 },
      { courses: {}, target: 80 },
      { courses: [], target: "80" },
    ]) {
      put(bad);
      expect(load()).toEqual(fallback);
    }
  });

  it("returns the fallback for an invalid global target", () => {
    for (const target of [0, 101, 74.5, -1]) {
      put({ courses: [], target });
      expect(load()).toEqual(fallback);
    }
  });

  it("round-trips valid data, including optional fields", () => {
    const planner: Planner = {
      target: 80,
      courses: [
        { id: "a", name: "Maths", code: "MA101", attended: 8, total: 10 },
        { id: "b", name: "Art", attended: 3, total: 4, remaining: 5, target: 60 },
      ],
    };
    put(planner);
    expect(load()).toEqual(planner);
  });

  it("drops invalid courses and keeps valid ones", () => {
    put({
      target: 75,
      courses: [
        course({ id: "ok" }),
        null,
        "nope",
        course({ id: 5 }),
        course({ id: "noname", name: "   " }),
        course({ id: "over", attended: 11 }),
        course({ id: "neg", total: -1 }),
        course({ id: "frac", attended: 1.5 }),
        course({ id: "badtarget", target: 0 }),
        course({ id: "badremaining", remaining: -2 }),
      ],
    });
    expect(load().courses.map((c) => c.id)).toEqual(["ok"]);
  });

  it("validates the course code", () => {
    put({
      target: 75,
      courses: [
        course({ id: "none" }),
        course({ id: "short", code: "ZAICS01" }),
        course({ id: "max", code: "A".repeat(24) }),
        course({ id: "long", code: "A".repeat(25) }),
        course({ id: "number", code: 42 }),
      ],
    });
    expect(load().courses.map((c) => c.id)).toEqual(["none", "short", "max"]);
  });

  it("checks a course against its own target, falling back to the global one", () => {
    put({
      target: 75,
      courses: [course({ id: "own", target: 50 }), course({ id: "global" })],
    });
    expect(load().courses).toHaveLength(2);
  });
});

describe("save", () => {
  it("writes the planner and reports success", () => {
    const planner: Planner = { target: 70, courses: [course() as never] };
    expect(save(planner)).toBe(true);
    expect(JSON.parse(store[KEY])).toEqual(planner);
    expect(load()).toEqual(planner);
  });

  it("reports failure when storage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota exceeded");
      },
    });
    expect(save(fallback)).toBe(false);
  });

  it("reports failure outside the browser", () => {
    vi.unstubAllGlobals();
    expect(save(fallback)).toBe(false);
  });
});
