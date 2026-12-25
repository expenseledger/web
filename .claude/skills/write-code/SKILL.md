---
name: write-code
description: >-
  How to write code in this app: place the change, TDD pacing, test-first
  bug fixes with locked tests, and small gitmoji commits made as you go.
  Use it every time you are about to write or change code (production or
  test): features, bug fixes, regressions, crashes, error toasts, "doesn't
  work" reports, refactors, API changes, or "just a small tweak". Use it
  even when the user doesn't mention tests or commits.
---

# Write code

`CLAUDE.md` still applies (plans, conventions, verifying). This skill sets
the pace.

## 1. Place the change

Before any test, find where the behaviour belongs:

- **Service** (`src/service/*`): GraphQL calls; use the `api-v3-service`
  skill.
- **Helper** (`src/service/helper/*`, `src/common/*`): pure rules such as
  sorting, money and dates. Put logic here, where a plain unit test
  reaches it.
- **State** (`src/common/shareState.ts`): shared or persisted values;
  derive with an atom instead of copying state into components.
- **Component**: rendering and wiring only. Reuse `src/components/bases/`,
  then Radix Themes: lay out with `Flex`, `Grid` and `Box` props. Use
  styled-components only for visuals Radix has no prop for, such as
  gradients and transitions.

If the change is non-trivial, offer options with a recommendation and wait
for the user to pick.

## 2. Red–green–refactor

Work in the smallest slices that each add one behaviour:

1. **Red**: write one failing test, named after the behaviour. Run it with
   `yarn jest <file>` and check that it fails for the expected reason,
   not a typo, a missing mock or an import error.
   - Services: mock `../../lib/apollo` and `../../common/utils`; copy the
     setup from `src/tests/service/categoryService.test.ts`.
   - Components: use Testing Library and `src/tests/bases/testUtils.tsx`;
     pass `isTest` to the auth guards.
2. **Green**: write the least code that passes it. Run the affected test
   files.
3. **Commit** the slice: test and code together.
4. **Refactor** while green: split a component or helper doing two jobs,
   replace type branching with a lookup, lift logic out of components.
   Re-run tests, then commit the refactor on its own.

Skip a step that has nothing to do; don't invent a refactor.

## 3. Bug fixes

The test proves the bug, and the fix must pass it unchanged.

1. **Reproduce** along the smallest path: a service call, a render or a
   screen. For UI bugs, try `yarn ui-check <route>` first. Check
   `Ledger App/wiki/Known Issues.md` for the bug.
2. **Red** as in §2. Paste the failure; it must show the bug.
3. **Lock the tests**: `touch .claude/tests-locked`. The `protect-paths`
   hook then blocks edits to `src/tests/` and `*.test.*`. If the test
   itself is wrong, stop and tell the user why; never remove the lock to
   get around it.
4. **Fix** with the smallest change, then `rm .claude/tests-locked`.
5. **Commit** test and fix together as `:bug:`. For a fix across several
   files, run the `verifier` subagent before the last commit.
6. **Record** in the wiki `:memo:` commit: a `fix | …` entry in `log.md`,
   the area's page, and the resolved `Known Issues` item. In the PR
   description, give the problem, the root cause, and the test that now
   passes.

## 4. Commit as you go

Each commit holds one intent, compiles (`yarn compile`), and passes its
tests and `yarn lint` with 0 errors. Run the full `CLAUDE.md` checks
before the last commit of the task.

Message: `:gitmoji: summary` (gitmoji.dev shortcodes), lowercase,
imperative, no period, like `git log`.

- Subject: at most 72 chars including the shortcode; aim for ~50.
- Detail goes in a body after a blank line, wrapped at 72 chars. Add a
  body only when the why isn't obvious from the subject.
- A slice's test ships in its `:sparkles:` / `:bug:` commit;
  `:white_check_mark:` is only for tests of behaviour that already exists.
- Dependencies (`package.json` + `yarn.lock`) go in a `:heavy_plus_sign:`
  commit before the code that uses them.

Staging:

- Run `git reset -q` before staging each commit, so nothing the user
  staged slips in. Then stage explicit paths only. The tree has untracked
  and modified IDE files (`.idea/`) that never belong in a commit.

Order:

1. The approved plan (`changes/<branch>/plan.md`) as the first commit,
   `:memo:`.
2. The slices and refactors.
3. The wiki update for a change as its own `:memo:` commit, right after
   the code it describes. A change to `plan.md` goes in the commit of the
   work that departed from it.

Never push. The user reviews and ships.
