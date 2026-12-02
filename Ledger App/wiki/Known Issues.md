---
type: synthesis
tags: [bugs, tech-debt]
sources: [src/]
updated: 2026-12-02
---

# Known Issues

Found by reading the code on 2026-09-25 (not yet reproduced in the app).
Remove an entry once fixed and note it in [[log]].

## Bugs

1. ~~**Apollo retry never runs**~~ — fixed 2026-10-19: `retryLink` sat
   after the terminating `HttpLink`. Now ordered in `createLink`
   ([[Apollo Client]]).
2. ~~**More: submit not awaited**~~ — fixed 2026-10-19: amount and
   description cleared even on failure, and `isLoading` flipped back at
   once. [[More Screen]]
3. ~~**More: bad default date**~~ — fixed 2026-10-19: it used
   `Date.now.toString()` (the function's source) when `/more` was opened
   without router state; on v3 every add failed with
   `INVALID_DATE_TIME`. Now today.
4. ~~**More: to-account default**~~ — fixed 2026-10-19: it could pick
   From itself, and one account crashed the transfer tab. To is now the
   next account (wrapping), or none; `Dropdown` no longer loops on empty
   options.
5. ~~**Home: category shown ≠ category submitted**~~ — fixed
   2026-10-18; kept fixed with type filtering back (2026-10-23) by
   holding the pick by id. [[Home Screen]]
6. **Delete account failure never reported** —
   `src/components/setting/AccountSetting.tsx`: `const isSuccess = await
   deleteAccount(...)` is an object (`{ isSuccess }`), always truthy.
7. ~~**Delete incoming transfer adjusts balance the wrong way**~~ —
   fixed by the v3 migration: delete reloads all balances. Verified
   in the UI 2026-10-21. [[Balance Sync]]
8. ~~**Editing a transaction doesn't refresh balances**~~ — fixed by
   the v3 migration: the update response's accounts replace the local
   ones. Verified in the UI 2026-10-21.
9. ~~**Report stuck on spinner**~~ — fixed 2026-10-04: with no account
   selected the report now renders empty. [[Report Screen]]
10. **Balance matching by name** — Home/More expense & income patch
    `accountsState` by account *name* (transfer uses id). Works only
    because names are unique per owner.
11. **Stuck on "Loading…" when the API is unreachable** — seen
    2026-10-21: `getUserData` failed with `Failed to fetch` and the
    app never left the loading screen or showed an error.
12. ~~**Edit form shows another transaction's values**~~ — fixed
    2026-10-21: rows were keyed by index and `UpdateTransactionModal`
    seeds its state once, so after a delete a row's edit form kept the
    previous row's values and Confirm saved them. `TransactionCard`
    now keys rows by transaction id. [[Transaction List Screen]]
13. ~~**Settings: pending delete dropped when the list changes**~~ —
    fixed 2026-10-21: `EditAndDeleteSetting` keyed rows by index and
    item boxes by id, so adding an item above remounted the boxes and
    cancelled a pending delete confirmation. Rows are keyed by id now.
14. **Edit saves "-" as the description** — seen 2026-10-24:
    `TransactionCard` maps a missing description to `"-"` for display
    and passes it on, so the edit form is prefilled with `-` and Confirm
    sends `description: "-"`. Also on `main`, so a separate PR
    ([[PR Split]]). [[Transaction List Screen]]
15. **Report from a direct URL has no accounts** — seen 2026-10-24:
    `Report` seeds its account checkboxes once from `accountsState`
    and `location.state`, so opening or reloading `/report` shows no
    accounts to pick. Also on `main`, so a separate PR ([[PR Split]]).
    [[Report Screen]]

## API v2 backend

Found in `expense-ledger-api` on 2026-09-25 ([[API v2 Backend]]).

1. **Deleting a category or account corrupts balances** — FKs are
   `ON DELETE CASCADE`, so transactions vanish without reversal.
   Category delete: its accounts keep the old balance. Account delete:
   transfer counterparts keep their change.
2. **Silent no-ops** — every function is `STRICT`; a `null` argument
   (or unknown id in `update_transaction`/`delete_transaction`) returns
   `null` with no error, which the client may treat as success.
3. **Cross-owner transfer** — the insert policy only needs `from` *or*
   `to` to be the caller's account; the other account's balance update
   is silently filtered by RLS, so one side of the transfer is lost.
4. `create_account` ignores currency (always THB); balances use the
   locale-dependent `money` type.
5. `sql/index.sql` has syntax errors; no migrations, so the real DB
   schema is unverifiable from the repo.

## Smells / debt

- `schema.graphql` is stale vs. the remote schema ([[GraphQL API]]).
- `dayjs.tz.setDefault("Asia/Bangkok")` only affects `dayjs.tz()`
  calls; the app uses plain `dayjs()`, i.e. the **device** timezone.
- `listTransactions` reads `.data` before checking `.error`.
- `getAuthToken` sends an empty `authorization` header after 3 failed
  polls instead of failing.
- `onAuthStateChanged` subscriptions are never unsubscribed.
- Dead code: `withAuthProtection`, `AuthProtection`, `AddTransactionDto`,
  `httpStatus`, unused `getAll*` services, unused `rxjs`,
  `react-snowfall`; unused import `a` from react-spring in
  `AccountSetting.tsx`.
- Typos in identifiers/files: `transactoinHelper.ts`,
  `DeleteTranactionRequest`, `cateogry`, `onChangeHanlder`,
  `transations`, toast text "sucess"/"succes".
- `toNumber` removes only the first comma.
- `AccountSetting` isn't wrapped in `AnimatedPage`.
- README "Tables" / "Batch update (timer)" sections are outdated.
- `yarn lint` fails on `main` (seen 2026-12-02): `eslint.config.js`
  imports undeclared `@eslint/js` / `@eslint/eslintrc`, and
  `@typescript-eslint/parser` rejects TypeScript 7. The alias fixes in
  [[Tech Stack]] are not in `package.json` on `main`.
- Audit leftovers (2026-12-02), each needing a major bump upstream:
  `undici` 5 / `@fastify/busboy` 2 (via `@vercel/node`, dev only),
  `@grpc/grpc-js` 1.9 (pinned `~1.9` by `@firebase/firestore`; the app
  imports only `firebase/app` and `firebase/auth`, so it isn't bundled),
  `glob` / `minimatch` 9 (jest, workbox-build, graphql-config),
  `esbuild` 0.27 (via `tsx`, low).
- List keys: no list renders keyed by position since 2026-10-21; keep
  it that way, as rows with state (edit forms, pending deletes) pick
  up another item's state when the list shifts (issues 12, 13).
