"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  TriangleAlert,
  Minus,
  Plus,
  Pencil,
  Trash2,
  FlaskConical,
  ChevronDown,
} from "lucide-react";
import { calculate, semesterScenarios, simulate } from "@/lib/attendance";
import type { Course } from "@/lib/storage";
const fmt = (n: number | null) => (n === null ? "n/a" : n.toFixed(1) + "%");
export default function CourseCard({
  course,
  target,
  index,
  onEdit,
  onDelete,
}: {
  course: Course;
  target: number;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false),
    [attend, setAttend] = useState(0),
    [miss, setMiss] = useState(0);
  const reduced = useReducedMotion();
  const p = course.target ?? target;
  const result = calculate({ ...course, target: p });
  const scenarios = semesterScenarios({ ...course, target: p });
  if (!result) return null;
  const count =
    course.remaining !== undefined
      ? result.maxMiss
      : result.passing
        ? result.canMiss
        : result.mustAttend;
  const headline =
    course.remaining !== undefined && !result.reachable
      ? "Target out of reach"
      : !result.passing && course.remaining === undefined
        ? count === null
          ? "A fresh start needed"
          : `Attend ${count} more ${count === 1 ? "class" : "classes"}`
        : `You can miss ${count} ${course.remaining !== undefined ? "of " + course.remaining : "more"} ${count === 1 ? "class" : "classes"}`;
  return (
    <motion.article
      className="course-card"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: Math.min(index, 5) * 0.04 }}
    >
      <div className="card-top">
        <div className="card-actions">
          <button
            className="icon-btn"
            aria-label={`Edit ${course.name}`}
            onClick={onEdit}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            className="icon-btn"
            aria-label={`Delete ${course.name}`}
            onClick={onDelete}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <h3>{course.name}</h3>
      {course.code && <p className="course-code">{course.code}</p>}
      <div className="attendance-row">
        <div className="percentage">
          {result.percent === null ? "n/a" : result.percent.toFixed(1)}
          <span>%</span>
        </div>
        <span className={`status ${result.status.toLowerCase()}`}>
          {result.status === "Safe" ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <TriangleAlert size={14} aria-hidden="true" />
          )}{" "}
          {result.status}
        </span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label={`${course.name} attendance, target ${p}%`}
        aria-valuenow={result.percent ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className={result.status.toLowerCase()}
          initial={{ width: 0 }}
          animate={{ width: `${result.percent ?? 0}%` }}
          transition={{ duration: reduced ? 0 : 0.8 }}
        />
        <i style={{ left: `${Math.min(p, 99.5)}%` }} />
      </div>
      <div className="progress-labels">
        <span>
          Attended {course.attended} / {course.total}
        </span>
        <span>Target {p}%</span>
      </div>
      <div className="card-headline">
        <span className="eyebrow">
          {!result.reachable
            ? "Your target"
            : !result.passing && course.remaining === undefined
              ? "To get back on track"
              : "Room to miss"}
        </span>
        <h4>
          {headline}
        </h4>
        <p>
          {!result.reachable
            ? `Even with perfect attendance, your best final result is ${fmt(result.bestFinal)}.`
            : result.mustAttend === null
              ? "Past absences make a 100% target unreachable."
              : course.remaining !== undefined
                ? "Before the semester ends, at your current target."
                : result.passing
                  ? "And still stay on the right side of your target."
                  : "Attend them in a row to get back to your target."}
        </p>
      </div>
      {course.remaining !== undefined && (
        <div className="comparison" aria-label="End-of-semester comparisons">
          {scenarios?.map((scenario, i) => (
            <div key={`${scenario.missed}-${i}`}>
              <span>
                {i === 0
                  ? "Perfect finish"
                  : i === 1
                    ? "At your limit"
                    : "One past limit"}
              </span>
              <strong>{fmt(scenario.percent)}</strong>
              <small>
                Miss {scenario.missed}
                {!scenario.withinRemaining ? " · unavailable" : ""}
              </small>
            </div>
          ))}
        </div>
      )}
      <button
        className="what-if-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <FlaskConical size={16} aria-hidden="true" /> Try a what-if
        </span>
        <ChevronDown
          aria-hidden="true"
          size={16}
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        />
      </button>
      {open && (
        <div className="what-if">
          {[
            { label: "Attend", n: attend, set: setAttend },
            { label: "Miss", n: miss, set: setMiss },
          ].map((s) => (
            <div className="stepper-row" key={s.label}>
              <span>{s.label} more</span>
              <div className="stepper">
                <button
                  aria-label={`${s.label} fewer`}
                  disabled={s.n === 0}
                  onClick={() => s.set(Math.max(0, s.n - 1))}
                >
                  <Minus size={14} aria-hidden="true" />
                </button>
                <output>{s.n}</output>
                <button
                  aria-label={`${s.label} more`}
                  disabled={s.n >= 1000000}
                  onClick={() => s.set(s.n + 1)}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
          <div className="simulation" aria-live="polite">
            Your new attendance{" "}
            <strong>
              {fmt(simulate({ ...course, target: p }, attend, miss))}
            </strong>
          </div>
          <button
            className="text-btn"
            onClick={() => {
              setAttend(0);
              setMiss(0);
            }}
          >
            Reset simulation
          </button>
        </div>
      )}
    </motion.article>
  );
}
