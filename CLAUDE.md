# newty

A calm Pomodoro focus timer: a ring you can turn, tasks, stats and settings, all stored in the browser. Design and plan live in `docs/superpowers/`.

## Stack

Vite 8, React 19, TypeScript 7 (strict), Tailwind CSS 4, Zustand 5, Vitest 5 with jsdom and Testing Library, oxlint, `vite-plugin-pwa`. Node 24 (`.nvmrc`).

## Scripts

- `npm run dev`: dev server on http://localhost:5173
- `npm test`: runs Vitest once with `TZ=America/New_York` (date tests cross a daylight-saving change, so the zone must be fixed)
- `npm run lint`: oxlint (the Vite template's linter). `any` and non-null assertions are errors.
- `npm run typecheck`: `tsc -b`
- `npm run build`: type check, then production build to `dist/`

## Conventions

- **Colors and fonts** are Tailwind tokens defined once in `src/index.css`. Each token points at a `--nt-*` variable with a light value on `:root` and a dark value on `.dark`, so one class such as `text-ink` works in both themes. Don't put hex values in components.
- **Copy** lives in `src/content/copy.ts`, and sample data in `src/content/sample.ts`. Components don't hardcode strings.
- **Rules** (timer, stats, dates) are plain functions in `src/timer/` and `src/stats/`, tested without React.
- **State** lives in small Zustand stores in `src/store/`.
- **Adding a setting** needs no version bump: add it to `Settings`, `DEFAULT_SETTINGS` and the `isSettings` guard. The settings store's `fillMissing` fills the new field with its default in data saved before it existed. Without that step, the guard would reject the old data and reset every setting.
- **Saved data has a version** (`STORAGE_VERSION` in `src/store/persistOptions.ts`). Today `migrate` resets any mismatch to defaults, which is only safe while v1 is the only version. Before the first bump, make sure a tab still running old code can't read newer data as unknown and overwrite it: refuse to migrate or write over a newer version, and reload instead. An open tab keeps running the old build until it reloads.
- **Tests** import `describe`, `it`, `expect` and `vi` from `vitest` explicitly; globals are off.
- **Theme** is the `dark` class on `<html>`, set by `src/hooks/useTheme.ts`. An inline script in `index.html` applies the same rule before first paint so dark mode doesn't flash light; change both together.
- **Custom utilities** in `src/index.css` (`@utility`) need names that don't start with a token's prefix: `text-glow` would also set `color` from the `glow` color token, which is why the digit glow is called `halo`.
- **Fake timers with Testing Library:** fake only what the code under test uses, e.g. `vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })`. Testing Library waits on a real `setTimeout` after each user-event action and can only advance Jest's fake timers, so faking `setTimeout` makes those tests hang.
- **Today's date** in components comes from `useToday` (`src/hooks/useToday.ts`), never `new Date()` during render: oxlint's purity rule rejects that, and the hook also rolls over at midnight so a panel left open overnight moves on.
- **Accent-colored text** uses `text-emphasis`, and **focus outlines** use `outline-ring`; neither uses `focus`. `focus` is the timer ring's accent (pink in dark mode, indigo in light) and isn't checked for text contrast; `emphasis` is a deeper shade that is. `src/test/focusRing.test.ts` checks the outline contrast in both themes and that no component outlines with `focus`.
- **Focus outline classes** come from `src/components/focusRing.ts`: `FOCUS_RING` normally, or `FOCUS_OUTLINE` plus an offset class. The theme switch writes its own because it outlines with `has-focus-visible`.
- **Saved data goes through `getSafeStorage`** (`src/store/safeStorage.ts`), which falls back to memory when site data is blocked. Without it zustand leaves `store.persist` off the store and `rehydrate()` crashes.
- **Text fields** need `pointer-coarse:text-base` (16px). iOS Safari zooms the page when a focused field's text is smaller. Don't stop it with `maximum-scale` in the viewport tag, which also blocks pinch zoom in some browsers.
- **Phone panel animations** (`src/components/panels/usePanelPresence.ts`): on phones a panel fades and rises in, and on close it stays mounted (inert) while it fades out, until its own `animationend` arrives. Desktop and reduced motion get no fade, and so no `animationend`: the hook checks the same media query and closes at once. Each fade out has its own `@keyframes`; reversing an animation that has already run jumps to its end instead of playing. jsdom has no `AnimationEvent`, without which React never fires `onAnimationEnd`, so `src/test/animationEvent.ts` adds one before React DOM loads.
- **Ticking numbers** go through `ClockText`, which puts each digit in a 1ch slot. Lexend has no tabular figures, so `tabular-nums` does nothing, and a centred number would shift sideways each time it changes. Anything that comes and goes near the clock (like the drag hint) sits outside the layout flow, so the clock never moves.
- **The mini bar** is one stretched "back to timer" button with the focus/pause button layered above it as a sibling, never nested.
- **Dialogs** build on `src/components/dialogs/Dialog.tsx`, a native `<dialog>` opened with `showModal()`: the browser traps focus, makes the page inert and turns Escape into a `cancel` event, which Dialog hands to `onClose`. Keyboard shortcuts pause while any dialog is open. jsdom has no `showModal()`, so `src/test/setup.ts` stubs it, and tests fire `cancel` themselves to stand in for Escape.
- **Ending a session** goes through `completeSessionIfDue` (`src/engine/completeSession.ts`) only. `useSessionEngine` calls it from three signals, because none is reliable alone:
  1. the chime's silent marker node ending on the Web Audio clock: on time even in background tabs, but only once audio has been unlocked by a click or key press;
  2. a fallback `setTimeout` 250 ms after `endsAt`: works without audio, but browsers throttle timers in background tabs;
  3. `visibilitychange`: catches up when the tab comes back.

  Every signal fires once, so while a session runs the engine also checks the in-memory timer every second, in case a signal arrived before `Date.now()` reached `endsAt` (a wall clock that stepped back after waking). And when a session is already running before audio is unlocked (a reload mid-session), the engine schedules the chime again through `scheduler.onReady` after the first click, tap or key press. `unlockAudioOnFirstGesture` keeps listening until the context is running, because a touch only counts as a gesture on `pointerup`.

  The audio clock also stops while the computer sleeps, so a chime whose audio time has fallen more than a few seconds behind is rescheduled mid-session, or rung at once if the session has already ended.

  The engine cancels the chime only while `Date.now()` is short of `endsAt`, or when it is badly late (above), so pause, reset and skip silence it but a finished session always rings, whichever signal ended it. The audio clock runs a little behind `Date.now()` (a new AudioContext reads 0 until the sound hardware starts, and the two clocks drift), so in a visible tab the once-a-second check usually ends the session 100–200 ms before the marker fires. Cancelling on every completion silenced the chime in visible tabs while it still played in hidden ones, where Chrome delays timers.
  On load it also runs once with `stale: true`, to close a session that ended while the tab was shut, without auto-starting the next one or notifying. Several signals can fire for one session, and every open tab runs the same engine, so completion must stay idempotent: it first reloads the stores from localStorage, then checks that the session is due and that `lastRecordedSessionId` isn't this session before recording anything.

## PWA

- `vite-plugin-pwa` (in `vite.config.ts`) builds the web manifest and a Workbox service worker that precaches the app, so newty installs and works offline. `registerType: 'autoUpdate'` means a new deploy takes over on the next load.
- `workbox.globPatterns` must include `woff2`. Without it the Lexend font isn't precached and the app falls back to system fonts offline.
- The icons in `public/` are generated from `public/favicon.svg` and committed. After changing the SVG, run `npx @vite-pwa/assets-generator@2` from the repo root; it reads `pwa-assets.config.js`. The generator is deliberately not a dependency.
- The service worker only exists in production builds. To try it, run `npm run build && npm run preview`, then use DevTools → Application → Service workers → Offline and reload.

