---
type: ops
tags: [tooling, testing]
sources: [package.json, scripts/ui-check.mjs, scripts/swipe-check.mjs, src/mock/mockAuth.ts, jest.config.json, babel.config.json, src/setupTests.ts, src/tests/, eslint.config.js, .prettierrc]
updated: 2026-12-23
---

# Build and Test

| Task | Command |
|---|---|
| Dev server (port 3000, opens browser) | `yarn start` |
| Dev without a backend | `yarn start` with `VITE_SERVER_URL=/mock/graphql`: the v3 mock, seeded with Cash and Bank (from `initializeUser`) and Euro, in memory until restart |
| …and without Firebase | add `VITE_MOCK_AUTH=true`: app code gets a signed-in mock user (see "Mock sign-in" below) |
| UI check | `yarn ui-check [routes…]` (see "UI check" below) |
| Swipe check | `yarn swipe-check` (see "Swipe check" below) |
| Claude Code hook tests | `yarn test:hooks` (`node --test`; Jest's `roots` is `src/` so `yarn test` skips them) — [[Claude Code Setup]] |
| Type-check | `yarn compile` |
| Prod build (`tsc && vite build` → `build/`) | `yarn build` |
| Preview build | `yarn preview` |
| Tests | `yarn test` / `yarn jest path/to/file.test.tsx` / `-t "name"` |
| Lint / fix | `yarn lint` / `yarn lint:fix` (ESLint on `./src/`, minus generated `src/service/model/gql/`; runs in CI since 2026-12-16, see [[Tech Stack]] for the TS 6 shim) |
| Format | `yarn format` (Prettier) |
| Regenerate GraphQL types | `yarn gen-gql-model` — [[GraphQL Codegen]] |
| Release | `yarn release` (release-it) — [[CI and Deployment]] |

## Tests

- Jest 30, `jsdom`, Babel transform (`babel.config.json`: env, TS,
  React presets). `transformIgnorePatterns` lets `jotai` be transformed.
- CSS/SCSS mapped to `src/tests/__mocks__/styleMock.js`.
- `src/setupTests.ts`: jest-dom matchers, global `React`, stub
  `ResizeObserver`.
- Coverage: every base component ([[Base Components]]), `AccountCard`
  (snapshot), every service and helper, `apolloLink`/`unauthorizedLink`,
  and the Home, More, Layout, Report, Account/Category settings, SignIn
  and TransactionList screens. **No tests for** `PageSetting` and the
  [[Bottom Menu]] (2026-12-16: 42 suites, 176 tests).
- Service tests replace `src/lib/apollo` with `src/tests/mock/mockClient.ts`:
  a real Apollo client on a `SchemaLink` (with validation) over the
  in-memory API v3 in `src/mock/mockV3.ts`, so the real documents run
  against the schema. Call `resetMockV3()` in `beforeEach`; spy on
  `mockClient.query`/`mutate` to force failures. Also mock
  `common/utils.log` (2026-10-19).
- The mock (`src/mock/mockV3.ts`) follows the backend's rules: balances,
  validation order, error codes, paging (≤ 50, offset cursors), and
  whole-day date filters. Keep it in step with [[API v3]].

## Mock sign-in

`VITE_MOCK_AUTH=true` (dev server only) turns on the `mock-auth` plugin in
`vite.config.ts`. It resolves `firebase/auth` imports *from `src/`* to
`src/mock/mockAuth.ts`. Libraries still get the real module, and the
production build never includes it. The shim re-exports the real module
but overrides two functions:

- `getAuth` returns a fake `auth` whose `currentUser` is "Mock User",
  with `getIdToken() → "mock-token"`.
- `onAuthStateChanged` reports that user right away. `signOut` clears it
  and notifies listeners.

Pair it with the mock API, which ignores the token. No `.env` and no
Firebase project are needed. The sign-in screen itself still needs real
Firebase.

## UI check

`yarn ui-check` (`scripts/ui-check.mjs`) works like this:

1. Starts Vite on port 3100 with the mock API and mock sign-in.
   Vite is run directly, not through `yarn`: killing `yarn` left Vite on
   the port and broke the next run (fixed 2026-12-23).
2. Opens each screen in headless Chromium at 390×844, with service
   workers blocked: `/`, `/more`, `/report`, `/account/setting`,
   `/category/setting`, `/page/setting`, and the first mock account's
   transaction list.
3. Waits for "Loading..." to go, then saves a full-page screenshot to
   `.ui-check/` (git-ignored).
4. Fails on a page error, a console error, a redirect, or a screen still
   loading after 10s.

Options and setup:
- Pass routes as arguments to check only those.
- `--base URL` reuses a server you started; it must run with the mock
  env.
- Needs Chromium: run `npx playwright install chromium` once, or set
  `CHROMIUM_PATH`. In Claude cloud sessions, use
  `/opt/pw-browsers/chromium`.

The mock has no transactions, so the transaction list shows its "No
data" empty state. The [[Claude Code Setup]] `verifier` agent and
`CLAUDE.md`'s "Verifying your work" both use this check.

## Swipe check

`yarn swipe-check` (`scripts/swipe-check.mjs`) drives the Home account
carousel in a real browser. Jest replaces Swiper with a plain list, so
no Jest test can catch a swipe bug.

1. Starts Vite on port 3101 with the mock API and mock sign-in (its own
   process group, so stopping it also ends Vite, not just `yarn`).
2. Sets the mock to 2 accounts, then 3, deleting or adding accounts.
3. At 390×844 with touch, drags the carousel forward 4 times, then back
   4 times. Each swipe must move exactly one account, wrapping around.
4. On failure, saves `.ui-check/swipe-<n>-accounts.png`.

`--base URL` and `CHROMIUM_PATH` work as in the UI check. It changes the
mock's accounts, so restart a reused server afterwards.
