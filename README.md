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
