# CLAUDE.md

Expense Ledger web: a mobile-first PWA (React 19, Vite, TypeScript 7,
Radix Themes, Jotai, Apollo Client) on **API v3**, with Firebase Auth.

Project knowledge lives in the Obsidian wiki at `Ledger App/`. Follow its
schema in `Ledger App/CLAUDE.md`.

- Before answering questions about this codebase, read
  `Ledger App/wiki/index.md`, then the relevant pages.
- After learning something non-obvious or changing behavior covered by a
  page, update the wiki (pages, `index.md`, `log.md`).

## Commands

| Task | Command |
|---|---|
| Dev server (port 3000) | `yarn start` |
| Dev with no backend or Firebase | `VITE_SERVER_URL=/mock/graphql VITE_MOCK_AUTH=true yarn start` |
| Lint / fix | `yarn lint` / `yarn lint:fix` |
| Tests | `yarn test`, one file: `yarn jest src/tests/x.test.tsx` |
| Type-check / build | `yarn compile` / `yarn build` |
| UI check (screens + screenshots) | `yarn ui-check [routes…]` |
| Swipe check (Home account carousel) | `yarn swipe-check` |
| Regenerate GraphQL types | `yarn gen-gql-model` |

## Verifying your work

Before you report a task as done, run the checks below and paste their
final lines.

- `yarn lint` ends with `0 errors` (2 `exhaustive-deps` warnings are known).
- `yarn test` ends with `Tests: N passed, N total`, with no failed suites.
- `yarn build` ends with `files generated` (the PWA step).
- If the change touches anything visible: `yarn ui-check` ends with
  `UI check passed.` Open the screenshots in `.ui-check/` and check that
  the change looks right. In a cloud session, set
  `CHROMIUM_PATH=/opt/pw-browsers/chromium`.
- If the change touches the Home account carousel: `yarn swipe-check`
  ends with `Swipe check passed.` Jest replaces Swiper with a plain list,
  so only this check catches swipe bugs.

If a test fails, fix the code, not the test. For a bug fix, write the
failing test first and confirm it fails for the expected reason. Then fix
the bug without editing that test.

## Plans

For a change to more than one file, or any change in behavior, start in
plan mode. Once the plan is approved, save it as a GitHub issue, not a
file: title `Plan: <change title>`, label `plan`, body in the format of
`.github/ISSUE_TEMPLATE/plan.md`, with a `Branch:` line. Never commit a
plan file. In a cloud session only `gh api` works (`gh issue` is
refused): `gh api repos/expenseledger/web/issues -f title=… -F body=@file
-f 'labels[]=plan'`. The repository is public, so a plan never holds
secrets, env values or internal hostnames.

If the work departs from the plan, edit the issue body and add a comment
saying what changed and why. The PR description links the plan with
`Closes #N`.

## Conventions

- GraphQL calls go only through `src/service/*`. Services **don't throw**:
  they return `[]`, `null` or `{ isSuccess: false }`. Callers check that
  value instead of using try/catch. Send amounts through `roundMoney`.
  See the wiki pages Service Layer and Notifications.
- `src/service/model/gql/` is generated: run `yarn gen-gql-model`, never
  edit it by hand.
- `src/mock/mockV3.ts` mirrors the backend's rules. If the API contract
  changes, update the mock in the same change.
- UI: use Radix Themes and the wrappers in `src/components/bases/`, and
  design for a phone screen first.
- Tests go in `src/tests/`, mirroring `src/components/`. Service tests run
  the real documents against `src/tests/mock/mockClient.ts`; call
  `resetMockV3()` in `beforeEach`.
- Prettier: 4 spaces, double quotes, width 100. A hook formats every file
  you edit.
- Never read env files (`.env`, `.env.*`): deny rules and a hook block
  it. `.sample.env` lists the variable names; ask the user for values.
  Only reads are blocked, so mentioning `.env` in a commit message,
  `echo` or a heredoc written to a file is fine. For a recursive grep,
  add `--exclude='.env*'`, or use the Grep tool. Python or Node code that
  names an env file is treated as a read.
- PR descriptions use `## Problem` / `## Summary`. Say how the change
  was verified, and link the plan issue with `Closes #N`.

## Things Claude gets wrong

When Claude makes the same mistake twice, add the correction here.

- The app runs on **API v3**, not Postgraphile/v2. Anything describing v2
  is history (see the wiki pages GraphQL API and API v2 Backend).
- `typescript-6` exists only so ESLint can run
  (`eslint-typescript6.cjs`). `tsc` is TypeScript 7. Don't "fix" either one.
- `yarn lint:fix` also rewrites files outside your change. Revert anything
  outside your change, and never edit generated files.
- Dates sent to v3 must be valid dates. An invalid default date once broke
  every add on v3 (wiki log, 2026-10-19).
- Toasts mount once in `App`, so they show over loading screens. Don't
  mount `<Toast>` inside screens.
