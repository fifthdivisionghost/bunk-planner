// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./dashboard";

const KEY = "bunk-planner:v1";

const alpha = { id: "a", name: "Alpha", attended: 9, total: 10 }; // 90%, safe
const beta = { id: "b", name: "Beta", code: "BE2", attended: 8, total: 10 }; // 80%, borderline
const gamma = { id: "c", name: "Gamma", attended: 5, total: 10 }; // 50%, danger

const seed = (courses: object[] = [], target = 75) =>
  localStorage.setItem(KEY, JSON.stringify({ courses, target }));
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null");
const cardNames = () =>
  [...document.querySelectorAll(".course-card h3")].map((h) => h.textContent);

beforeAll(() => {
  // jsdom does not implement the dialog methods or matchMedia.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function renderDashboard() {
  const user = userEvent.setup();
  render(<Dashboard />);
  await screen.findByRole("main");
  return user;
}

async function fillCourse(
  user: ReturnType<typeof userEvent.setup>,
  v: { name: string; attended: string; total: string; code?: string },
) {
  const dialog = screen.getByRole("dialog");
  const field = (label: RegExp) => within(dialog).getByLabelText(label);
  await user.clear(field(/course name/i));
  await user.type(field(/course name/i), v.name);
  if (v.code) await user.type(field(/course code/i), v.code);
  await user.clear(field(/classes attended/i));
  await user.type(field(/classes attended/i), v.attended);
  await user.clear(field(/total classes held/i));
  await user.type(field(/total classes held/i), v.total);
}

describe("empty planner", () => {
  it("shows the empty state and a clean summary", async () => {
    await renderDashboard();
    expect(screen.getByText("No courses yet")).toBeTruthy();
    expect(screen.getByText("n/a")).toBeTruthy();
    expect(screen.getByText("A clean slate")).toBeTruthy();
    expect(screen.getByText("Every course is at or above target.")).toBeTruthy();
  });

  it("opens the add dialog from the empty state and closes it", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Add your first course" }));
    expect(screen.getByRole("dialog").hasAttribute("open")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("summary", () => {
  it("weights overall attendance by classes held", async () => {
    seed([alpha, beta, gamma]);
    await renderDashboard();
    expect(screen.getByText(/22 attended/)).toBeTruthy();
    expect(screen.getByText(/30 classes held/)).toBeTruthy();
    expect(screen.getByText("73.3")).toBeTruthy();
  });

  it("counts courses below target and names the closest to the line", async () => {
    seed([alpha, beta, gamma]);
    await renderDashboard();
    const below = screen.getByText("Below target", { selector: ".summary-label span" });
    const card = below.closest(".summary") as HTMLElement;
    expect(within(card).getByText("01")).toBeTruthy();
    expect(within(card).getByText("course")).toBeTruthy();
    expect(screen.getByText("Gamma", { selector: ".risk-name" })).toBeTruthy();
    expect(screen.getByText("50.0% attendance · 75% target")).toBeTruthy();
  });

  it("uses a course's own target when it has one", async () => {
    seed([{ ...alpha, target: 95 }]);
    await renderDashboard();
    const card = screen.getByText("Below target", { selector: ".summary-label span" })
      .closest(".summary") as HTMLElement;
    expect(within(card).getByText("01")).toBeTruthy();
  });
});

describe("adding and editing", () => {
  it("adds a course and saves it", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Add your first course" }));
    await fillCourse(user, { name: "Chemistry", code: "ch101", attended: "8", total: "10" });
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Add course" }),
    );

    expect(cardNames()).toEqual(["Chemistry"]);
    expect(screen.getByText("CH101")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(stored().courses).toMatchObject([
      { name: "Chemistry", code: "CH101", attended: 8, total: 10 },
    ]);
  });

  it("shows a validation error and keeps the dialog open", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Add your first course" }));
    await fillCourse(user, { name: "Physics", attended: "9", total: "3" });
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Add course" }),
    );

    expect(
      within(screen.getByRole("alert")).getByText("Attended classes cannot exceed total classes."),
    ).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(stored()).toBeNull();
  });

  it("edits an existing course in place", async () => {
    seed([alpha, beta]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Edit Alpha" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Edit course" })).toBeTruthy();
    const name = within(dialog).getByLabelText(/course name/i);
    await user.clear(name);
    await user.type(name, "Alpha II");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(cardNames()).toEqual(["Alpha II", "Beta"]);
    expect(stored().courses.map((c: { name: string }) => c.name)).toEqual(["Alpha II", "Beta"]);
  });
});

describe("deleting and undo", () => {
  it("removes a course and restores it in its original position", async () => {
    seed([alpha, beta, gamma]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Delete Beta" }));
    expect(cardNames()).toEqual(["Alpha", "Gamma"]);
    expect(screen.getByRole("status").textContent).toContain("Course removed");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(cardNames()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(screen.queryByRole("status")).toBeNull();
    expect(stored().courses.map((c: { id: string }) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("stacks deletions and undoes them in reverse order", async () => {
    seed([alpha, beta, gamma]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Delete Alpha" }));
    await user.click(screen.getByRole("button", { name: "Delete Gamma" }));
    expect(cardNames()).toEqual(["Beta"]);
    expect(screen.getByRole("status").textContent).toContain("2 courses removed");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(cardNames()).toEqual(["Beta", "Gamma"]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(cardNames()).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("dismisses the toast and makes the deletion final after six seconds", async () => {
    seed([alpha, beta]);
    vi.useFakeTimers();
    await act(async () => {
      render(<Dashboard />);
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete Alpha" }));
    expect(screen.getByRole("status")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(5900);
    });
    expect(screen.queryByRole("status")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(cardNames()).toEqual(["Beta"]);
  });

  it("dismisses the toast with its close button", async () => {
    seed([alpha]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Delete Alpha" }));
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(cardNames()).toEqual([]);
  });
});

describe("filter", () => {
  it("shows only courses below target", async () => {
    seed([alpha, beta, gamma]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: /Below target/ }));
    expect(cardNames()).toEqual(["Gamma"]);
    await user.click(screen.getByRole("button", { name: "All courses" }));
    expect(cardNames()).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("says so when nothing is below target", async () => {
    seed([alpha, beta]);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: /Below target/ }));
    expect(screen.getByText("Nothing below target")).toBeTruthy();
    expect(cardNames()).toEqual([]);
  });
});

describe("global target", () => {
  it("saves a valid target and re-evaluates courses", async () => {
    seed([beta]);
    const user = await renderDashboard();
    const input = screen.getByLabelText("Global attendance target") as HTMLInputElement;
    await user.clear(input);
    await user.type(input, "90");
    expect(stored().target).toBe(90);
    expect(screen.getByText("Target 90%")).toBeTruthy();
  });

  it("flags an invalid target and keeps the saved one", async () => {
    seed([beta]);
    const user = await renderDashboard();
    const input = screen.getByLabelText("Global attendance target") as HTMLInputElement;
    await user.clear(input);
    await user.type(input, "150");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toContain("Your saved target is still 15%");
    expect(stored().target).not.toBe(150);
  });
});

describe("persistence", () => {
  it("falls back to an empty planner for corrupt storage", async () => {
    localStorage.setItem(KEY, "{broken");
    await renderDashboard();
    expect(screen.getByText("No courses yet")).toBeTruthy();
  });

  it("warns when the browser cannot save", async () => {
    seed([alpha]);
    const user = await renderDashboard();
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    await user.click(screen.getByRole("button", { name: "Delete Alpha" }));
    expect((await screen.findByText(/couldn’t save changes/)).closest("[role=alert]")).toBeTruthy();
  });
});
