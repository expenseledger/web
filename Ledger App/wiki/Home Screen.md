---
type: screen
tags: [ui, screen]
sources: [src/components/Home.tsx, src/components/AccountCard.tsx, src/components/AccountArrange.tsx, src/common/useLongPress.ts]
updated: 2026-12-31
---

# Home Screen

Route `/`. The fast path: **add an expense** in a few taps.

- **Account carousel**: Swiper (pagination, no loop) of `AccountCard`s. The
  neighbour cards peek in from the page gutter: the Swiper overflows into a
  `Box mx="-6" px="6"` that clips it, so `-6`/`6` must match the
  `Container px` in `Layout`. The dots sit below the card. Only the
  selected card shows its balance (others animate to 0 via `react-spring`).
  Initial slide = `backToHomeParam.accountId` if present
  ([[Routing and Layout]]). Cards follow `orderedAccountsState`
  ([[State Management]]). The selected account is held by **id**, not
  index (2026-12-22), so reordering keeps it.
- **No `loop`**, by the user's choice (2026-12-31). Together with
  `centeredSlides` it loses quick flicks or lands on the wrong card with
  two or three slides ([[Known Issues]] 17). `loop` without
  `centeredSlides` worked in a trial.
- **Card look**: Radix colors and layout, with money icons from
  `lucide-react` (2026-12-27; Radix has few money icons). `cardThemes` in
  `AccountCard.tsx` pairs 12 Radix colors with 12 icons: background is
  step 5, text step 12 (`highContrast`), icon step 7. A test checks that
  text contrast is at least 4.5:1 in light and dark.
  `useCardTheme(account.id)` gives the color chosen in
  [[Settings Screens]], else `cardThemeFor` hashes the id, so an account
  keeps its color and icon when the list changes; two accounts can share
  one. The icon
  doesn't follow the account's type, so avoid icons that name one type or
  currency (a credit card, `$`). A negative balance reads `-฿1,234.00`.
- **Arrange view** (2026-12-22): hold a card 500 ms (`useLongPress`;
  moving 10 px cancels, so swipes don't trigger it), or press Enter/Space
  on it. The carousel becomes `AccountArrange`: a strip of name-only
  cards, about 3.5 in view, no loop. dnd-kit: touch picks up after a
  250 ms hold, mouse after 5 px, keyboard with Space + arrows. Dragging
  near an edge scrolls the strip. Each drop saves the order; **Done**
  returns to the carousel on the same account.
  - The lifted card is drawn by `DragOverlay`. Without it, the dragged
    card's transform widened the strip and auto-scroll ran on forever.
  - The strip has no CSS scroll snapping (2026-12-23). On a reorder the
    browser re-snapped to the card it was on, so the strip scrolled away
    and hid a card dropped in the first slot.
  - The strip uses the same color per account as the carousel
    (`useCardTheme`), so a card keeps its color when moved.
- **Accessibility** (2026-12-24): only the selected card is focusable.
  Swiper ignores native scrolling, so tabbing to an off-screen card
  showed it without selecting it. The card's label includes its balance,
  because `aria-label` replaces the card's text. The arrange view passes
  its own `announcements`; dnd-kit's defaults read out account ids.
- Links for the selected account: **Transactions** →
  [[Transaction List Screen]], **Report** → [[Report Screen]] (passes
  `accountId` in router state).
- Form: Amount (with currency prefix), Date (default today), Category
  (EXPENSE and ANY [[Category|categories]]), Description (optional).
- **Add** → `addExpense` ([[Service Layer]]); on success patches the
  balance ([[Balance Sync]]), toasts, clears amount/description.
- **More** → [[More Screen]], carrying the current form values in router
  state (`accountId`, `categoryId`, `amount`, `date`).

The picked category is held by id; with none picked, the first option
(the one the dropdown shows) is used.
