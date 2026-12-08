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
- **Tests** import `describe`, `it`, `expect` and `vi` from `vitest` explicitly; globals are off.
