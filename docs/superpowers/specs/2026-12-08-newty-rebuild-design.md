# newty rebuild: design

Date: 2026-12-08
Status: draft, waiting for the owner's approval

## Intent

newty is a Pomodoro focus timer the owner built in 2022 with Next.js 12, Chakra UI v1 and Redux ([newty-legacy](https://github.com/jeremiahcanlas/newty-legacy) once renamed). This is a fresh rebuild in a new repo using Vite and Tailwind CSS.

It is **mainly a portfolio piece**. Someone who clicks through from the owner's portfolio ([jeremiahcanlas.com](https://jeremiahcanlas.com)) should be impressed within seconds, and someone reading the repo should find clean, readable code. It also has to be **genuinely pleasant to use**, and the feel should be **very simple**: the timer is the whole screen, and everything else waits behind three quiet links.

## What the original gets wrong

These are the reasons for the rebuild, and each one becomes a requirement below.

- The long-break rhythm is uneven: `status` is missing from the initial Redux state, so the first long break comes after 3 focus sessions and later ones after 4. The session before a long break never earns a "star".
- The custom focus length resets to 25 minutes after every break.
- "Stars" are counted but never shown.
- Pause is the only control: no reset, no skip, break lengths can't be changed, and the ± buttons vanish once paused.
- The alarm can fire up to a minute late in a background tab, because it depends on `setInterval`, which browsers throttle.
- The alarm sound is hotlinked from zapsplat.com and could disappear at any time. Two commits tried to fix mobile playback.
- Refreshing the page loses everything.
- Focus outlines are removed on every button (`_focus={{ outline: "none" }}`). The theme toggle has no label.
- `any` throughout, no interval cleanup, leftover template files and commented-out code.

Kept from the original: the minimal feel, the lowercase "newty" voice, and the blush pink (`#f7c2e6`) on dark.

## Goals

- A timer that is accurate in background tabs, with the end-of-session chime on time.
- Start, pause/resume, reset and skip.
- Editable focus, short-break and long-break lengths and long-break cadence, all remembered.
- A correct cycle: a long break after every N completed focus sessions (default 4).
- The countdown in the tab title, desktop notifications, keyboard shortcuts.
- Tasks, stats with a streak and a 7-day chart, settings.
- A first visit that shows what the app does: a labelled sample week that clears itself.
- Installable as an app (PWA) and fully usable offline.
- Accessible: visible focus, labelled controls, screen-reader-friendly chart, reduced motion respected.
- Works well on phones and desktops.

## Non-goals

- Accounts, a backend, or syncing between devices. All data stays in the browser.
- Ambient sound (white noise etc.). The owner deferred it as low priority. Keep the audio code in its own module so it can be added later.
- Sessions longer than 60 minutes. The dial face is 60 minutes.
- Translations.

## Anti-goals

It fails, even if it technically works, if:

- it looks like a generic Pomodoro or SaaS app: card grids, stat tiles, icon badges, busy chrome;
- the main screen is cluttered. The timer must stay the whole picture;
- the timer drifts or the chime is late;
- keyboard or screen-reader users can't use it;
- the code is hard for a reviewer to follow;
- saved data is lost or corrupted on refresh or after an update.

## Constraints

- **Stack:** Vite 8, React 19, TypeScript strict (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`), Tailwind CSS 4, Zustand 5, Vitest + Testing Library, `vite-plugin-pwa`. Node 24 (`.nvmrc`), matching the owner's other repos.
- **Scripts:** `lint`, `typecheck`, `test`, `build` all exist and pass. The dependency-watch PR checks run them.
- **Code quality:** the owner's rules apply: no `any`, no non-null assertions, no lint-rule overrides, typed lookup tables over string switches, named constants instead of magic values, colors and spacing through Tailwind theme tokens, copy in data/config files rather than hardcoded in components, stable list keys, no leftover code or `console.log`, and non-obvious patterns documented in the repo's `CLAUDE.md` or README.
- **Data:** browser only (localStorage), versioned so later changes don't break existing saved data.
- **Hosting:** Netlify. **Repo:** public at `github.com/jeremiahcanlas/newty`.

## Approaches considered

All three use Vite, Tailwind and strict TypeScript. The owner picked **1**.

1. **React + Zustand (picked).** Timer rules are plain TypeScript functions inside a small Zustand store. `persist` saves to localStorage with a version number and migrations. Components subscribe to only the slice they need, so the per-second tick re-renders just the ring and digits. The rules are unit-tested with Vitest. Cost: one small dependency.
2. **React built-ins only** (`useReducer` + Context + a custom `useLocalStorage` hook). No state library, but Context re-renders every consumer on each tick unless the state is split across several contexts, and saving and versioning are hand-written.
3. **Redux Toolkit**, as in the original. Continuity, but the most boilerplate for an app this size and nothing it adds that this app would use.

Svelte, Solid and plain TypeScript were dropped: reviewers expect React from a React developer.

## The design, as decided

### Look: "Night shift"

The original newty, grown up. One family, **Lexend** (variable, self-hosted via `@fontsource-variable/lexend` so it works offline), with thin weights for the digits and wordmark. Lowercase voice for the brand and the main controls ("focus", "pause", "resume", "reset", "skip", "tasks", "stats", "settings"). Settings labels use sentence case ("Short break"), as in the mockups.

Color tokens (defined once in the Tailwind theme, never inline):

| Token | Dark | Light | Use |
|---|---|---|---|
| background | `#161b33` with a soft `#2b2550` radial glow behind the ring | `#dadde7` with a soft `#eceef4` radial glow | page |
| panel surface | `#1c2140` | `#ffffff` (builder may tune) | panels on phone |
| ink (digits, wordmark) | `#f7c2e6` | `#1e2347` digits, `#3f49b8` wordmark | big type |
| text | `#d9dbef` | `#1e2347` | body |
| muted text | `#8a8fb5` | `#4a4f6e` | labels, nav |
| line | `#4a4f78` | `#b9bbd3` | button borders |
| track and minor ticks | `#262b4f` / `#3a3f68` | `#c9cddb` / `#c3c7d6` | ring |
| major ticks | `#8a8fb5` | `#7d84a6` | ring |
| focus accent | `#f7c2e6` | `#4b56c8` | focus arc, knob, current task |
| break accent | `#bfe3f5` | `#00836c` | break ring |
| chart bars | `#db74b4` | `#5560cc` | stats chart (both checked with the dataviz palette validator: lightness band, chroma and 3:1 contrast against the surface) |

The light column is the slate-and-indigo palette that replaced the original pink light theme (a gender-neutral look); dark mode keeps its pink.

Theme follows the system setting by default, with a System / Light / Dark override in settings. Switch themes with CSS (class on `<html>` plus `prefers-color-scheme`) so nothing flashes on load.

### Main screen

Layout, top to bottom: wordmark "newty" (top left) and a mode label (top right: `ready`, `focus`, `paused`, `short break`, `long break`); the ring with the session dots and the big digits inside it; the current task line; controls (`reset` [primary] `skip`); the nav links `tasks stats settings`.

**The ring:**

- **Focus:** the ring stands for 60 minutes, like a desk timer: 60 minor ticks and 12 major ticks. The pink arc starts at 12 o'clock and runs clockwise for the time remaining, with a knob at its end. A 25-minute session starts at 150°.
- **Setting the time:** in the `ready` state, dragging the knob (or anywhere on the ring) sets the focus length in whole minutes, 1 to 60. The ring is a `role="slider"` with `aria-valuemin=1`, `aria-valuemax=60`, `aria-valuetext="25 minutes"`. Arrow keys change it by 1, Page Up/Down by 5, Home/End jump to 1/60. Use pointer events with pointer capture so mouse, touch and pen all work. Dragging also updates the focus length in settings.
- **Breaks:** the ring starts **full** in sky blue and drains back to 12 o'clock over the break, whatever its length. The minute ticks fade to about 25% opacity during breaks, because the ring no longer stands for 60 minutes. Breaks aren't draggable; their lengths live in settings.
- **Pulse:** while the timer runs, the arc and knob swell softly: a glow and opacity change on one 6-second ease-in-out cycle (`filter: drop-shadow` from about 1px to 7px, opacity 0.82 to 1). It stops when paused or ready, so a still ring always means "not running". `prefers-reduced-motion: reduce` turns it off.
- **Session dots:** one dot per session in the cycle (the "long break after" setting); filled dots are focus sessions completed in the current cycle.

**Controls:** the primary button reads `focus` (ready, focus next), `take a break` (ready, break next), `pause` (running) or `resume` (paused). `reset` and `skip` show while a session is running or paused.

**Tab title:** `18:42 focus – newty` while running or paused; `newty` when ready.

### Panels: the timer steps aside

- **Desktop (768px and wider):** opening tasks, stats or settings glides the timer to the left and opens the panel on the right. Both stay live and usable. This glide is the page's one deliberate motion: about 300ms ease, instant with reduced motion.
- **Phones:** the timer shrinks into a bar at the top (a small pulsing ring, the digits, a pause/resume button), and the panel fills the rest of the screen.
- The active nav link is pink. A panel closes with its `close` link, with Escape, or by clicking its nav link again. Opening moves focus to the panel heading; closing returns it to the nav link.

**Tasks**

- "add a task" input (Enter adds); a list with a check circle, the title, and one small dot per completed focus session spent on it.
- One task can be current: shown in pink and repeated under the ring. Clicking a task makes it current.
- Tasks can be checked off (struck through, muted), edited and deleted. `clear done` removes checked ones.
- When a focus session completes, the current task's session count goes up by one. With no current task, the session still counts in stats.

**Stats**

- A sentence, not number tiles: "Today you focused for **1 h 15 m** across 3 sessions."
- A second line: "3 days in a row. Best day this week: Friday, 2 h 5 m."
- "Focus minutes, last 7 days": one bar per day, oldest to newest, today last and labelled "today". Single series, so no legend. Recessive gridlines at round values. Only today's bar and the best day get value labels. Hovering or tapping a bar shows that day's minutes and sessions. Bars use 4px rounded tops and gaps between bars.
- "show as a table" switches to a table with the same numbers.
- Definitions: only **completed** focus sessions count (reset and skip don't). A day counts toward the streak if it has at least one completed focus session. The streak counts back from today, or from yesterday if today has none yet, so the streak doesn't show 0 first thing in the morning. "This week" means the last 7 days including today. Days are local calendar days.

**Settings**

- **Timer:** Focus (1–60 min, default 25), Short break (1–30, default 5), Long break (1–60, default 15), Long break after (2–8 sessions, default 4). − / + steppers.
- **Flow:** Start breaks on their own (default on), Start focus on its own (default off).
- **Alerts:** Chime volume (slider, plays a sample when released), Desktop notifications (asks for browser permission when turned on, with a short hint if the browser blocks it), Theme (System / Light / Dark).
- "Clear all tasks and stats", which asks for confirmation first.
- "Shortcuts ?", which opens the shortcuts list.
- At the very bottom, a small "newty by jeremiah" link to [jeremiahcanlas.com](https://jeremiahcanlas.com), opening in a new tab with `rel="noopener noreferrer"`. This is the app's only credit; the main screen stays clean.

### First visit: sample week

Someone opening newty from the portfolio won't sit through a 25-minute session, so a first-time visitor (no saved data) sees sample data:

- 3 example tasks, one of them current, with a few session dots;
- a week of example daily totals, so the stats sentence, streak and chart all have something to show.

The stats panel says plainly that this is sample data, with a "clear sample" link. Sample data is removed automatically, all of it at once, when the visitor finishes their first real focus session or clicks "clear sample". It never mixes with real data, and it never comes back once removed (a saved flag records that). Keep the sample content in a data file, not in components. Sample dates are generated relative to today, so the week always looks current.

### Timer rules

- **Phases:** `focus`, `shortBreak`, `longBreak`. **Statuses:** `ready`, `running`, `paused`.
- **Cycle:** after a completed focus session, the next phase is a long break if the cycle count has reached "long break after", otherwise a short break. After a long break the cycle count resets. Changing "long break after" mid-cycle clamps the count.
- **Time keeping:** while running, store `endsAt` (an epoch ms timestamp). Remaining time is always `endsAt - now`, never a decremented counter, so throttled timers can't make it drift. Paused stores `remainingMs`. The display updates on a light interval or animation-frame loop, plus on `visibilitychange`.
- **Finishing on time:** the end of a session is scheduled on the Web Audio clock when the session starts or resumes (see Chime). The scheduled node's `ended` event completes the session. A JS timer fallback covers the cases where audio isn't available (never unlocked, muted at 0, or suspended by the OS).
- **Completing a focus session** records it in stats, increments the current task's count, fills a dot, plays the chime, notifies if enabled, then moves to the next break: running if "start breaks on their own" is on, otherwise ready.
- **Completing a break** plays the chime, notifies, and moves to focus: running if "start focus on its own" is on, otherwise ready.
- **Reset** returns the current session to its full length, in `ready`. **Skip** moves to the next phase without recording anything; a skipped focus session doesn't fill a dot or count toward the long break.
- **Changing lengths in settings:** in `ready`, the change shows immediately. While a session is running or paused, it applies from the next session.
- **Refresh and reopen:** timer state is saved too. On load, a running session whose `endsAt` has passed is completed as it would have been (recorded once), and the app lands in `ready` for the next phase. It doesn't auto-start, because the person may not be there.

### Chime

- **Two-note chime, generated with the Web Audio API** (additive synthesis: a few sine partials with exponential decay; no audio files). When focus ends, the notes step down, G5 (784 Hz) to C5 (523 Hz). When a break ends, they step up, C5 to G5. The second note follows 0.35s after the first. The mockup's synthesis values are a good starting point: partials [1, 2, 3] at levels [0.5, 0.12, 0.05], about 1.6–1.8s decay, 5ms attack.
- The chime is **scheduled on the audio clock** (`start(audioContext.currentTime + secondsLeft)`) at start and resume, and cancelled on pause, reset and skip. It therefore plays on time in background tabs.
- The `AudioContext` is created or resumed on the first user gesture (the `focus` button), because browsers block audio until then.
- Volume comes from settings.

### Notifications and shortcuts

- **Desktop notifications**, when enabled and permitted, fire at the end of each session while the tab is hidden. Copy names what just ended and what's next, for example "Focus done. Time for a short break."
- **Keyboard:** Space starts, pauses or resumes; R resets; S skips; Escape closes a panel; ? lists shortcuts. Shortcuts are ignored while typing in an input.
- A polite live region announces phase changes ("Short break started"), not every second.

### Data

Saved in localStorage through Zustand `persist`, each part with its own key and a version number. Shape (names are a starting point):

- `settings`: focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakEvery, autoStartBreaks, autoStartFocus, chimeVolume (0–1), notificationsEnabled, theme (`system | light | dark`).
- `tasks`: `{ id, title, done, sessions, createdAt }[]` and `currentTaskId`. Ids come from `crypto.randomUUID()`.
- `stats`: daily totals keyed by local date, `{ "2026-12-08": { minutes, sessions } }`. This is compact, and enough for today, the streak, the 7-day chart and best day.
- `timer`: phase, status, endsAt or remainingMs, completedInCycle.
- a flag recording whether the sample data has been shown and removed, so it never returns.

Zustand's default JSON storage doesn't validate what it reads, so loading validates each part with a type guard and falls back to defaults if the data is corrupt or from an unknown version.

### Installable app (PWA)

`vite-plugin-pwa` with a manifest (name "newty", theme color `#161b33`, background `#161b33`, standalone display) and a ring-motif app icon in the required sizes. The app shell, the font and everything else are precached, so the app works fully offline. No custom install banner; the browser's own install option is enough.

### Accessibility

- Visible focus rings everywhere: 2px pink outline with offset, at least 3:1 contrast in both themes.
- Text meets WCAG AA contrast. Every icon-only control has a label.
- The ring is a proper slider, the chart has a table view, there's a live region for phase changes, and reduced motion turns off the pulse and the glide.

### Repo, tooling, hosting

- **Rename** `jeremiahcanlas/newty` to `newty-legacy`; its contents stay untouched. Point the remote of the local clone at `~/Desktop/Coding/newty` to the renamed repo, so it doesn't push to the new one. After the rename, check that the old Vercel site (newty.vercel.app) still loads.
- **Create** the public repo `jeremiahcanlas/newty` from `~/Desktop/Coding/newty-v2`.
- **dependency-watch, full setup:**
  - `.github/dependabot.yml` and `.github/workflows/pr-checks.yml`, with `scripts: lint typecheck test build`;
  - `.nvmrc` set to 24 and a committed `package-lock.json`;
  - Dependabot alerts and security updates, secret scanning with push protection, and CodeQL default setup turned on;
  - a ruleset on `main` requiring `pr-checks / run-scripts` and `pr-checks / dependency-review`, added after the checks have run once.
- **Netlify:**
  - `netlify.toml` with build command `npm run build` and publish dir `dist`; the Node version comes from `.nvmrc`;
  - a site named `newty` (newty.netlify.app) if the name is free;
  - the GitHub repo linked for automatic deploys and per-PR deploy previews. The owner is logged in to the Netlify CLI here; linking the repo may need one click in Netlify's dashboard.
- **Docs:**
  - a README for reviewers: what newty is, the live link, a screenshot, features, the stack, and short "how it works" notes (timestamp timer, audio-clock scheduling, versioned storage), plus a link to newty-legacy as the 2022 version;
  - a `CLAUDE.md` with the project's conventions;
  - `.gitignore` listing `AGENTS.md` and other agent files.
- **Git:** after the first scaffold commit, work lands on `main` through pull requests so the checks run.

## Left to the builder

- File and component structure, and how the store is split.
- Exact sizes and spacing (the mockups set the proportions), and animation timing other than the 6s pulse and the roughly 300ms glide.
- The tooltip implementation, the confirm dialog, and how tasks are edited inline.
- The app icon (a ring motif in the palette).
- Notification and empty-state copy, in the lowercase, plain voice of the mockups.
- The fallback Netlify site name if `newty` is taken. Tell the owner which one was used.

## Later

- Ambient sounds (deferred by the owner).
- Optionally pointing newty.vercel.app at the new site.

## Mockups

Copies of the mockups are in [`docs/superpowers/mockups/`](../mockups/). They are content fragments written for the brainstorming viewer, so they look unstyled around the edges when opened on their own; the mockup screens themselves render fine.

- `visual-direction.html`: the three starting directions; Night shift (A) was picked, borrowing the dial from C.
- `night-shift-dial.html`: how they combine; option 2, the ring around the number, was picked.
- `ring-states.html`: ready, focusing, break and light mode. The break here was superseded by the next file.
- `ring-break-v2.html`: breaks start as a full ring (approved).
- `panels.html`: option B, the timer steps aside, was picked.
- `stats-settings.html`: stats and settings content (approved).
- `chimes.html`: the generated chimes; the two-note chime was picked.
