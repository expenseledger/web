# Reviewer lessons

## Did well

- **2026-12-31, layout changes (plan #141):** rendered the old and new markup side by side in
  Chromium with the real Radix stylesheet and measured the text. It proved a long name without
  spaces was clipped, which jsdom can't show. Next time: when a block becomes a flex item, try a
  long unbroken word at 390px.
- **2026-12-31, "resets on open/close" logic:** followed the refused-save path, not only cancel,
  and compared it with `origin/main`. Typed values were lost only on the branch, so it was a
  regression, although the verifier first called it pre-existing. Next time: check success,
  refusal, cancel and outside tap separately, and read the old code before saying "pre-existing".
- **2026-12-31, reviewing fixes:** copied the tracked files (no env files) to the scratchpad, put
  the old code back there and ran the new tests against it. This shows whether they fail without
  the fix, without touching the shared folder. Using the running app there also found that tapping
  a toast over a dialog counts as an outside tap (accepted as a known issue).
- **2027-01-02, tests with several assertions (plan #149):** put back one old line at a time, not
  the whole old code. The test failed on the old code through its first assertion, which hid that
  the second could never fail: jsdom's `getComputedStyle` returns `""` for a padding with `env()`.
  Next time: break each assertion on its own, even when the plan dictates the test.

## Got wrong

- **2026-12-31, bad stored values:** noted that a literal `null` in localStorage crashes the cards,
  but only under "checked, no problem found". The verifier reported it as blanking the app. Next
  time: list a crash I know of as a CONCERN with its likelihood, so the lead can decide.
