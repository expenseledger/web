---
type: screen
tags: [ui, screen]
sources: [src/components/More.tsx]
updated: 2026-12-28
---

# More Screen

Route `/more`. Full transaction form with Radix `Tabs`: **Expense /
Income / Transfer**.

- Prefilled from [[Home Screen]] router state.
- Account section: one "Account" dropdown (used as `fromAccount` for
  expense and as `toAccount` for income), or "From"/"To" for transfer,
  both listing every account. Picking the account on the other side swaps
  the two, so they never match (2026-12-28). Shows the account balance.
  Both are held by **id** (2026-12-24): the order can change in another
  tab while this screen is open.
- Category options: the tab's type plus ANY ([[Category]]). Held by
  id, starting from Home's pick; when the tab change drops it, the
  first option is used, matching the dropdown.
- Changing the from-account sets `backToHomeParam` so the title link
  returns to that account.
- Validation: amount > 0; transfer from ≠ to ([[Transaction]]).
- Cross-currency transfer: when From and To differ in currency, a
  **Converted amount** field (in To's currency) appears and is sent as
  `convertedAmount` (2026-10-19; [[API v3 Data Model]]).
- Amounts show the selected account's currency symbol.
- Failure toasts explain v3 error codes ([[Notifications]]).
- After success patches balances ([[Balance Sync]]).

- To defaults to the account after From (wrapping); with one account
  there is none and a transfer is refused.

Its old bugs (date, unawaited submit, to-account default) are fixed
([[Known Issues]]). Tested in `src/tests/More.test.tsx` against the v3
mock.
