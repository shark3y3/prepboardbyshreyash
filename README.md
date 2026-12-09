# Prepboard

Prepboard is a local-first placement preparation portal for engineering students. All study content is bundled as static TypeScript data, and profile and progress data stays in browser storage. There is no backend, account service, or mock server.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Setup

```bash
npm install
npm run dev
```

The first visit opens the profile setup dialog. Your information and progress are saved in local storage on this device. The app can be used without creating an account.

## Scripts

| Command              | Purpose                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| `npm run dev`        | Start the Vite development server                                        |
| `npm run build`      | Run strict TypeScript checks and create the production bundle in `dist/` |
| `npm run preview`    | Serve the production bundle locally                                      |
| `npm run lint`       | Run ESLint                                                               |
| `npm run format`     | Format project files with Prettier                                       |
| `npm test`           | Run Vitest unit tests                                                    |
| `npm run test:watch` | Run Vitest in watch mode                                                 |

## Structure

```text
public/
  favicon.svg
  sw.js
src/
  components/       Shared shell, accessible UI primitives
  data/             Static problem, company, quiz, checklist, and graph content
  lib/              Dates, metrics, topic strength, motion, URL filters, storage
  pages/            Lazy-loaded route screens
  store/            Versioned Zustand persistent state
  test/             Vitest setup
  App.tsx            Lazy route table and route error boundary
  main.tsx           React entry point and offline worker registration
  styles.css         Theme tokens, responsive styles, print rules
  types.ts           Shared strict TypeScript data models
```

## Data and persistence

- Content in `src/data/` is imported directly into the browser bundle. The dataset includes 150 DSA problems, 12 company guides with 15 prompts per company, six 15-question tests, ten interview experiences, and a resume checklist.
- `src/store/usePrepStore.ts` persists profile, theme, statuses, topic practice timestamps, notes, bookmarks, activity, tasks, quiz attempts/sessions, and resume checks under `prepboard-storage`.
- The persisted schema is versioned (`version: 2`) and includes a migration function for future schema changes. The storage adapter catches malformed JSON and falls back to in-memory storage if browser storage is disabled.
- `/constellation` shows the 12 DSA topics and their prerequisites. Topic strength is weighted from solved difficulty (60%), matching mock-test accuracy (25%), and practice recency (15%); topic practice timestamps are stored with local progress.
- Settings can export or import a JSON progress snapshot. Data is not transmitted to a server.
- Settings and progress empty states can load a realistic demo: 66 solved problems spread over four weeks, three scored mock tests, a nine-day streak, and planner tasks. Clear demo data removes those generated records and restores any problem statuses that were already present.
- `public/sw.js` caches the application shell and same-origin assets after first load for offline use. The Google Fonts stylesheet has local system-font fallbacks when offline.

## Design tokens

The light and dark palettes are CSS custom properties in `src/styles.css`. Use semantic tokens such as `--surface`, `--border`, `--text`, `--muted`, `--accent`, and the difficulty tokens rather than literal colors in components. The app supports light, dark, and operating-system theme preferences.

Typography uses Inter for UI, Source Serif 4 for page headings, and JetBrains Mono for scores and numeric data. Motion uses shared tokens in `src/lib/motion.ts`; the Settings page can follow the system reduced-motion preference or explicitly enable or disable movement. Print styles hide navigation and produce a printable progress summary.

Lenis smooth scrolling is enabled only for desktop fine-pointer devices. It is disabled for reduced motion and mock-test runs, paused while modal dialogs are open, and route scroll positions are restored when navigating back.

## Deploy to Vercel

1. Push this repository to a Git provider and import it into Vercel, or use `vercel` from the project directory.
2. Keep the framework preset as **Vite**. The build command is `npm run build`; the output directory is `dist`.
3. `vercel.json` rewrites application routes to the SPA entry point.
4. Deploy. Open the production URL once while online to cache the application shell and assets for offline use.

For static hosting other than Vercel, serve `dist/` and configure unknown paths to fall back to `index.html`.

## Validation checklist

```bash
npm run lint
npm test
npm run build
```

At 360px, 768px, and 1280px, check the Dashboard, DSA filters and notes, company comparison, test runner/result review, Analytics, Planner rescheduling, Experiences, Resume checklist, Settings import/export, and `/design-system`. Switch among light, dark, and system themes; verify keyboard focus, the `Ctrl/Cmd+K` command palette, reduced motion both on and off, and the system-preference reset.
