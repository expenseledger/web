# Plan: Reorder accounts from a Home arrange view

Status: approved

## Goal
Hold an account card on Home to open an arrange view: a strip of small
cards (about 3.5 visible) to drag left and right. Dragging near an edge
scrolls the strip. The order is saved on this device and used app-wide.

## Files that change
- `package.json`: add `@dnd-kit/core`, `@dnd-kit/sortable`.
- `src/common/shareState.ts`: `accountOrderState` (`atomWithStorage`,
  account ids) and a derived `orderedAccountsState`.
- `src/service/helper/accountHelper.ts`: `orderAccounts(accounts, ids)`.
  Listed ids first, the rest A–Z after them; unknown ids are ignored.
- `src/components/Home.tsx`: read ordered accounts; track the selected
  account by id, not index; hold a card (~400 ms) to open arrange view.
- `src/components/AccountArrange.tsx` (new): no loop, opens on the
  current card, name-only cards, hold delay ~250 ms, edge auto-scroll,
  keyboard sensor, Done button. Saves the order on every drop.
- `src/components/AccountCard.tsx`: `user-select: none`,
  `-webkit-touch-callout: none`.
- `Layout.tsx` (balances drawer), `More.tsx` (pickers),
  `AccountSetting.tsx`: show the ordered list. The settings list sort
  by name is replaced.
- Wiki: Home Screen, Account, State Management, `index.md`, `log.md`.

## Order of work
1. Tests for `orderAccounts` (new/deleted ids, empty order = A–Z).
2. Helper and atoms.
3. Home: selection by id (existing Home tests still pass).
4. Arrange view and its tests: open on hold, keyboard reorder, Done
   keeps the selected account, order persists after remount.
5. Switch the other screens to the ordered list.

## Risks
- Hold on a card vs Swiper's swipe: the hold must cancel if the
  finger moves; riskiest step.
- jsdom can't test touch drag; tests use the keyboard sensor.
- Not taken: dragging in the settings list, "Last used" sort (needs
  transaction `createdAt` on the API).

## Proof
- `yarn lint`, `yarn test`, `yarn build` pass.
- `yarn ui-check /` passes; screenshot of the arrange view on a phone.
- Manual check on the mock backend: drag, edge scroll, reload keeps order.
