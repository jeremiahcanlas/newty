# newty

A calm focus timer you set by turning a dial. Tasks, stats and settings open beside it, and everything stays in your browser.

**Live:** https://newty-focus.netlify.app

![newty in dark mode: the focus dial on the left, the stats panel with a 7-day chart on the right](docs/screenshot-dark.png)

## Features

- **A dial for a timer.** Drag the ring, or use the arrow keys, to set the focus length from 1 to 60 minutes. The arc glows steadily (indigo in light mode, pink in dark), and while a session runs the glow behind the numbers pulses slowly. Breaks start as a full ring (blue in dark mode, teal in light) that drains.
- **Focus, short and long breaks,** with the next session starting on its own if you want it to.
- **A two-note chime** made in the browser with Web Audio, so there's no sound file. Desktop notifications fire too, when the tab is in the background.
- **Tasks.** Pick what you're working on, and each finished focus session counts toward it.
- **Stats.** Today's focus time in a sentence, your streak, and a 7-day chart that can switch to a table.
- **A sample week on first visit,** so the stats aren't empty. It clears itself after your first real session, or right away with one click.
- **Keyboard shortcuts** (space, r, s, esc, ?), dark and light themes, offline use, and installing as an app.
- **Accessible.** The dial is a slider, and phase changes are announced. Dialogs are native `<dialog>`, and opening a panel moves focus into it.

<details>
<summary>Light theme</summary>

![newty in light mode with the stats panel open](docs/screenshot-light.png)

</details>

## Stack

- Vite 8, React 19, TypeScript 7 (strict)
- Tailwind CSS 4, with every color as a theme token
- Zustand 5 for state, saved to localStorage
- Vitest 5 and Testing Library, oxlint
- `vite-plugin-pwa` for the manifest and offline service worker
- Netlify, with a deploy preview for every pull request

## How it works

- **A timer that can't drift** ([`src/timer/timerRules.ts`](src/timer/timerRules.ts)). A running session stores the moment it ends, not a countdown, so time left is always `endsAt − now`. Throttled background tabs and slow intervals can't make it run slow, because every tick recomputes the time left from the clock. If a computer sleeps through the end, the session completes as soon as it wakes.
- **A chime that arrives on time** ([`src/audio/chime.ts`](src/audio/chime.ts), [`src/engine/useSessionEngine.ts`](src/engine/useSessionEngine.ts)). When a session starts, its chime is scheduled on the Web Audio clock, which keeps time even in a hidden tab. A silent marker node ends the session at the same instant. A timeout just after the end, a once-a-second check and a check when the tab becomes visible back it up for when audio isn't available. Ending a session ([`src/engine/completeSession.ts`](src/engine/completeSession.ts)) is idempotent, so all of them can fire safely.
- **Storage that copes with bad data and other tabs** ([`src/store/`](src/store/)). Each store saves with a version number and a validator, so unknown or corrupt data falls back to defaults instead of crashing the app. When another tab changes storage, its `storage` event reloads the stores. The session engine re-reads storage before recording, so two open tabs never count one session twice.
- **A sample week, then yours** ([`src/content/sample.ts`](src/content/sample.ts)). First-time visitors see a plausible week of stats and a few tasks, marked as sample data. Finishing a real focus session or pressing "clear sample" removes all of it.

## Conventions

**Where things live**

- **Colors and fonts** are Tailwind tokens defined once in [`src/index.css`](src/index.css). Each token points at a `--nt-*` variable with a light value on `:root` and a dark value on `.dark`, so one class such as `text-ink` works in both themes. Components never use hex values.
- **Copy** lives in [`src/content/copy.ts`](src/content/copy.ts) and sample data in [`src/content/sample.ts`](src/content/sample.ts). Components don't hardcode strings.
- **Rules** (timer, stats, dates) are plain functions in `src/timer/` and `src/stats/`, tested without React. **State** lives in small Zustand stores in `src/store/`.
- **Theme** is the `dark` class on `<html>`, set by `src/hooks/useTheme.ts`. An inline script in `index.html` applies the same rule before first paint so dark mode doesn't flash light; change both together.

**Saved data**

- **All storage goes through `getSafeStorage`** (`src/store/safeStorage.ts`), which falls back to memory when site data is blocked.
- **Adding a setting** needs no version bump: add it to `Settings`, `DEFAULT_SETTINGS` and the `isSettings` guard, and `fillMissing` fills it in for data saved before it existed.
- **Bumping `STORAGE_VERSION`** (`src/store/persistOptions.ts`): today `migrate` resets any mismatch to defaults, which is only safe while v1 is the only version. Before the first bump, make sure a tab still running old code reloads instead of overwriting newer data.
- **Ending a session** goes through `completeSessionIfDue` only. The chime, a fallback timeout and `visibilitychange` can all trigger it, and every open tab runs it, so it must stay idempotent. The comments in `src/engine/useSessionEngine.ts` explain why each signal is needed.

**Styling tricks**

- **Runtime values in CSS** are passed as one unitless custom property, e.g. `style={{ '--bar-percent': 40 }}`, and a class adds the units: `h-[calc(var(--bar-percent)*1%)]`. [`src/types/css.d.ts`](src/types/css.d.ts) types `--*` keys on `CSSProperties`, so no cast is needed. Everything else is a class.
- **Custom utilities** (`@utility` in `src/index.css`) need names that don't start with a token's prefix: `text-glow` would also set `color` from the `glow` token, which is why the digit glow is called `halo`.
- **Accent text uses `text-emphasis` and focus outlines use `outline-ring`**, never `focus`, which is the ring's accent and isn't checked for contrast. Outline classes come from `src/components/focusRing.ts`. `src/test/focusRing.test.ts` checks both.
- **Ticking numbers go through `ClockText`**, which puts each digit in a 1ch slot. Lexend has no tabular figures, so a centred number would otherwise shift sideways as it changes. Anything that comes and goes near the clock sits outside the layout flow.
- **Text fields need `pointer-coarse:text-base`** (16px). iOS Safari zooms the page when a focused field's text is smaller. Don't use `maximum-scale` instead; it blocks pinch zoom in some browsers.
- **Phone panels fade** in and out (`src/components/panels/usePanelPresence.ts`). On close a panel stays mounted, inert, until its `animationend`; desktop and reduced motion skip the fade and close at once.

**Components**

- **Dialogs** build on `src/components/dialogs/Dialog.tsx`, a native `<dialog>` opened with `showModal()`, which traps focus and turns Escape into `cancel`. Keyboard shortcuts pause while a dialog is open.
- **The mini bar** is one stretched "back to timer" button with the focus/pause button layered above it as a sibling, never nested.
- **Today's date** comes from `useToday`, never `new Date()` during render: the hook rolls over at midnight, and oxlint's purity rule rejects the alternative.

**Tests**

- Import `describe`, `it`, `expect` and `vi` from `vitest`; globals are off. `npm test` fixes `TZ=America/New_York` because date tests cross a daylight-saving change.
- Build test data with the typed factories in [`src/test/factories.ts`](src/test/factories.ts), so a type change breaks every fixture at once.
- With fake timers, fake only what the code uses, e.g. `vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })`. Testing Library waits on a real `setTimeout`, so faking it hangs the test.
- jsdom lacks `showModal()` and `AnimationEvent`; `src/test/setup.ts` and `src/test/animationEvent.ts` add them. Tests fire `cancel` themselves to stand in for Escape.

**PWA**

- `vite-plugin-pwa` builds the manifest and a Workbox service worker. `workbox.globPatterns` must include `woff2`, or the font isn't available offline.
- The icons in `public/` are generated from `public/favicon.svg`. After changing it, run `npx @vite-pwa/assets-generator@2`; the generator is deliberately not a dependency.
- The service worker only exists in production builds: try it with `npm run build && npm run preview`, then DevTools → Application → Service workers → Offline.

## Running it

Needs Node 24 (see `.nvmrc`).

```sh
npm install
npm run dev        # dev server on http://localhost:5173
npm test           # Vitest, once
npm run lint       # oxlint
npm run typecheck  # tsc -b
npm run build      # type check, then a production build in dist/
npm run preview    # serve the build; the service worker only runs here
```

## History

The first newty, from 2022, lives at [jeremiahcanlas/newty-legacy](https://github.com/jeremiahcanlas/newty-legacy). This version is a rewrite from scratch.
