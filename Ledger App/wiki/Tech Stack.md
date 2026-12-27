---
type: concept
tags: [architecture, tooling]
sources: [package.json, eslint.config.js, vite.config.ts, babel.config.json, jest.config.json]
updated: 2026-12-27
---

# Tech Stack

| Concern | Choice |
|---|---|
| UI | React 19, TypeScript, React Compiler (babel plugin) |
| Build | Vite 8 (+ rolldown babel plugin), output `build/`, dev port 3000 |
| PWA | `vite-plugin-pwa` (autoUpdate, standalone) — see [[PWA]]; `vite-plugin-svgr` |
| Components | `@radix-ui/themes` (+ icons, toggle-group, toast) — see [[Base Components]] |
| Card icons | `lucide-react`, only for the balance cards ([[Home Screen]]); use Radix icons elsewhere |
| Styling | styled-components 6, SCSS (`src/index.scss`), `src/styles.css` |
| Animation | `motion` (page/menu transitions), `@react-spring/web` (card balances) |
| Carousels | `swiper` (account cards) |
| Charts | `recharts` — see [[Report Screen]] |
| Data | `@apollo/client` 4 + `graphql` — see [[Apollo Client]] |
| Codegen | `@graphql-codegen/cli` client preset — see [[GraphQL Codegen]] |
| State | `jotai` 3 — see [[State Management]] |
| Auth | `firebase` 12 + `@firebase-oss/ui-core` 7 — see [[Authentication]] |
| Dates | `dayjs` with utc/timezone plugins (`src/lib/dayjs.ts`) |
| Routing | `react-router-dom` 7 — see [[Routing and Layout]] |
| Tests | Jest 30 + jsdom + Testing Library, Babel transform — see [[Build and Test]] |
| Hosting | Vercel — see [[CI and Deployment]] |
| Package mgr | Yarn 4 (`yarn.lock`, `node-modules` linker), Node ≥ 22 (CI uses Node 26) |

Notes:

- Switched to npm on 2026-10-18 and back to Yarn 4 on 2026-10-21. Each
  lockfile was seeded from the previous one, so versions match (a newer
  `styled-components` changes class hashes and breaks the `AccountCard`
  snapshot).
- Lint on `main` (2026-12-16). `yarn lint` had been crashing, and CI
  didn't run it, so nobody noticed. Three causes, now fixed:
  - `@eslint/js` and `@eslint/eslintrc` were imported by
    `eslint.config.js` but not installed. Both are now dev dependencies.
  - typescript-eslint 8 refuses TypeScript 7. `typescript` stays on TS 7,
    so `tsc` and the build are unchanged. A dev dependency
    `typescript-6` (`npm:typescript@~6.0.3`) is used by ESLint alone:
    `eslint-typescript6.cjs`, imported first in `eslint.config.js`,
    redirects `require("typescript")` to it. Yarn `packageExtensions`
    can't do this, because typescript-eslint declares `typescript` as a
    peer. Remove the shim once typescript-eslint supports TS 7.
  - `eslint-plugin-react` calls `context.getFilename`, which ESLint 10
    removed. The config wraps its extends in `fixupConfigRules`.
  - `src/service/model/gql/` is ignored by lint, because it is generated.
- The unpushed `chore/tooling` branch ([[PR Split]]) solved the same
  problem differently: `@typescript/typescript6` + `@typescript/native`,
  and `@eslint-react/eslint-plugin` in place of eslint-plugin-react
  (described here before 2026-12-16). Pick one when that branch is
  rebased.
- `graphql` is on 17 (`^17.0.2`). An earlier note said it had to stay on
  16 for Apollo and codegen, but that no longer holds: build and tests
  pass on 17.
- `playwright` is a dev dependency for `yarn ui-check`
  ([[Build and Test]]).
- `rxjs`, `uuid`, `react-snowfall` are dependencies; `uuid` is used for
  toast ids ([[Notifications]]). `rxjs`/`react-snowfall` usage not found in
  `src/` (inferred: leftovers).
- The README lists "Batch update (timer)" as a feature; no such code exists
  now (inferred: removed or never built).
