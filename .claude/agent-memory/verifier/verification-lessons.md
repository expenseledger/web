---
name: verification-lessons
description: What past verification rounds caught or got wrong, and what to do next time
metadata:
  type: feedback
---

## Did well

- 2026-12-31: Found long one-word account names cut off on the Home card by trying
  unusual names at 390px and comparing with origin/main.
  **Why:** all checks passed; only normal names had been tried.
  **How to apply:** for any text in a changed layout, try a long name with spaces and
  one without, on the branch and on origin/main.
- 2026-12-31: Found that closing an error toast also dropped the values a dialog had
  kept (accepted as a known issue).
  **How to apply:** after a refused save, also try the toast while the dialog is open.

## Got wrong

- 2026-12-31: Called "typed values lost after a refused save" pre-existing without
  running origin/main. The branch had caused it; the reviewer caught it.
  **Why:** the diff seemed not to touch that code, but a new reset on open did it.
  **How to apply:** write "pre-existing" only after running the same steps on
  origin/main (a `git archive` copy in the scratchpad works). Otherwise write
  "not compared with main".
