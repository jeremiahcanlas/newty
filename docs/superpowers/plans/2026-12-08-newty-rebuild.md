# newty Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the newty Pomodoro timer as a Vite + React + Tailwind PWA with the "Night shift" ring design, tasks, stats with sample data, settings, and an on-time generated chime, published at `github.com/jeremiahcanlas/newty` and hosted on Netlify.

**Architecture:** Timer, stats and date rules are pure TypeScript functions with unit tests. Small Zustand stores (settings, tasks, stats, timer, sample) hold the state, persist it to versioned localStorage keys, validate what they load, and stay in sync across tabs. A session engine hook schedules the end of each session on the Web Audio clock, with a page-timer fallback, and finishes sessions through one idempotent `completeSessionIfDue` function. React components read only the slices they need.

**Tech Stack:** Vite 8, React 19, TypeScript (strict), Tailwind CSS 4 (`@tailwindcss/vite`), Zustand 5, Vitest 5 + jsdom + Testing Library, `vite-plugin-pwa` 2, `@fontsource-variable/lexend`, Netlify, GitHub Actions via `jeremiahcanlas/dependency-watch`.

**Spec:** `docs/superpowers/specs/2026-12-08-newty-rebuild-design.md`. Mockups: `docs/superpowers/mockups/`.

## Global Constraints

- Project folder: `~/Desktop/Coding/newty-v2`. Repo: `jeremiahcanlas/newty` (public). The old repo becomes `jeremiahcanlas/newty-legacy`, contents untouched.
- Node 24 (`.nvmrc` contains `24`). Scripts `lint`, `typecheck`, `test`, `build` must exist and pass before every commit.
- TypeScript: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`. No `any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error` or non-null `!`. Use `import type` for type-only imports. Import React types (`ReactNode`, `KeyboardEvent`) by name, not via `React.`.
- No eslint-disable comments for React rules, no `suppressHydrationWarning`, no `console.log`, no commented-out code, no unused files or dependencies.
- Typed lookup tables (`Record<Key, Value>`) instead of switch statements that map strings to values. Named constants instead of magic numbers and repeated strings, defined next to their use.
- All user-facing copy lives in `src/content/copy.ts`; sample data lives in `src/content/sample.ts`. Components never hardcode copy.
- Colors, fonts and animations go through the Tailwind theme tokens in `src/index.css`; no hex values in components except inside `src/index.css` and the PWA manifest.
- Voice: lowercase for the brand and main controls (`focus`, `take a break`, `pause`, `resume`, `reset`, `skip`, `tasks`, `stats`, `settings`, `close`); sentence case for settings labels and stats sentences, exactly as in `docs/superpowers/mockups/stats-settings.html`.
- Visible focus ring on every interactive element: 2px outline in the focus accent with 2px offset (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`).
- `prefers-reduced-motion: reduce` disables the pulse and the panel glide.
- Commit messages: plain imperative subject, no `Co-Authored-By` trailer and no other Claude attribution (owner's rule).
- **Visual check** (UI tasks): run `npm run dev`, then `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=<w>,<h> --virtual-time-budget=3000 --screenshot=<scratchpad>/<name>.png http://localhost:5173`, read the PNG and compare it with the named mockup. Fix spacing or color drift before committing. Use 1280,800 for desktop and 390,844 for phone.

## Review Focus

1. **Two tabs open at once:** a finished session is recorded once, and both tabs show the same state. Tests: Task 5 (storage event rehydrates stores) and Task 6 (second completion with the same `sessionId` is a no-op).
2. **Laptop sleeps or tab sits in the background past the end:** the session completes exactly once when any of the three signals arrives (audio marker, fallback timeout, `visibilitychange`). Test: Task 6.
3. **Corrupt, hand-edited or older-version saved data:** the app loads with defaults instead of crashing, and sample data never reappears once removed. Tests: Task 5.
4. **Midnight and daylight-saving changes:** day keys, the streak and the 7-day chart use calendar dates, not 24-hour subtraction. Tests run with `TZ=America/New_York` and cross 2026-03-08 (US DST start). Test: Task 4.
5. **Notifications unsupported or blocked:** the toggle can't break anything; it shows a hint instead. Tests: Task 6 (helper) and Task 12 (settings UI).

---

### Task 1: Scaffold, tooling and theme tokens

**Files:**
- Create: the Vite `react-ts` template files, `.nvmrc`, `src/index.css`, `src/test/setup.ts`, `src/App.test.tsx`, `CLAUDE.md`
- Modify: `package.json`, `vite.config.ts`, `tsconfig.app.json`, `eslint.config.js`, `.gitignore`, `index.html`, `src/main.tsx`, `src/App.tsx`
- Delete: template demo files (`src/App.css`, `src/assets/react.svg`, `public/vite.svg`)

**Interfaces:**
- Produces: Tailwind color tokens usable as classes `bg-bg`, `bg-panel`, `text-ink`, `text-wordmark`, `text-text`, `text-muted`, `border-line`, `stroke-track`, `stroke-tick`, `stroke-tick-major`, `text-focus`/`stroke-focus`/`fill-focus`, `stroke-break`/`fill-break`, `fill-chart`, plus `--color-glow` for the radial background; font token `font-sans` = Lexend; animation token `animate-breathe`. Theme switches by toggling the `dark` class on `<html>`.

- [ ] **Step 1: Scaffold into a scratch folder and copy in.** The project folder already holds `docs/`, so run `npm create vite@latest <scratchpad>/newty-scaffold -- --template react-ts` (answer "No" if asked to install or start), then copy its contents into `~/Desktop/Coding/newty-v2` without overwriting `docs/`. Run `npm install`.
- [ ] **Step 2: Add dependencies.** `npm i zustand @fontsource-variable/lexend` and `npm i -D tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom vite-plugin-pwa`.
- [ ] **Step 3: Configure TypeScript, lint and scripts.**
  - `tsconfig.app.json`: make sure `strict`, `noUnusedLocals`, `noUnusedParameters` and `noImplicitReturns` are all `true`, and add `"types": ["vitest/globals", "@testing-library/jest-dom"]`.
  - `eslint.config.js`: switch the typescript-eslint preset to `tseslint.configs.strict`, which forbids `any` and non-null assertions; keep the template's react-hooks and react-refresh rules.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"`, `"typecheck": "tsc -b"`, `"lint": "eslint ."`, `"test": "TZ=America/New_York vitest run"`, `"test:watch": "TZ=America/New_York vitest"`, `"preview": "vite preview"`.
  - `.nvmrc`: `24`.
  - `.gitignore`: add `AGENTS.md`, `.superpowers/` and `.netlify/`.
- [ ] **Step 4: Configure Vite and Vitest.** `vite.config.ts` starts with `/// <reference types="vitest/config" />`, adds `tailwindcss()` and `react()` to `plugins`, and sets `test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'] }`. `src/test/setup.ts` imports `@testing-library/jest-dom/vitest`, and in `afterEach` clears `localStorage` and calls `cleanup()`.
- [ ] **Step 5: Write `src/index.css`.** Start with `@import "tailwindcss";` and `@custom-variant dark (&:where(.dark, .dark *));`. Map each token through `@theme inline` to a CSS variable. Set the light values on `:root` and the dark values on `.dark`, exactly as in the spec's color table:

  | token | light | dark |
  |---|---|---|
  | bg | `#f2f1f8` | `#161b33` |
  | glow | `#ffffff` | `#2b2550` |
  | panel | `#ffffff` | `#1c2140` |
  | ink | `#1e2347` | `#f7c2e6` |
  | wordmark | `#c2508a` | `#f7c2e6` |
  | text | `#1e2347` | `#d9dbef` |
  | muted | `#5d6288` | `#8a8fb5` |
  | line | `#b9bbd3` | `#4a4f78` |
  | track | `#e4e3ef` | `#262b4f` |
  | tick | `#d3d4e4` | `#3a3f68` |
  | tick-major | `#7d84a6` | `#8a8fb5` |
  | focus | `#d9649f` | `#f7c2e6` |
  | break | `#2f7fa8` | `#bfe3f5` |
  | chart | `#cf5895` | `#db74b4` |

  Also define:
  - `--font-sans: 'Lexend Variable', system-ui, sans-serif;`
  - `--animate-breathe: breathe 6s ease-in-out infinite;`, with `@keyframes breathe` going from `filter: drop-shadow(0 0 1px <focus 70%>)` and opacity 0.82 at 0% and 100%, to `drop-shadow(0 0 7px <focus 75%>)` and opacity 1 at 50%. Use `color-mix()` on the current accent so the glow follows focus or break.
  - The body background: `radial-gradient(circle at 50% 40%, var(--color-glow) 0%, var(--color-bg) 62%)`.
- [ ] **Step 6: Write the failing smoke test** `src/App.test.tsx`: `render(<App />)` and `expect(screen.getByText('newty')).toBeInTheDocument()`.
- [ ] **Step 7: Run `npm test`.** Expected: FAIL, because the template App renders "Vite + React".
- [ ] **Step 8: Replace the template App.** `src/App.tsx` returns `<main className="min-h-dvh font-sans text-text"><h1 className="text-wordmark font-extralight">newty</h1></main>`. `src/main.tsx` imports `@fontsource-variable/lexend` and `./index.css`. In `index.html`, set `<title>newty</title>` and `<html lang="en">`.
- [ ] **Step 9: Verify.** Run `npm test && npm run lint && npm run typecheck && npm run build`. Expected: all pass.
- [ ] **Step 10: Write the `CLAUDE.md` skeleton.** Sections: Stack, Scripts, Conventions (copy in `src/content`, tokens in `src/index.css`, pure rules in `src/timer` and `src/stats`, stores in `src/store`), Testing (`TZ=America/New_York`). Later tasks add to it.
- [ ] **Step 11: Commit.** `git init -b main`, `git add -A`, `git commit -m "Scaffold newty with Vite, React, Tailwind and Vitest"`. This commit includes `docs/`.

### Task 2: GitHub repos, checks and Netlify site

**Files:**
- Create: `.github/dependabot.yml`, `.github/workflows/pr-checks.yml`, `netlify.toml`

These steps act on the owner's GitHub and Netlify accounts. The owner approved them in the spec. Run them in order and stop on any error.

- [ ] **Step 1: Rename the legacy repo.** `gh repo rename newty-legacy --repo jeremiahcanlas/newty --yes`, then `git -C ~/Desktop/Coding/newty remote set-url origin https://github.com/jeremiahcanlas/newty-legacy.git`. Verify: `gh repo view jeremiahcanlas/newty-legacy --json name` prints `newty-legacy`, and `curl -s -o /dev/null -w "%{http_code}" https://newty.vercel.app` prints `200`.
- [ ] **Step 2: Add the dependency-watch files.** Fetch `examples/dependabot.yml` and `examples/pr-checks.yml` from `jeremiahcanlas/dependency-watch` with `gh api repos/jeremiahcanlas/dependency-watch/contents/examples/<file> --jq .content | base64 -d`. In `pr-checks.yml`, pass `with: scripts: lint typecheck test build`. In `dependabot.yml`, keep the `@types/node` ignore rule only if `@types/node` is in `devDependencies`.
- [ ] **Step 3: Add `netlify.toml`.** `[build]` with `command = "npm run build"` and `publish = "dist"`. Netlify reads `.nvmrc` for the Node version.
- [ ] **Step 4: Commit and create the repo.** Commit: `git commit -m "Add Dependabot, PR checks and Netlify config"`. Then `gh repo create jeremiahcanlas/newty --public --source . --remote origin --push --description "A calm focus timer with a ring you can turn. Vite, React, Tailwind."`.
- [ ] **Step 5: Turn on the security settings.**
  - `gh api -X PUT repos/jeremiahcanlas/newty/vulnerability-alerts`
  - `gh api -X PUT repos/jeremiahcanlas/newty/automated-security-fixes`
  - `gh api -X PATCH repos/jeremiahcanlas/newty --input -` with `{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}`
  - `gh api -X PATCH repos/jeremiahcanlas/newty/code-scanning/default-setup -f state=configured`

  Verify: `gh api repos/jeremiahcanlas/newty --jq .security_and_analysis` shows both secret-scanning entries `enabled`.
- [ ] **Step 6: Create the Netlify site.** Run `netlify sites:create --name newty`. If the name is taken, use `newty-focus` and note it for the final report. Then `netlify link --id <site id>`. Ask the owner to link the GitHub repo in the Netlify dashboard (Site configuration → Build & deploy → Link repository), and wait for their confirmation.
- [ ] **Step 7: Verify the deploy.** After the owner links it, `netlify open:site` or `curl -s https://<site>.netlify.app | grep -c newty` prints a number ≥ 1. Set the homepage: `gh repo edit jeremiahcanlas/newty --homepage https://<site>.netlify.app`.
- [ ] **Step 8: Branch for the build.** `git switch -c rebuild`. Tasks 3–14 commit on this branch. Task 14 opens the pull request.

### Task 3: Timer rules

**Files:**
- Create: `src/timer/types.ts`, `src/timer/timerRules.ts`
- Test: `src/timer/timerRules.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Phase = 'focus' | 'shortBreak' | 'longBreak'
  type TimerStatus = 'ready' | 'running' | 'paused'
  interface TimerSettings { focusMinutes: number; shortBreakMinutes: number; longBreakMinutes: number; longBreakEvery: number }
  interface TimerState { phase: Phase; status: TimerStatus; durationMs: number; remainingMs: number; endsAt: number | null; completedInCycle: number; sessionId: string | null }
  interface AutoStart { breaks: boolean; focus: boolean }
  createTimerState(settings: TimerSettings): TimerState
  phaseDurationMs(phase: Phase, settings: TimerSettings): number
  getRemainingMs(state: TimerState, now: number): number
  isDue(state: TimerState, now: number): boolean
  startTimer(state: TimerState, now: number, sessionId: string): TimerState
  pauseTimer(state: TimerState, now: number): TimerState
  resumeTimer(state: TimerState, now: number): TimerState
  resetTimer(state: TimerState, settings: TimerSettings): TimerState
  skipTimer(state: TimerState, settings: TimerSettings): TimerState
  completeTimer(state: TimerState, settings: TimerSettings, now: number, autoStart: AutoStart, nextSessionId: string): TimerState
  applySettings(state: TimerState, settings: TimerSettings): TimerState
  ```

- [ ] **Step 1: Write the failing tests.** Use `const SETTINGS = { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4 }` and `const NO_AUTO = { breaks: false, focus: false }`.
  - `creates a ready focus session`: `createTimerState(SETTINGS)` equals `{ phase: 'focus', status: 'ready', durationMs: 1_500_000, remainingMs: 1_500_000, endsAt: null, completedInCycle: 0, sessionId: null }`.
  - `start sets endsAt from now`: `startTimer(state, 1_000, 's1')` gives `status 'running'`, `endsAt 1_501_000`, `sessionId 's1'`.
  - `remaining time comes from endsAt`: running and started at 1_000, `getRemainingMs(s, 61_000)` is `1_440_000`; `getRemainingMs(s, 9_999_999)` is `0`.
  - `pause and resume keep the remaining time`: pause at 601_000 gives `remainingMs 900_000`, `endsAt null`, `sessionId 's1'`; resume at 700_000 gives `endsAt 1_600_000`.
  - `isDue only when running past endsAt`: false while ready or paused, false at endsAt − 1, true at endsAt.
  - `completing focus goes to a short break`: from cycle 0 you get `{ phase: 'shortBreak', status: 'ready', durationMs: 300_000, completedInCycle: 1, sessionId: null }`.
  - `auto-start breaks starts the break running`: with `{ breaks: true, focus: false }` at now 5_000 you get `status 'running'`, `endsAt 305_000`, `sessionId 'n1'`.
  - `long break after every 4th focus session`: complete 8 focus sessions, completing each break in between. The break phases in order are `['shortBreak','shortBreak','shortBreak','longBreak','shortBreak','shortBreak','shortBreak','longBreak']`. This pins the original's uneven-cycle bug.
  - `finishing a long break resets the cycle`: completing a long break gives `phase 'focus'` and `completedInCycle 0`. Completing a short break leaves the count unchanged.
  - `reset returns to full length, ready`: a paused focus session reset with `focusMinutes: 40` gives `status 'ready'`, `remainingMs 2_400_000`, `sessionId null`.
  - `skip does not count the session`: skipping focus at cycle 1 gives `shortBreak`, `ready`, `completedInCycle 1`. Skipping a long break gives `focus` and cycle 0.
  - `settings apply now when ready, later when running`: `applySettings(ready focus, focusMinutes 40)` gives duration and remaining `2_400_000`; a running state is unchanged; `longBreakEvery: 2` with `completedInCycle: 3` clamps to 2.
- [ ] **Step 2: Run `npm test -- timerRules`.** Expected: FAIL (module not found).
- [ ] **Step 3: Implement the rules** in `src/timer/timerRules.ts`. Keep `MS_PER_MINUTE = 60_000` next to its use. Map phases to settings keys with `const PHASE_MINUTES: Record<Phase, keyof TimerSettings>`. The next break after focus is `longBreak` when `completedInCycle + 1 >= longBreakEvery`. For skip, use the count without the `+ 1`.
- [ ] **Step 4: Run `npm test -- timerRules`.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add timer rules with a correct long-break cycle"`.

### Task 4: Stats rules and formatting

**Files:**
- Create: `src/stats/stats.ts`, `src/stats/format.ts`
- Test: `src/stats/stats.test.ts`, `src/stats/format.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type DayKey = string // 'YYYY-MM-DD', local calendar date
  interface DayTotal { minutes: number; sessions: number }
  type DailyTotals = Record<DayKey, DayTotal>
  interface ChartDay { key: DayKey; minutes: number; sessions: number; isToday: boolean }
  toDayKey(date: Date): DayKey
  addDays(key: DayKey, days: number): DayKey
  recordFocusSession(totals: DailyTotals, endedAt: Date, minutes: number): DailyTotals
  getStreak(totals: DailyTotals, today: Date): number
  getLastSevenDays(totals: DailyTotals, today: Date): ChartDay[] // oldest first, today last
  getBestDay(days: ChartDay[]): ChartDay | undefined
  formatDuration(minutes: number): string
  formatClock(ms: number): string
  weekdayLong(key: DayKey): string   // 'Friday'
  weekdayNarrow(key: DayKey): string // 'F'
  ```

- [ ] **Step 1: Write the failing tests.** These run with `TZ=America/New_York` from the test script.
  - `toDayKey(new Date(2026, 11, 8, 23, 59))` is `'2026-12-08'`; `addDays('2026-12-31', 1)` is `'2027-01-01'`; `addDays('2026-03-09', -1)` is `'2026-03-08'` (across DST).
  - `recordFocusSession({}, new Date(2026, 11, 8, 10), 25)` equals `{ '2026-12-08': { minutes: 25, sessions: 1 } }`. A second call the same day gives `{ minutes: 50, sessions: 2 }`.
  - Streak:
    - days 6, 7 and 8 Dec with today the 8th → `3`;
    - days 5, 6 and 7 with today the 8th and nothing yet today → `3` (counts from yesterday);
    - days 5 and 7 with today the 8th → `1`;
    - `{}` → `0`;
    - 7, 8 and 9 Mar 2026 with today 9 Mar → `3` (across DST).
  - `getLastSevenDays` for today 2026-12-08: keys from `'2026-12-02'` to `'2026-12-08'`, only the last has `isToday: true`, and missing days have `minutes: 0, sessions: 0`.
  - `getBestDay` returns the day with the most minutes, and the most recent one on a tie. It returns `undefined` when every day is 0.
  - `formatDuration`: `75` → `'1 h 15 m'`, `125` → `'2 h 5 m'`, `45` → `'45 m'`, `120` → `'2 h'`, `0` → `'0 m'`.
  - `formatClock`: `1_500_000` → `'25:00'`, `1_122_000` → `'18:42'`, `200_000` → `'3:20'`, `999` → `'0:01'`, `0` → `'0:00'`. It rounds up to whole seconds.
  - `weekdayLong('2026-12-04')` is `'Friday'`; `weekdayNarrow('2026-12-02')` is `'W'`.
- [ ] **Step 2: Run `npm test -- stats format`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Parse and build day keys with `new Date(year, month - 1, day + offset)`, never by adding milliseconds. Weekday names use `toLocaleDateString('en-US', { weekday: 'long' | 'narrow' })` on the parsed local date.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add stats rules and time formatting"`.

### Task 5: Stores, persistence, sample data and tab sync

**Files:**
- Create: `src/store/storageKeys.ts`, `src/store/guards.ts`, `src/store/settingsStore.ts`, `src/store/tasksStore.ts`, `src/store/statsStore.ts`, `src/store/timerStore.ts`, `src/store/sampleStore.ts`, `src/store/syncAcrossTabs.ts`, `src/content/sample.ts`
- Test: `src/store/guards.test.ts`, `src/store/settingsStore.test.ts`, `src/store/tasksStore.test.ts`, `src/store/statsStore.test.ts`, `src/store/sampleStore.test.ts`, `src/store/syncAcrossTabs.test.ts`

**Interfaces:**
- Consumes: Task 3 types and rules, Task 4 `DailyTotals`, `recordFocusSession`, `toDayKey`, `addDays`.
- Produces:
  ```ts
  const STORAGE_KEYS = { settings: 'newty:settings', tasks: 'newty:tasks', stats: 'newty:stats', timer: 'newty:timer', sample: 'newty:sample' } as const
  type ThemePreference = 'system' | 'light' | 'dark'
  interface Settings extends TimerSettings { autoStartBreaks: boolean; autoStartFocus: boolean; chimeVolume: number; notificationsEnabled: boolean; theme: ThemePreference }
  const DEFAULT_SETTINGS: Settings // 25, 5, 15, 4, true, false, 0.6, false, 'system'
  const SETTING_LIMITS: Record<keyof TimerSettings, { min: number; max: number }> // focus 1–60, short 1–30, long 1–60, every 2–8
  useSettingsStore: { settings: Settings; updateSettings(patch: Partial<Settings>): void }   // clamps to SETTING_LIMITS; chimeVolume to 0–1
  interface Task { id: string; title: string; done: boolean; sessions: number; createdAt: number; sample: boolean }
  useTasksStore: { tasks: Task[]; currentTaskId: string | null; addTask(title: string): void; renameTask(id: string, title: string): void; toggleDone(id: string): void; deleteTask(id: string): void; setCurrentTask(id: string | null): void; clearDone(): void; addSessionToCurrent(): void; removeSampleTasks(): void; addSampleTasks(tasks: Task[], currentId: string): void; clearAll(): void }
  useStatsStore: { totals: DailyTotals; lastRecordedSessionId: string | null; recordSession(sessionId: string, endedAt: Date, minutes: number): boolean; replaceTotals(totals: DailyTotals): void; clearAll(): void }
  useTimerStore: { timer: TimerState; start(now: number): void; pause(now: number): void; resume(now: number): void; reset(): void; skip(): void; complete(now: number, autoStart: AutoStart): void; syncSettings(): void }
  type SampleStatus = 'none' | 'showing' | 'removed'
  useSampleStore: { status: SampleStatus; seedIfFirstVisit(today: Date): void; clearSample(): void }
  startTabSync(): () => void // returns an unsubscribe function
  ```

- [ ] **Step 1: Write the failing tests.**
  - **guards:** `isSettings(DEFAULT_SETTINGS)` is true; `{...DEFAULT_SETTINGS, focusMinutes: 'lots'}`, `{...DEFAULT_SETTINGS, theme: 'neon'}` and `null` are false. `isTimerState`, `isTasksSnapshot` and `isStatsSnapshot` likewise accept a valid fixture and reject a wrong type.
  - **corrupt storage:** with `localStorage.setItem('newty:settings', '{"state":{"settings":{"focusMinutes":"lots"}},"version":1}')`, after `useSettingsStore.persist.rehydrate()` the settings equal `DEFAULT_SETTINGS`. The same applies to the string `'not json'`, and to `version: 99` with a valid shape.
  - **settings:** `updateSettings({ focusMinutes: 90 })` gives `60`; `{ longBreakEvery: 1 }` gives `2`; `{ chimeVolume: 2 }` gives `1`.
  - **tasks:**
    - `addTask('  write  ')` adds the title `'write'`, and a first task becomes current;
    - `addTask('   ')` adds nothing;
    - `toggleDone(currentId)` marks it done and sets `currentTaskId` to `null`;
    - `deleteTask(currentId)` sets current to `null`;
    - `clearDone()` removes only done tasks;
    - `addSessionToCurrent()` increments the current task's `sessions`, and does nothing with no current task;
    - `removeSampleTasks()` keeps tasks with `sample: false`.
  - **stats:** `recordSession('s1', new Date(2026, 11, 8, 10), 25)` returns `true`; a second call with `'s1'` returns `false` and totals stay `{ minutes: 25, sessions: 1 }`.
  - **sample:**
    - with empty storage and today 2026-12-08, `seedIfFirstVisit` sets `status 'showing'` and adds 4 sample tasks; the current one is `'write the case study'` with 2 sessions;
    - the totals equal the sample week: `{ '2026-12-02': {100,4}, '2026-12-03': {50,2}, '2026-12-04': {125,5}, '2026-12-06': {25,1}, '2026-12-07': {75,3}, '2026-12-08': {75,3} }`;
    - `clearSample()` keeps a real task added meanwhile, empties the totals and sets `'removed'`;
    - after that, removing every other key and calling `seedIfFirstVisit` again changes nothing, because the `newty:sample` key still says `removed`;
    - with any existing `newty:*` key but no sample key, nothing is seeded (not a first visit).
  - **tab sync:** after `startTabSync()`, write a valid tasks snapshot with one task titled `'from other tab'` to `localStorage['newty:tasks']`, and dispatch `new StorageEvent('storage', { key: 'newty:tasks' })`. Then `useTasksStore.getState().tasks[0].title` is `'from other tab'`.
- [ ] **Step 2: Run `npm test -- store`.** Expected: FAIL.
- [ ] **Step 3: Implement the stores.**
  - **Persistence:** each store uses `persist` with its `STORAGE_KEYS` name, `version: 1`, `migrate: (persisted) => persisted`, and a `merge` that applies the persisted value only when its guard passes. Otherwise it keeps the current defaults. Persist only data, never actions: use `partialize`.
  - **IDs:** task and session ids come from `crypto.randomUUID()`.
  - **Timer store:** reads settings from `useSettingsStore.getState().settings`. `syncSettings()` calls `applySettings`. Subscribe the timer store to settings changes so a ready ring updates as you drag.
  - **Sample week:** `src/content/sample.ts` exports `SAMPLE_TASKS` (titles `'write the case study'` current with 2 sessions, `'read chapter 4'` 1, `'plan next week'` 0, `'sketch the dial'` done with 3) and `SAMPLE_WEEK` as `{ daysAgo, minutes, sessions }[]` matching the totals above. `seedIfFirstVisit` builds keys with `addDays(toDayKey(today), -daysAgo)`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add persisted stores with validation, sample week and tab sync"`.

### Task 6: Chime, notifications and the session engine

**Files:**
- Create: `src/audio/chime.ts`, `src/notifications/notify.ts`, `src/engine/completeSession.ts`, `src/engine/useSessionEngine.ts`, `src/content/copy.ts`
- Test: `src/audio/chime.test.ts`, `src/notifications/notify.test.ts`, `src/engine/completeSession.test.ts`, `src/engine/useSessionEngine.test.tsx`

**Interfaces:**
- Consumes: Task 3 rules, all Task 5 stores.
- Produces:
  ```ts
  type ChimeKind = 'focusEnd' | 'breakEnd'
  interface ScheduledChime { cancel(): void }
  interface ChimeScheduler { schedule(kind: ChimeKind, endsAt: number, volume: number, onDue: () => void): ScheduledChime }
  unlockAudio(): void                         // create or resume the shared AudioContext; safe to call repeatedly
  unlockAudioOnFirstGesture(): () => void     // one-time pointerdown/keydown listener; returns cleanup
  scheduleChimeNodes(ctx: BaseAudioContext, kind: ChimeKind, whenSeconds: number, volume: number, onDue: () => void): ScheduledChime
  audioChimeScheduler: ChimeScheduler         // real scheduler on the shared context; returns a no-op handle when audio is unavailable
  playChimeNow(kind: ChimeKind, volume: number): void
  notificationsSupported(): boolean
  requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'>
  showSessionNotification(finished: Phase, next: Phase): void   // only when supported, granted, enabled and document.hidden
  completeSessionIfDue(now: number, options: { stale: boolean }): boolean
  useSessionEngine(scheduler?: ChimeScheduler): void            // mount once in App
  copy // nested object of strings and string-building functions (later tasks add keys)
  ```

- [ ] **Step 1: Write the failing tests.**
  - **chime:** build a fake context with `currentTime: 10` whose `createOscillator`, `createGain` and `createConstantSource` record `frequency.value` and `start(when)` calls. `scheduleChimeNodes(fake, 'focusEnd', 12, 0.5, onDue)` starts oscillators at `12` with frequencies including `783.99` and at `12.35` with `523.25`, and starts a constant-source marker at `12` whose `onended` calls `onDue`. `'breakEnd'` swaps the order: `523.25` at 12, then `783.99` at 12.35. `cancel()` calls `stop()` on every node and clears the marker's `onended`.
  - **notify:** with `Notification` deleted from `window`, `notificationsSupported()` is false, `requestNotificationPermission()` resolves `'unsupported'`, and `showSessionNotification('focus', 'shortBreak')` doesn't throw. With a stub `Notification` (permission `'granted'`), settings enabled and `document.hidden` true, it constructs a notification titled `copy.notifications.title` with body `'Focus done. Time for a short break.'`. It constructs nothing when `document.hidden` is false.
  - **completeSessionIfDue:**
    - not due → returns `false` and nothing changes;
    - due focus at `now` with a current task → returns `true`; today's totals gain `{ minutes: 25, sessions: 1 }`, the current task's `sessions` goes up by 1, and the timer is in `shortBreak`;
    - calling it again with the same state returns `false`, and totals are unchanged (Review Focus 1 and 2);
    - with sample `'showing'`, the first completion leaves the totals holding only the real session and sets status `'removed'`;
    - `{ stale: true }` with `autoStartBreaks: true` lands in `ready` and doesn't call `showSessionNotification` (spy on the module).
    - A focus session with `endsAt` at 2026-12-08 23:59:30, processed at 2026-12-09 00:00:10, is recorded under `'2026-12-08'` (Review Focus 4).
  - **useSessionEngine:** pass a fake scheduler that records calls.
    - Rendering a component that calls the hook, then `useTimerStore.getState().start(Date.now())`, calls `schedule('focusEnd', endsAt, 0.6, onDue)` once.
    - `pause` calls the handle's `cancel`.
    - With fake timers: resume, advance to `endsAt`, call `onDue()` and also run the fallback timeout and dispatch `visibilitychange`. Today's sessions equal `1` (Review Focus 2).
    - On mount with a saved running timer whose `endsAt` is in the past, the session completes with `stale: true`, and the timer is `ready`.
- [ ] **Step 2: Run `npm test -- chime notify completeSession useSessionEngine`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Chime constants** in `chime.ts`: `CHIME_NOTES: Record<ChimeKind, [number, number]> = { focusEnd: [783.99, 523.25], breakEnd: [523.25, 783.99] }`, `NOTE_GAP_SECONDS = 0.35`, partials `[[1, 0.5, 1], [2, 0.12, 0.5], [3, 0.05, 0.3]]` (ratio, level, share of decay), attack `0.005`, decays `1.6` and `1.8`. Each partial is a sine whose gain ramps exponentially from 0.0001 up to its level, then back down. The marker is a `ConstantSourceNode` through a zero gain, `start(when)` and `stop(when)`.
  - **Scheduling:** `audioChimeScheduler` computes `whenSeconds = ctx.currentTime + Math.max(0, endsAt - Date.now()) / 1000`.
  - **`completeSessionIfDue`** does, in order:
    1. guard with `isDue`, then with `lastRecordedSessionId === timer.sessionId`;
    2. for focus sessions: clear the sample if it's showing, record the session with `durationMs / 60_000` minutes dated `new Date(endsAt)` (not `now`, so a session that ended before midnight but is processed after counts for the right day), and add a session to the current task;
    3. `complete` the timer with `stale ? { breaks: false, focus: false } : { breaks: autoStartBreaks, focus: autoStartFocus }`;
    4. if not stale, call `showSessionNotification`.
  - **`useSessionEngine`:** subscribes to the timer store. While running, it schedules the chime and a fallback `setTimeout` at `endsAt - now + FALLBACK_GRACE_MS` (250), and listens for `visibilitychange`. Each of these calls `completeSessionIfDue(Date.now(), { stale: false })`. It cancels everything on status change or unmount. On mount it calls `completeSessionIfDue(Date.now(), { stale: true })` once.
  - **Notification copy** in `copy.ts`: `copy.notifications.title = 'newty'`, and a body built from a `Record<Phase, string>` of names (`focus`, `short break`, `long break`): `'Focus done. Time for a short break.'`, `'Focus done. Time for a long break.'`, `'Break over. Time to focus.'`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Schedule the chime on the audio clock and complete sessions once"`.

### Task 7: The ring

**Files:**
- Create: `src/components/ring/ringGeometry.ts`, `src/components/ring/Ring.tsx`
- Test: `src/components/ring/ringGeometry.test.ts`, `src/components/ring/Ring.test.tsx`

**Interfaces:**
- Consumes: `Phase`, `TimerStatus` (Task 3).
- Produces:
  ```ts
  polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } // 0° = 12 o'clock, clockwise
  describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string        // full circle when sweep >= 360
  angleToMinutes(angleDeg: number): number                                                        // round(angle / 6), 0 → 60, clamped 1–60
  pointerAngle(clientX: number, clientY: number, rect: DOMRect): number
  arcSweepDegrees(input: { phase: Phase; remainingMs: number; durationMs: number }): number       // focus: remaining / 60 min × 360; breaks: remaining / duration × 360
  interface RingProps { phase: Phase; status: TimerStatus; remainingMs: number; durationMs: number; focusMinutes: number; onFocusMinutesChange(minutes: number): void; size: 'large' | 'mini'; children?: ReactNode }
  Ring(props: RingProps): JSX.Element
  ```

- [ ] **Step 1: Write the failing tests.**
  - `polarToCartesian(100, 100, 84, 0)` is about `{ x: 100, y: 16 }`, and at `90°` about `{ x: 184, y: 100 }`.
  - `describeArc(100, 100, 84, 0, 150)` starts with `'M 100 16'` and has a large-arc flag of `0`; a 240° arc has a flag of `1`; `describeArc(100, 100, 84, 0, 360)` contains no `NaN` and draws two arcs.
  - `angleToMinutes(150)` is `25`, `angleToMinutes(0)` is `60`, `angleToMinutes(3)` is `1`, `angleToMinutes(359)` is `60`.
  - `arcSweepDegrees({ phase: 'focus', remainingMs: 1_122_000, durationMs: 1_500_000 })` is `112.2`; a short break with `200_000` of `300_000` gives `240`; a full break gives `360`.
  - **Ring, ready focus at 25:**
    - it has `role="slider"` with `aria-valuemin` 1, `aria-valuemax` 60, `aria-valuenow` 25 and `aria-valuetext` `'25 minutes'`;
    - ArrowRight calls `onFocusMinutesChange(26)`, ArrowLeft `24`, PageUp `30`, PageDown `20`, Home `1`, End `60`;
    - while running or during a break there is no slider role.
  - **Pulse:** running → the arc group has class `animate-breathe`; paused or ready → it doesn't.
  - **Ticks:** during a break the tick group has class `opacity-25`.
- [ ] **Step 2: Run `npm test -- ring`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Geometry:** use a `viewBox="0 0 200 200"` with ticks at r 96 as dashed circles (minor `stroke-dasharray="1 9.053"` at width 5; major `"1.5 48.77"` at width 8, both rotated −90°), a track at r 84, and the arc plus a knob (r 8) at r 84, all as in `docs/superpowers/mockups/ring-break-v2.html`.
  - **Interaction:** dragging uses pointer events with `setPointerCapture` on `pointerdown`, then `pointerAngle` and `angleToMinutes` on `pointermove`. Apply `touch-action: none` only while the slider is interactive.
  - **Color:** focus uses `stroke-focus` and `fill-focus`; breaks use `stroke-break` and `fill-break`.
  - **Pulse class:** `motion-safe:animate-breathe`. The `mini` size hides the ticks and uses a thick arc, as in the phone bar in `panels.html`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add the ring with drag and keyboard control"`.

### Task 8: Timer screen, theme, title and shortcuts

**Files:**
- Create: `src/components/timer/TimerScreen.tsx`, `src/components/timer/Controls.tsx`, `src/components/timer/SessionDots.tsx`, `src/components/Nav.tsx`, `src/components/LiveRegion.tsx`, `src/hooks/useNow.ts`, `src/hooks/useDocumentTitle.ts`, `src/hooks/useTheme.ts`, `src/hooks/useKeyboardShortcuts.ts`
- Modify: `src/App.tsx`, `src/content/copy.ts`, `index.html`
- Test: `src/components/timer/TimerScreen.test.tsx`, `src/hooks/useTheme.test.tsx`, `src/hooks/useKeyboardShortcuts.test.tsx`

**Interfaces:**
- Consumes: the Ring (Task 7), stores (Task 5), `useSessionEngine`, `unlockAudio`, `unlockAudioOnFirstGesture`, `copy` (Task 6), `formatClock` (Task 4).
- Produces:
  ```ts
  type PanelId = 'tasks' | 'stats' | 'settings'
  useNow(active: boolean): number                    // re-renders every 250 ms while active
  useDocumentTitle(title: string): void
  useTheme(preference: ThemePreference): void        // toggles 'dark' on <html>, follows matchMedia when 'system'
  type ShortcutKey = ' ' | 'r' | 's' | 'Escape' | '?'
  useKeyboardShortcuts(handlers: Partial<Record<ShortcutKey, () => void>>): void // ignores input, textarea, select, contenteditable and modifier keys
  Nav(props: { openPanel: PanelId | null; onToggle(id: PanelId): void }): JSX.Element
  TimerScreen(props: { openPanel: PanelId | null; onTogglePanel(id: PanelId): void }): JSX.Element
  ```

- [ ] **Step 1: Write the failing tests.** Use fake timers with the system time at `2026-12-08T10:00:00`.
  - ready → the mode label reads `ready`, the primary button is `focus`, and there are no `reset` or `skip` buttons; the title is `newty`.
  - click `focus` → the button is `pause`, the mode is `focus`, `reset` and `skip` are visible, and `document.title` is `'25:00 focus – newty'`. Advance 78 s → the digits show `'23:42'`.
  - Space while running → `resume` and the mode `paused`. Space again → `pause`.
  - `r` while running → `ready` with the digits back at `25:00`. `s` while running → skips to the break, as the `skip` button does.
  - Session dots: with `longBreakEvery: 4` and `completedInCycle: 2`, there are 4 dots with 2 filled, and the group is labelled `'2 of 4 focus sessions done'`.
  - `skip` from focus → the mode `ready`, the primary button `take a break`, and the digits `5:00`.
  - Pressing Space inside an `<input>` rendered in the test doesn't start the timer.
  - **Live region:** after completing focus, `screen.getByRole('status')` has the text `'Short break started'`.
  - **useTheme:** `'dark'` adds the class `dark` to `document.documentElement`, and `'light'` removes it. `'system'` with `matchMedia('(prefers-color-scheme: dark)').matches === true` (stub) adds it, and a change event updates it.
- [ ] **Step 2: Run `npm test -- TimerScreen useTheme useKeyboardShortcuts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Layout,** following `docs/superpowers/mockups/ring-states.html`: a header with the wordmark (`text-wordmark font-extralight tracking-wide`) and the mode label; the ring (`size="large"`) with `SessionDots` and the digits (`text-ink font-extralight tabular-nums`) inside; the current task line, or `up next: <task>` during breaks; the controls; the nav.
  - **Copy:** add the mode labels (a `Record<Phase | 'paused' | 'ready', string>`), the primary labels, the live-region messages and the nav labels to `copy.ts`.
  - **Wiring:** clicking the primary button calls `unlockAudio()` first. `App` mounts `useSessionEngine`, `startTabSync`, `useSampleStore.seedIfFirstVisit(new Date())` and `unlockAudioOnFirstGesture` in one effect with cleanup, and holds `openPanel` state.
  - **No theme flash:** add an inline script in `index.html` that reads `localStorage['newty:settings']`, parses it in a `try`, and sets the `dark` class before first paint, using the same rule as `useTheme`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Visual check** against `ring-states.html` (focusing) at 390×844 in dark and light. Toggle the theme through localStorage.
- [ ] **Step 6: Commit.** `git commit -m "Add the timer screen, theme, tab title and shortcuts"`.

### Task 9: Panels: the timer steps aside

**Files:**
- Create: `src/components/panels/PanelLayout.tsx`, `src/components/panels/Panel.tsx`, `src/components/timer/MiniTimerBar.tsx`
- Modify: `src/App.tsx`, `src/content/copy.ts`
- Test: `src/components/panels/PanelLayout.test.tsx`

**Interfaces:**
- Consumes: `PanelId`, `TimerScreen`, `Nav`, `Ring` (`size="mini"`), `useKeyboardShortcuts` (Task 8).
- Produces:
  ```ts
  Panel(props: { id: PanelId; title: string; onClose(): void; children: ReactNode }): JSX.Element // <section aria-labelledby>, heading receives focus on open
  PanelLayout(props: { openPanel: PanelId | null; onTogglePanel(id: PanelId): void; onClose(): void; panels: Record<PanelId, ReactNode> }): JSX.Element
  ```

- [ ] **Step 1: Write the failing tests.**
  - Click the `tasks` nav button → a region named `tasks` appears, the nav button has `aria-expanded="true"`, and focus is on the panel heading.
  - Escape closes it, and focus returns to the `tasks` nav button. Clicking `tasks` twice also closes it.
  - With `tasks` open, clicking `stats` shows only the stats region.
  - While a panel is open, the mini timer bar (`data-testid="mini-timer"`) is in the document, with a pause/resume button that works.
- [ ] **Step 2: Run `npm test -- PanelLayout`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Desktop** (`md`, 768px and up): a grid whose `grid-template-columns` moves between `1fr 0px` and `1fr 360px` with `transition-[grid-template-columns] duration-300 ease-out motion-reduce:transition-none`. The panel sits in the second column with a `border-l border-line`.
  - **Phones:** when a panel is open, hide the large timer (`hidden md:flex`) and show `MiniTimerBar` (`md:hidden`). The panel then fills the screen below the bar. Swap with CSS classes only, not JS media queries.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Visual check** against `panels.html` option B, at 1280×800 and 390×844 with a placeholder panel open.
- [ ] **Step 6: Commit.** `git commit -m "Open panels beside the timer on desktop and below a mini bar on phones"`.

### Task 10: Tasks panel

**Files:**
- Create: `src/components/panels/TasksPanel.tsx`
- Modify: `src/App.tsx`, `src/content/copy.ts`
- Test: `src/components/panels/TasksPanel.test.tsx`

**Interfaces:**
- Consumes: `useTasksStore` (Task 5), `Panel` (Task 9).
- Produces: `TasksPanel(): JSX.Element`

- [ ] **Step 1: Write the failing tests.**
  - Typing `'write tests'` and Enter in `getByRole('textbox', { name: 'add a task' })` adds a list item and clears the input; whitespace only adds nothing.
  - Clicking a task's title makes it current (`aria-current="true"`), and the timer screen's task line shows it.
  - The checkbox `Mark "write tests" done` toggles done and strikes it through (class `line-through`).
  - Edit: the `Edit "write tests"` button turns the title into an input; Enter saves and Escape cancels.
  - The `Delete "write tests"` button removes it. `clear done` removes done tasks only.
  - A task with 2 sessions shows 2 dots labelled `'2 focus sessions'`.
  - Empty list → the text `copy.tasks.empty` (`'No tasks yet. Add what you're working on.'`).
- [ ] **Step 2: Run `npm test -- TasksPanel`.** Expected: FAIL.
- [ ] **Step 3: Implement** following `panels.html`: the current task in `text-focus`, done tasks in muted text with a line through, and session dots as 4px circles. List keys use `task.id`. Long titles truncate with `truncate`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "Add the tasks panel"`.

### Task 11: Stats panel and chart

**Files:**
- Create: `src/components/panels/StatsPanel.tsx`, `src/components/panels/FocusChart.tsx`, `src/components/panels/FocusTable.tsx`
- Modify: `src/App.tsx`, `src/content/copy.ts`
- Test: `src/components/panels/StatsPanel.test.tsx`

**Interfaces:**
- Consumes: `useStatsStore`, `useSampleStore` (Task 5); `getLastSevenDays`, `getStreak`, `getBestDay`, `formatDuration`, `weekdayLong`, `weekdayNarrow` (Task 4); `Panel` (Task 9).
- Produces: `StatsPanel(): JSX.Element`, `FocusChart(props: { days: ChartDay[]; bestKey: DayKey | undefined }): JSX.Element`, `FocusTable(props: { days: ChartDay[] }): JSX.Element`

- [ ] **Step 1: Write the failing tests.** Set the system time to `2026-12-08T10:00` and the totals to the sample week.
  - The lead sentence reads `'Today you focused for 1 h 15 m across 3 sessions.'`; with 1 session it reads `'… across 1 session.'`.
  - The second line reads `'3 days in a row. Best day this week: Friday, 2 h 5 m.'`.
  - The chart has 7 bars, each `role="img"` or listitem with a label such as `'Friday: 125 minutes, 5 sessions'`. The last x label is `'today'`. Only today's bar and the best day show value text (`'75'`, `'125'`).
  - Hovering or focusing a bar shows a tooltip with that day's minutes and sessions.
  - `show as a table` → a table with 7 body rows and columns Day, Minutes, Sessions; the button then reads `show as a chart`.
  - Sample `'showing'` → the note `copy.stats.sampleNote` (`'This is sample data, so you can see how stats look.'`) and a `clear sample` button, which empties the totals and hides the note.
  - No totals → `copy.stats.empty` (`'No focus sessions yet. Finish one and it shows up here.'`), and no chart.
- [ ] **Step 2: Run `npm test -- StatsPanel`.** Expected: FAIL.
- [ ] **Step 3: Implement** following `stats-settings.html`.
  - Bars use `fill-chart` with 4px rounded tops and gaps between bars; zero days show a 2px `track` stub.
  - Gridlines at 60 and 120 minutes use `stroke-track`; scale the max to the next multiple of 60 above the best day.
  - Text uses text tokens, never the bar color.
  - The tooltip is plain positioned HTML and opens on hover, focus or tap.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Visual check** against `stats-settings.html` (stats) at 1280×800, dark and light.
- [ ] **Step 6: Commit.** `git commit -m "Add the stats panel with a 7-day chart and table view"`.

### Task 12: Settings panel, dialogs and credit

**Files:**
- Create: `src/components/panels/SettingsPanel.tsx`, `src/components/controls/Stepper.tsx`, `src/components/controls/Switch.tsx`, `src/components/controls/ThemeSwitch.tsx`, `src/components/dialogs/ConfirmDialog.tsx`, `src/components/dialogs/ShortcutsDialog.tsx`
- Modify: `src/App.tsx`, `src/content/copy.ts`
- Test: `src/components/panels/SettingsPanel.test.tsx`, `src/components/dialogs/ShortcutsDialog.test.tsx`

**Interfaces:**
- Consumes: `useSettingsStore`, `useTasksStore`, `useStatsStore`, `useSampleStore` (Task 5); `playChimeNow`, `notificationsSupported`, `requestNotificationPermission` (Task 6); `useKeyboardShortcuts` (Task 8); `Panel` (Task 9).
- Produces: `SettingsPanel(): JSX.Element`, `Stepper(props: { label: string; value: number; min: number; max: number; unit: string; onChange(value: number): void })`, `Switch(props: { label: string; checked: boolean; disabled?: boolean; onChange(checked: boolean): void })`, `ConfirmDialog(props: { open: boolean; title: string; confirmLabel: string; onConfirm(): void; onCancel(): void })`, `ShortcutsDialog(props: { open: boolean; onClose(): void })`

- [ ] **Step 1: Write the failing tests.**
  - **Steppers:** Focus at 60 has `+` disabled, and Short break at 1 has `−` disabled. Clicking Focus `+` from 25 sets `settings.focusMinutes` to 26 and the ready ring's `aria-valuenow` to 26.
  - **Switches:** `Start breaks on their own` is on by default and `Start focus on its own` is off; toggling each updates the store.
  - **Notifications:**
    - unsupported (no `window.Notification`) → the switch is disabled with the hint `copy.settings.notificationsUnsupported` (`"This browser can't show notifications."`);
    - denied (stub `requestPermission` resolving `'denied'`) → turning it on leaves it off and shows `copy.settings.notificationsBlocked` (`'Notifications are blocked in your browser settings.'`);
    - granted → it turns on.
  - **Theme:** clicking `dark` sets `settings.theme` to `'dark'` and puts `dark` on `<html>`.
  - **Chime volume:** a slider labelled `Chime volume` with `pointerup` or `keyup` calls `playChimeNow('focusEnd', value)` (spy).
  - **Clear data:** `Clear all tasks and stats` opens a dialog titled `'Clear all tasks and stats?'`. Its `Clear everything` button empties tasks and totals and sets the sample status to `'removed'`; `Cancel` changes nothing.
  - **Credit:** a link named `newty by jeremiah` with `href="https://jeremiahcanlas.com"`, `target="_blank"` and `rel="noopener noreferrer"`.
  - **Shortcuts:** pressing `?` anywhere, or clicking `Shortcuts ?`, opens a dialog listing `space`, `r`, `s`, `esc` and `?` with their actions; Escape closes it.
- [ ] **Step 2: Run `npm test -- SettingsPanel ShortcutsDialog`.** Expected: FAIL.
- [ ] **Step 3: Implement** following `stats-settings.html` (settings). Read the steppers' limits from `SETTING_LIMITS`. Use native `<dialog>` with `showModal()` for both dialogs. `Switch` is a `button` with `role="switch"` and `aria-checked`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Visual check** against `stats-settings.html` (settings) at 1280×800.
- [ ] **Step 6: Commit.** `git commit -m "Add settings, the shortcuts and confirm dialogs, and the credit link"`.

### Task 13: Installable app and offline

**Files:**
- Create: `public/favicon.svg` (ring motif), the generated `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/maskable-icon-512x512.png`, `public/apple-touch-icon-180x180.png`
- Modify: `vite.config.ts`, `index.html`, `CLAUDE.md`

**Interfaces:**
- Consumes: the build output of Tasks 1–12.

- [ ] **Step 1: Draw `public/favicon.svg`.** A 512×512 indigo `#161b33` rounded square with a pink `#f7c2e6` arc covering about 150° of a ring and a knob. This is the only place besides `src/index.css` with hex colors.
- [ ] **Step 2: Generate the PNG icons once.** Run `npx @vite-pwa/assets-generator@latest --preset minimal-2023 public/favicon.svg` and commit the outputs. Don't add the generator as a dependency.
- [ ] **Step 3: Configure `VitePWA`** in `vite.config.ts`:
  - `registerType: 'autoUpdate'`;
  - `includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png']`;
  - `manifest: { name: 'newty', short_name: 'newty', description: 'A calm focus timer.', theme_color: '#161b33', background_color: '#161b33', display: 'standalone', icons: [192, 512, maskable 512] }`;
  - `workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] }`.

  In `index.html`, add `<meta name="theme-color" content="#161b33">`, the favicon and the apple-touch-icon links.
- [ ] **Step 4: Verify the build.** Run `npm run build`. Then `test -f dist/sw.js && test -f dist/manifest.webmanifest`, `grep -c '"name":"newty"' dist/manifest.webmanifest` prints `1`, and `grep -c 'woff2' dist/sw.js` prints a number ≥ 1 (the font is precached).
- [ ] **Step 5: Check offline in a real browser.** Run `npm run preview`. Open it in Chrome, check DevTools → Application → Service Workers → Offline, and reload. The timer still loads with Lexend. If DevTools isn't available to the executor, ask the owner to do this check.
- [ ] **Step 6: Document it.** Add a "PWA" section to `CLAUDE.md`: how the icons were generated, and that `globPatterns` must include `woff2` for offline fonts.
- [ ] **Step 7: Commit.** `git commit -m "Make newty installable and usable offline"`.

### Task 14: README, pull request and finishing checks

**Files:**
- Create: `README.md` (replace the template's), `docs/screenshot-dark.png`, `docs/screenshot-light.png`
- Modify: `CLAUDE.md`

- [ ] **Step 1: Take the screenshots** of the built app (`npm run preview`) at 1280×800, dark and light, with the sample week and the stats panel open. Use the Visual check command against the preview URL.
- [ ] **Step 2: Write `README.md`** for reviewers:
  - the name and a one-line description;
  - the live link and the dark screenshot;
  - features;
  - the stack;
  - "How it works" notes, each pointing at its file: the timestamp-based timer (`src/timer/timerRules.ts`), the chime scheduled on the audio clock with a fallback (`src/audio/chime.ts`, `src/engine/useSessionEngine.ts`), versioned and validated storage with tab sync (`src/store/`), and the sample week (`src/content/sample.ts`);
  - scripts;
  - a link to `newty-legacy` as the 2022 version.
- [ ] **Step 3: Finish `CLAUDE.md`.** The session engine's three completion signals and why completion must stay idempotent; the theme no-flash script in `index.html` must match `useTheme`; copy and sample data locations.
- [ ] **Step 4: Run every check.** `npm run lint && npm run typecheck && npm test && npm run build`. Expected: all pass with no warnings.
- [ ] **Step 5: Commit, push and open the pull request.** Commit: `git commit -m "Add README and project notes"`. Push the branch: `git push -u origin rebuild`. Then run `gh pr create --title "Rebuild newty with Vite, React and Tailwind" --body <summary of features and how to test>`. Per the owner's rules, the body has no Claude attribution.
- [ ] **Step 6: Watch the checks and preview.** `gh pr checks --watch` shows `pr-checks / run-scripts` and `pr-checks / dependency-review` passing. Open the Netlify deploy preview and run the Visual check at desktop and phone sizes.
- [ ] **Step 7: Add the ruleset** now that the checks have run once: `gh api -X POST repos/jeremiahcanlas/newty/rulesets --input -` with a ruleset named `main`, `target: branch`, `enforcement: active`, `conditions.ref_name.include: ["~DEFAULT_BRANCH"]`, and a `required_status_checks` rule listing the contexts `pr-checks / run-scripts` and `pr-checks / dependency-review`. Verify with `gh api repos/jeremiahcanlas/newty/rulesets --jq '.[].name'`, which prints `main`.
- [ ] **Step 8: Hand off.** Report the PR link, the preview link, the Netlify site name used, and anything that needs the owner (merging the PR, the offline check if not done). Don't merge the PR.
