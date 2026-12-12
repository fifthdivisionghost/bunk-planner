# Bunk Planner

A private, mobile-first attendance planner built with Next.js App Router, strict TypeScript, Tailwind CSS, Framer Motion, and Lucide. No accounts or backend. Data stays in this browser under the versioned `bunk-planner:v1` localStorage key; storage failures are reported without crashing.

## Run

Use Node.js 20.9+ (validated with Node 24) and npm:

```sh
npm ci
npm run dev
```

Validation: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. Start a production build with `npm start`.

## Calculations

All calculations live in `lib/attendance.ts`. Target `P` is an integer percent, so passing uses `100a >= Pt` without rounded percentages. Counts are validated non-negative integers up to 1,000,000, with `a <= t`. Zero held classes display no percentage.

- Consecutive misses allowed: `floor((100a - Pt) / P)` when passing.
- Consecutive attendance needed: `ceil((Pt - 100a) / (100 - P))` when below target. A 100% target is unreachable after an absence.
- With `r` remaining: `floor((100(a+r) - P(t+r)) / 100)`, clamped to `[0,r]`. If attending all remaining classes still falls short, show the best achievable final percentage.
- Safe means more than two consecutive misses available; Borderline means zero to two; Danger means below target. At zero held classes the status is Borderline until attendance exists.
- What-if simulations add attended and missed classes to the held total without altering saved counts. Semester comparisons mark scenarios beyond the remaining count unavailable.

The dashboard weights overall attendance by held classes. Most at-risk means the smallest percentage-point margin relative to each course’s effective target. Per-course targets override the global default; blank targets inherit it. Course form input is isolated from persistence so future imports can prefill the same form.

Courses can include an optional course code, making it easy to match a school portal's subject records. They can be edited or deleted with a six-second undo. Native dialogs support keyboard focus trapping and Escape. Animations respect reduced-motion preferences. Clearing browser storage removes your planner.
