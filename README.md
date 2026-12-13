# Bunk Planner

An attendance planner for students. Enter the classes you attended and the classes held for each course, and Bunk Planner shows how many you can still miss and stay above your target.

**Live site:** https://bunk-planner-seven.vercel.app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="The Bunk Planner dashboard with three courses: an overall attendance figure, a summary band, and a card per course showing its status and how many classes can still be missed." width="900">
</picture>

There are no accounts and no backend. Your courses are saved in your browser's `localStorage` and never leave your device. Clearing site data removes them.

## What it does

- Tracks any number of courses, each with an optional course code, attended and held counts, and an optional count of classes remaining.
- Shows, per course, how many classes you can miss, or how many you must attend in a row to get back to target.
- Compares end-of-semester outcomes when you know the classes remaining: a perfect finish, missing exactly your limit, and one past it.
- Lets you try a what-if (attend or miss some more classes) without changing your saved numbers.
- Supports a global target with a per-course override.
- Lets you edit or delete a course, with a six-second undo that stacks when you delete several.
- Follows your system light or dark theme and respects reduced-motion settings.

The numbers are a guide. Your institution's attendance policy decides what counts.

## Run it locally

You need Node.js 20.9 or newer and npm.

```sh
npm ci
npm run dev
```

Then open http://localhost:3000.

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the development server       |
| `npm run build`     | Create a production build          |
| `npm start`         | Serve the production build         |
| `npm test`          | Run the test suite (Vitest)        |
| `npm run lint`      | Lint with ESLint                   |
| `npm run typecheck` | Type-check with TypeScript         |

## How the numbers are calculated

All calculations live in [`lib/attendance.ts`](lib/attendance.ts) as pure functions. With `a` attended, `t` held and a target of `P` percent (a whole number), a course is passing when `100a >= P·t`. The check never uses rounded percentages.

- **Classes you can miss** (while passing): `floor((100a − P·t) / P)`.
- **Classes to attend in a row** (when below target): `ceil((P·t − 100a) / (100 − P))`. A 100% target is unreachable after any absence.
- **With `r` classes remaining**, the most you can miss is `floor((100(a+r) − P(t+r)) / 100)`, limited to between 0 and `r`. If attending every remaining class still falls short, the card shows the best final percentage you can reach.
- **Status:** "On track" means you can miss more than two classes in a row, "Close to the limit" means zero to two, and "Below target" means you are under your target. With no classes held yet, the status is "Close to the limit".
- Counts must be whole numbers from 0 to 1,000,000, and attended cannot exceed held. A course with no held classes shows no percentage.

The dashboard weights overall attendance by classes held. "Closest to the line" is the course with the smallest margin over its own target.

## Tech

- [Next.js](https://nextjs.org) (App Router) and React 19, with strict TypeScript
- Tailwind CSS 4 for the base layer, with hand-written CSS for the design
- Geist and Newsreader fonts, served locally
- Vitest and Testing Library for tests

## Project layout

```
app/                 Layout, page and global styles
components/          Dashboard, course card and course form
lib/attendance.ts    Calculation and validation rules
lib/storage.ts       Loading and saving to localStorage
docs/                Screenshots used in this README
```

## Contributing

Issues and pull requests are welcome. Please run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before opening a pull request. They also run in CI.

## License

[MIT](LICENSE)
