"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { Plus, BookOpen, Check, X } from "lucide-react";
import { calculate, percentage } from "@/lib/attendance";
import { load, save, type Course, type Planner } from "@/lib/storage";
import CourseCard from "./course-card";
import CourseForm from "./course-form";
const subscribe = () => () => {};
export default function Dashboard() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? (
    <PlannerDashboard />
  ) : (
    <div className="loading-screen">Loading your planner…</div>
  );
}
function PlannerDashboard() {
  const [initial] = useState<Planner>(load);
  const [planner, setPlanner] = useState<Planner>(initial),
    [editing, setEditing] = useState<Course | null | undefined>(undefined),
    [deleted, setDeleted] = useState<{ course: Course; index: number }[]>([]),
    [storageError, setStorageError] = useState(false),
    [filter, setFilter] = useState("All courses"),
    [targetInput, setTargetInput] = useState(String(initial.target));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const firstSave = useRef(true);
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    const success = save(planner);
    queueMicrotask(() => setStorageError(!success));
  }, [planner]);
  const courses = planner.courses;
  const total = courses.reduce((s, c) => s + c.total, 0),
    attended = courses.reduce((s, c) => s + c.attended, 0);
  const overall = percentage(attended, total);
  const danger = courses.filter(
    (c) =>
      calculate({ ...c, target: c.target ?? planner.target })?.status ===
      "Danger",
  );
  const risk = [...courses]
    .filter((c) => c.total > 0)
    .sort(
      (a, b) =>
        (a.attended / a.total) * 100 -
        (a.target ?? planner.target) -
        ((b.attended / b.total) * 100 - (b.target ?? planner.target)),
    )[0];
  const targetError =
    targetInput === "" ||
    !Number.isInteger(Number(targetInput)) ||
    Number(targetInput) < 1 ||
    Number(targetInput) > 100;
  function remove(c: Course) {
    const index = courses.findIndex((v) => v.id === c.id);
    setPlanner((v) => ({
      ...v,
      courses: v.courses.filter((x) => x.id !== c.id),
    }));
    setDeleted((d) => [...d, { course: c, index }]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDeleted([]), 6000);
  }
  function undo() {
    const last = deleted[deleted.length - 1];
    if (!last) return;
    setPlanner((v) => {
      const list = [...v.courses];
      list.splice(Math.min(last.index, list.length), 0, last.course);
      return { ...v, courses: list };
    });
    setDeleted((d) => d.slice(0, -1));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDeleted([]), 6000);
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <header className="nav">
          <Link className="brand" href="/" aria-label="Bunk Planner home">
            bunk<span className="brand-muted">planner</span>
          </Link>
          <div className="nav-right">
            <span className="local-badge">
              <span /> Saved on this device
            </span>
          </div>
        </header>
        <main>
          <section className="hero">
            <div>
              <h1>
                Make room for <span>life.</span>
              </h1>
              <p>Know where you stand. Plan when you don’t have to.</p>
            </div>
            <button className="primary" onClick={() => setEditing(null)}>
              <Plus size={18} aria-hidden="true" /> Add course
            </button>
          </section>
          <section className="summary-grid" aria-label="Attendance overview">
            <div className="summary primary-summary">
              <div className="summary-label">
                <span>Overall attendance</span>
              </div>
              <div className="summary-number">
                {overall === null ? "n/a" : overall.toFixed(1)}
                <span>%</span>
              </div>
              <p>
                {attended} attended <span> / </span> {total} classes held
              </p>
              <div className="mini-progress">
                <div style={{ width: `${overall ?? 0}%` }} />
              </div>
            </div>
            <div className="summary">
              <div className="summary-label">
                <span>Below target</span>
              </div>
              <div className="summary-number">
                {String(danger.length).padStart(2, "0")}
                <span className="metric-unit">
                  {danger.length === 1 ? "course" : "courses"}
                </span>
              </div>
              <p>
                {danger.length
                  ? "Attend more classes to get back to target."
                  : "Every course is at or above target."}
              </p>
            </div>
            <div className="summary">
              <div className="summary-label">
                <span>Closest to the line</span>
              </div>
              <div className="risk-name">{risk?.name ?? "A clean slate"}</div>
              <p>
                {risk
                  ? `${((risk.attended / risk.total) * 100).toFixed(1)}% attendance · ${risk.target ?? planner.target}% target`
                  : "Add a course to see where you stand."}
              </p>
              <span className="small-note">
                {risk
                  ? "Smallest margin to target"
                  : "Nothing to compare yet"}
              </span>
            </div>
          </section>
          <section className="courses-section">
            <div className="section-heading">
              <div>
                <h2>
                  Your courses{" "}
                  <span>{String(courses.length).padStart(2, "0")}</span>
                </h2>
                  </div>
              <label className="global-target">
                Global target{" "}
                <div>
                  <input
                    aria-label="Global attendance target"
                    aria-describedby="global-target-help"
                    aria-invalid={targetError}
                    type="number"
                    min="1"
                    max="100"
                    value={targetInput}
                    onChange={(e) => {
                      const value = e.target.value;
                      setTargetInput(value);
                      const n = Number(value);
                      if (value !== "" && Number.isInteger(n) && n >= 1 && n <= 100)
                        setPlanner((v) => ({ ...v, target: n }));
                    }}
                  />
                  <span>%</span>
                </div>
                <span id="global-target-help" className="sr-only">
                  Choose a whole percentage between 1 and 100.
                </span>
              </label>
            </div>
            {targetError && (
              <p className="global-target-error" role="alert">
                Enter a whole target from 1–100%. Your saved target is still {planner.target}%.
              </p>
            )}
            <div className="filter-bar">
              <div className="filters">
                {["All courses", "Below target"].map((f) => (
                  <button
                    key={f}
                    className={filter === f ? "active" : ""}
                    onClick={() => setFilter(f)}
                  >
                    {f}
                    {f === "Below target" && danger.length > 0 && (
                      <span>{danger.length}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            {courses.length === 0 ? (
              <div className="empty">
                <span className="empty-icon">
                  <BookOpen size={26} aria-hidden="true" />
                </span>
                <h3>No courses yet</h3>
                <p>
                  Add a course with your attended and total classes to see how
                  many you can still miss.
                </p>
                <button className="primary" onClick={() => setEditing(null)}>
                  Add your first course
                </button>
                <span className="empty-footnote">
                  Everything stays in this browser. No account needed.
                </span>
              </div>
            ) : (
              <div className="course-grid">
                {(filter === "All courses" ? courses : danger).map((c, i) => (
                  <CourseCard
                    key={c.id}
                    course={c}
                    target={planner.target}
                    index={i}
                    onEdit={() => setEditing(c)}
                    onDelete={() => remove(c)}
                  />
                ))}
                {filter === "All courses" ? (
                  <button className="add-card" onClick={() => setEditing(null)}>
                    <span>
                      <Plus size={24} aria-hidden="true" />
                    </span>
                    <strong>Add a course</strong>
                    <p>Track another subject.</p>
                  </button>
                ) : (
                  danger.length === 0 && (
                    <div className="filter-empty">
                      <Check size={24} aria-hidden="true" />
                      <h3>Nothing below target</h3>
                      <p>Every course is at or above its target.</p>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
          <aside className="bottom-note">
            <p>
              <strong>Check your institution’s rules</strong>
              These numbers are a guide. Your institution’s attendance policy
              decides what counts.
            </p>
          </aside>
        </main>
        <footer>
          <span>bunk planner</span>
          <span>Your data is saved only in this browser.</span>
        </footer>
        {editing !== undefined && (
          <CourseForm
            course={editing ?? undefined}
            target={planner.target}
            onClose={() => setEditing(undefined)}
            onSave={(c) => {
              setPlanner((v) => ({
                ...v,
                courses: v.courses.some((x) => x.id === c.id)
                  ? v.courses.map((x) => (x.id === c.id ? c : x))
                  : [...v.courses, c],
              }));
              setEditing(undefined);
            }}
          />
        )}
        {deleted.length > 0 && (
          <div className="toast" role="status">
            <Check size={16} aria-hidden="true" />
            <span>
              {deleted.length > 1
                ? `${deleted.length} courses removed`
                : "Course removed"}
            </span>
            <button onClick={undo}>Undo</button>
            <button
              className="icon-btn"
              aria-label="Dismiss notification"
              onClick={() => setDeleted([])}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        {storageError && (
          <div className="storage-error" role="alert">
            Your browser couldn’t save changes. Keep this tab open to retain
            your planner.
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
