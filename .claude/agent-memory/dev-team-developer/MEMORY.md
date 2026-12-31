# Developer lessons

## Did well

- 2026-12-31 (#141, edit account dialog): kept only the fields the user changed (a draft over the
  saved values) instead of copying saved values into state. It fixed the refused save and also a
  color from another tab being overwritten. Next time: for edit forms, start from a draft, and test
  a value that changes elsewhere while the form is open. The reviewer broke the code five ways and
  the tests caught each one.

## Got wrong

- 2026-12-31 (#141, `Modal` `onCancel`): missed that tapping the error toast over the reopened
  dialog drops the kept values. Radix Dialog counts a toast mounted outside it as a tap outside.
  My browser check only tapped an empty spot. Next time: when a dismiss has side effects, also tap
  whatever is on screen above the dialog, toasts first. Accepted as a known issue; don't fix it
  unasked.
