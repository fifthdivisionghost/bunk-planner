"use client";
import { useEffect, useRef, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import type { Course } from "@/lib/storage";
import { validate, validCode, MAX_CODE_LENGTH } from "@/lib/attendance";
export default function CourseForm({
  course,
  target,
  onSave,
  onClose,
}: {
  course?: Course;
  target: number;
  onSave: (c: Course) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string[]>([]);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const remaining = String(data.get("remaining"));
    const custom = String(data.get("target"));
    const c: Course = {
      id: course?.id ?? crypto.randomUUID(),
      name: String(data.get("name")).trim(),
      code: String(data.get("code")).trim().toUpperCase() || undefined,
      attended: Number(data.get("attended")),
      total: Number(data.get("total")),
      remaining: remaining === "" ? undefined : Number(remaining),
      target: custom === "" ? undefined : Number(custom),
    };
    const errors = validate({ ...c, target: c.target ?? target });
    if (!validCode(c.code))
      errors.push(`Course code must be ${MAX_CODE_LENGTH} characters or fewer.`);
    if (!c.name) errors.push("Give your course a name.");
    setError(errors);
    if (!errors.length) onSave(c);
  }
  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="form-title"
    >
      <form onSubmit={submit}>
        <div className="form-heading">
          <div>
            <p className="eyebrow">YOUR SEMESTER, YOUR WAY</p>
            <h2 id="form-title">{course ? "Edit course" : "A new course."}</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <label>
          Course name
          <input
            name="name"
            placeholder="e.g. Design thinking"
            defaultValue={course?.name}
            required
            maxLength={80}
            autoFocus
          />
        </label>
        <label>
          Course code <span>Optional</span>
          <input
            name="code"
            placeholder="e.g. ZAICS01"
            defaultValue={course?.code}
            maxLength={MAX_CODE_LENGTH}
            autoCapitalize="characters"
          />
        </label>
        <div className="form-row">
          <label>
            Classes attended
            <input
              name="attended"
              type="number"
              min="0"
              max="1000000"
              step="1"
              required
              defaultValue={course?.attended ?? 0}
            />
          </label>
          <label>
            Total classes held
            <input
              name="total"
              type="number"
              min="0"
              max="1000000"
              step="1"
              required
              defaultValue={course?.total ?? 0}
            />
          </label>
        </div>
        <label>
          Classes remaining <span>Optional</span>
          <input
            name="remaining"
            type="number"
            min="0"
            max="1000000"
            step="1"
            placeholder="If you know your semester schedule"
            defaultValue={course?.remaining}
          />
        </label>
        <label>
          Attendance target <span>Optional override</span>
          <div className="input-wrap">
            <input
              name="target"
              type="number"
              min="1"
              max="100"
              step="1"
              placeholder={String(target)}
              defaultValue={course?.target}
            />
            <span>%</span>
          </div>
        </label>
        <p className="form-hint">
          Leave the target empty to follow your global {target}% goal.
        </p>
        {error.length > 0 && (
          <div className="error" role="alert">
            {error.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </div>
        )}
        <button className="primary full" type="submit">
          {course ? "Save changes" : "Add course"}
          <ArrowUpRight size={18} />
        </button>
      </form>
    </dialog>
  );
}
