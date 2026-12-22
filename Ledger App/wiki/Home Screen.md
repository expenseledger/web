---
type: screen
tags: [ui, screen]
sources: [src/components/Home.tsx, src/components/AccountCard.tsx]
updated: 2026-12-23
---

# Home Screen

Route `/`. The fast path: **add an expense** in a few taps.

- **Account carousel**: Swiper (loop, pagination) of `AccountCard`s. Only
  the selected card shows its balance (others animate to 0 via
  `@react-spring/web`). Initial slide = `backToHomeParam.accountId` if present,
  else the first account ([[Routing and Layout]]).
- **No `centeredSlides`**: with loop and 3 or fewer slides, Swiper then
  moves two slides per forward swipe, so with 2 accounts a forward swipe
  lands on the same account. Every Swiper version from 12.2 to 14.5 does
  this. Slides are full width, so centering changed nothing on screen.
  `yarn swipe-check` guards it ([[Build and Test]]).
- Links for the selected account: **Transactions** →
  [[Transaction List Screen]], **Report** → [[Report Screen]] (passes
  `accountId` in router state).
- Form: Amount (with currency prefix), Date (default today), Category
  (EXPENSE and ANY [[Category|categories]]), Description (optional).
- **Add** → `addExpense` ([[Service Layer]]); on success patches the
  balance ([[Balance Sync]]), toasts, clears amount/description.
- **More** → [[More Screen]], carrying the current form values in router
  state (`accountIdx`, `categoryId`, `amount`, `date`).

The picked category is held by id; with none picked, the first option
(the one the dropdown shows) is used.
