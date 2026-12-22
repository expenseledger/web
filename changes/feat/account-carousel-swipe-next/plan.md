# Plan: Account carousel swipes forward one account at a time

Status: approved

## Goal
On Home, swiping the account carousel left shows the next account. Today,
with 2 or 3 accounts, each forward swipe moves two slides, so 2 accounts
land back on the same one.

## Files that change
- `scripts/swipe-check.mjs` (new): starts the mock dev server like
  `ui-check`, leaves 2 accounts, drags the carousel forward and back at
  phone size, and fails unless each swipe changes the account. Then it
  repeats with 3 accounts.
- `package.json`: add `"swipe-check": "node scripts/swipe-check.mjs"`.
- `src/components/Home.tsx`: drop `centeredSlides` (cause, since loop plus
  centering on 3 or fewer slides skips a slide) and fall back to
  `initialSlide` 0 when no account matches (today it is -1).
- `CLAUDE.md`: add `yarn swipe-check` to Commands and to "Verifying your
  work" for carousel changes.
- Wiki: `Home Screen.md` (why there is no centering, the swipe check),
  `log.md` (`fix | …`), and a `Known Issues` item if one matches.
- `changes/feat/account-carousel-swipe-next/plan.md`: this plan.

## Order of work
1. Write `scripts/swipe-check.mjs`. Run it on `main`'s Home and paste the
   failure: with 2 accounts, forward swipes stay on the first account.
2. Lock the tests (`touch .claude/tests-locked`). The hook covers only
   `src/tests/`, so also leave the script itself unchanged.
3. Fix `Home.tsx`. Rerun the swipe check until it passes with 2 and 3
   accounts in both directions.
4. Unlock, update CLAUDE.md, the wiki and the plan, then verify.

Departure: the red run left vite running on port 3101, because killing
the spawned `yarn` doesn't end its vite child. After unlocking, the
script starts vite in its own process group and stops the whole group.

## Risks
- Mouse drags in mobile emulation stand in for touch. They reproduced
  the bug the same way the Firefox recording shows it.
- Removing centering could shift the card if a slide is ever narrower
  than the carousel. Today each slide is full width; the screenshot
  confirms it.
- Not chosen: upgrading Swiper (every version from 12.2 to 14.5 has the
  bug), duplicating slides (it breaks the pagination dots and
  `realIndex`), and the Jest settings test (it only checks the options).

## Proof
- `yarn swipe-check` fails before the fix and passes after.
- `yarn lint`, `yarn test` and `yarn build` pass. `yarn ui-check /`
  passes and the Home screenshot looks the same.
