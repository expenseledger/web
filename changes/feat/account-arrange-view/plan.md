# Plan: Reorder accounts from a Home arrange view

Status: done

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
- `src/components/AccountCard.tsx`: export `cardColors` for the strip.
  (`user-select: none` and `-webkit-touch-callout: none` went on the
  hold area in Home instead.)
- `src/common/useLongPress.ts` (new): the hold for Home's cards.
- `Layout.tsx` (balances drawer), `More.tsx` (pickers),
  `AccountSetting.tsx`: show the ordered list. The settings list sort
  by name is replaced.
- Not changed: Report keeps its own account list.
- Wiki: Home Screen, Account, State Management, `index.md`, `log.md`.

## Order of work
1. Tests for `orderAccounts` (new/deleted ids, empty order = A–Z).
2. Helper and atoms.
3. Home: selection by id (existing Home tests still pass).
4. Arrange view and its tests: open on hold, keyboard reorder, Done
   keeps the selected account, order persists after remount.
5. Switch the other screens to the ordered list.

## Departures from the plan
- The lifted card is drawn by dnd-kit's `DragOverlay`. Without it, the
  card's transform widened the strip and edge auto-scroll never stopped
  (found in the browser check).
- Card colors follow the name order, so a card keeps its color when it
  moves. More still gets `accountIdx`, now an index in the ordered list.
- Added at the user's request (2026-12-23): the `open-pr` skill with its
  screenshot script, and a fix for `yarn ui-check` leaving its dev server
  running (`scripts/ui-check.mjs`).
- The strip has no scroll snapping: it hid a card dropped in the first
  slot.

## Review fixes (PR #142, 2026-12-24)
Each fix starts with a failing test.
1. Home: Tab reaches only the selected card. Focusing an off-screen one
   scrolled it into view without selecting it.
2. Home: a card's label includes its balance.
3. More: hold the from and to accounts by id. Home passes `accountId`,
   not `accountIdx`, so the More tests change their router state.
4. Arrange view: announce the account name and position, not its id.
5. Saving an order keeps ids it doesn't know, so users sharing a device
   keep theirs. Ids of deleted accounts stay in storage.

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
