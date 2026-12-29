---
name: open-pr
description: >-
  Opens a pull request for a finished branch of this app: runs the checks,
  takes phone-size screenshots of the screens that changed, pushes, and
  writes the description. Use it when the user asks to open, create, raise
  or submit a PR, "ship this branch", "push it and make a PR", or to add or
  retake screenshots for an existing PR. Not for writing code, reviewing a
  PR, or merging.
---

# Open a PR

Use it only when the user asks for a PR: opening one pushes the branch.

## 1. Check the branch

- Work in the branch's worktree (`git worktree list`). Leave `.idea/`
  changes uncommitted. If other work is uncommitted, ask before going on.
- `git fetch origin main`, then
  `git merge-tree --write-tree HEAD origin/main` to find conflicts. Also
  look for open PRs that touch the same files (`gh pr list`).
- Run the `CLAUDE.md` checks and keep their final lines for the
  description.

## 2. Take the screenshots

Skip this if nothing visible changed. Cover only screens that look
different from `origin/main`: compare the JSX and styles first.

Write a scenario in the scratchpad and run it from the worktree root:

```js
// scenario.mjs: accounts to add, then the steps
export const accounts = [{ name: "Travel", amount: 850, currency: "USD" }];
export default async ({ page, base, shot, hold, drag }) => {
    await page.goto(base);
    await hold(page.locator(".swiper-slide-active [role=button]"));
    await shot("1-arrange");
};
```

```sh
node .claude/skills/open-pr/scripts/pr-shots.mjs <scenario.mjs> <topic>
```

It runs the app on the mock backend and saves to `.git/pr-shots/<topic>/`
in the main checkout. It fails on page and console errors. `shot` waits
for animations such as the balance count-up; pass `{ settle: 0 }` to
capture a drag midway.

Open every image with Read. Look for bugs as well as bad shots. If you
find a bug, tell the user and don't fix it until they agree; if the PR
goes ahead, list it under "Known issues".

## 3. Push and open

`git push -u origin <branch>`, then `gh pr create --body-file`. If a PR is
already open, use `gh pr edit` and keep images the user has uploaded.

```markdown
## Problem
## Summary
## Known issues        (only if there are any)
## Screenshots         (table with one _file-name.png_ placeholder per shot)
## Verification        (final line of each check, what you tried in the
                        browser, and what you did not check)
```

- Nothing goes above "Problem". Say what the user sees, with an example;
  for a bug, end with the root cause.
- `Closes #N` goes at the end of "Summary".

The user uploads the images: never upload or commit them.

## 4. Report

Give the PR link, the screenshot folder and file names to drag in, and
any known issues or overlapping PRs. Never merge.
