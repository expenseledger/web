---
name: fix-bug
description: Test-first bug fix for the Expense Ledger web app. Use it whenever the task is to fix a bug, a regression, wrong behavior, an error toast, a crash or a "doesn't work" report. Do not use it for new features or refactors.
---

# Fix a bug test-first

The test proves the bug, and the fix must make it pass without changing
it. Tests stay locked while you fix.

1. **Reproduce.** Find the smallest path that shows the bug: a service
   call, a component render or a screen. For UI bugs, try
   `yarn ui-check <route>` on the mock backend first. Read the wiki page
   for the area (`Ledger App/wiki/index.md`) and check whether
   `Ledger App/wiki/Known Issues.md` already lists the bug.
2. **Write the failing test** in `src/tests/`, mirroring the source path.
   - Services: run the real documents against
     `src/tests/mock/mockClient.ts`. Mock `../../lib/apollo` and
     `../../common/utils`, and call `resetMockV3()` in `beforeEach` (copy
     the setup from `src/tests/service/categoryService.test.ts`).
   - Components: use Testing Library. Pass `isTest` to the auth guards.
     Reuse `src/tests/bases/testUtils.tsx`.
   - Name the test after the expected behavior, not after the bug.
3. **Confirm it fails for the right reason.** Run `yarn jest <file>`. The
   failure must show the bug, not a typo, a missing mock or an import
   error. Paste the failure.
4. **Lock the tests:** `touch .claude/tests-locked`. While it exists, the
   PreToolUse hook blocks edits under `src/tests/` and to `*.test.*`
   files. If you find that the test itself is wrong, stop and tell the
   user. Don't remove the lock to get around it.
5. **Fix the code.** Make the smallest change that makes the test pass.
   Follow `CLAUDE.md`: services don't throw, amounts go through
   `roundMoney`, and the mock stays in step with the backend.
6. **Unlock:** `rm .claude/tests-locked`.
7. **Verify** as described under "Verifying your work" in `CLAUDE.md`:
   lint, test and build, plus `yarn ui-check` if the change is visible.
   For a fix that spans several files, run the `verifier` subagent.
8. **Record it.** Add an entry to `Ledger App/wiki/log.md` (`fix | …`)
   and update the page for the area. Resolve the matching
   `Known Issues` item if there is one. In the PR description, give the
   Problem, the root cause, and the test that now passes.
