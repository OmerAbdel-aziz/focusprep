# FocusPrep

A local-first interview prep workspace built around one constraint: **two pillars on the board at once — one technical and one non-technical.**

**Live:** [focusprep.vercel.app](https://focusprep.vercel.app)

Every focus block is attached to a type-aware item (course module, coding drill, system design topic, STAR story, or project milestone) and rolls up into a four-stage roadmap and a time-balance view. No account, no server, no sync — just real hours in your browser.

## What is in V1

- **Two focus slots, hard limit.** Only one technical and one non-technical pillar can hold a slot. Swap at any time without losing minutes, checkmarks, or review flags.
- **Type-aware items.** Courses have modules and resources; drills have difficulty, pattern, source, and a Needs Review flag; system design topics track diagrams, mocks, and tradeoffs; behavioral items have STAR prompts and outlines; projects have milestones, acceptance criteria, and demo readiness.
- **A Pomodoro dock.** 25/5, 50/10, or custom presets. Start, pause, finish early, and log the actual elapsed minutes. Active sessions survive a refresh because `startedAt` and the running segment are persisted.
- **Full-screen timer.** On by default: starting a block or break opens an edge-to-edge timer with a huge countdown, pause/resume, finish & log, post-session confidence, and break/new-block prompts. `Esc` leaves full screen while the clock keeps running. Turn it off in **Settings → Focus defaults**, or open it manually from the expand button in the dock.
- **Post-session confidence.** Mark a block Solid or Needs Review; a Needs Review tag on a drill sets the item's review flag.
- **Roadmap.** Four stages from Foundations to Capstone, each pillar's hours and completion, and one-click swapping into the active slots.
- **Balance analytics.** Technical vs. non-technical time, lane completion, hours by pillar, a weekly rhythm strip, pacing nudges against a deadline, and recent blocks.
- **Local-first data.** Everything lives in `localStorage`; JSON export/import and a template reset live in Settings. Theme and view also persist.
- **Keyboard support.** `Space` starts/pauses, `1` / `2` jump to the focus slots, `Esc` closes dialogs or leaves the full-screen timer.

The starter template is the "Systems & Autonomy Prep" roadmap from the PRD: C fundamentals, memory management, C++ data structures, LeetCode drills, C++ practicals, system design, behavioral rounds, and a capstone. The default deadline is set 21 days after first launch; change it in Settings.

## Stack

- Vite 8 + React 19 + TypeScript
- Tailwind CSS v4 (tokens in `src/index.css`)
- Inter Variable + JetBrains Mono, bundled with `@fontsource-variable`
- lucide-react icons
- No backend, no runtime environment variables

## Run locally

```bash
npm install
npm run dev
```

```bash
npm run build     # typecheck + production build
npm run preview   # preview the production build
```

## Local-first storage

| Key | Contents |
| --- | --- |
| `focusprep.state.v1` | Settings, active focus, pillars, items, sessions |
| `focusprep.timer.v1` | Active/paused timer and attached item |
| `focusprep.view.v1` | Last view when no `#focus` / `#roadmap` hash is present |

The app reads state on boot, writes on every meaningful change, and validates/normalizes JSON before accepting an import. Clearing browser storage or using **Reset to template** is the only way to lose data; export a JSON copy first if the history matters.

Because it is static and client-only, local-first behavior is identical on a local dev server and on Vercel: the deployed site reads and writes only the visitor's browser storage. There is no shared database and no request that can fail.

## Deploy

The repo includes `vercel.json` for a static Vite deployment.

```bash
vercel --prod
```

If you prefer the dashboard: import the repo, keep the **Vite** framework preset, build command `npm run build`, output directory `dist`.

View state is carried in the URL hash (`#focus`, `#roadmap`), so either view can be linked directly without server rewrites.

## Project map

```
src/
  App.tsx                  shell, overlays, global shortcuts
  types.ts                 domain model
  data/seed.ts             starter workspace + default settings
  lib/domain.ts            presets, stats, pacing, item factories
  lib/storage.ts           localStorage load/save + import validation
  lib/format.ts            minutes, hours, clock, plurals
  lib/date.ts              deadline and week helpers
  store/store.tsx          state reducer, timer engine, persistence, toasts
  components/              shell, focus slots, item editor, dock, roadmap,
                           analytics, swap/add/settings flows
```

### Notes for the next iteration

- The "local-first" guarantee is per browser profile. Cross-device sync is deliberately out of V1 (the PRD reserves it for V2).
- Export before clearing site data or switching browsers. The JSON is the portable backup.
- The design direction is documented in `.taste-skill/direction.json` (ignored by git and Vercel).
