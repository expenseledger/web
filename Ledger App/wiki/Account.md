---
type: entity
tags: [domain]
sources: [src/service/model/Account.ts, src/service/constants.ts, src/service/accountService.ts, src/components/setting/AccountSetting.tsx]
updated: 2026-11-11
---

# Account

A money container owned by the user.

```ts
interface Account { id: string; name: string; balance: number; currency: Currency }
```

- `id` is a `string` since the v3 migration: v3 exposes ids as GraphQL
  `ID`, which serializes as a string ([[API v3 Data Model]]).
- **No type in the app** (2026-10-18). v2 still stores CASH/BANK/CREDIT;
  `createAccount` always sends `CASH` because v2 requires one. API v3 has
  no account type.

- `balance` is authoritative on the **server** (updated by the
  transaction mutations); the client mirrors it in `accountsState`
  ([[State Management]], [[Balance Sync]]).
- Created with balance 0. Names are unique per owner (schema has
  `accountByNameAndOwnerId`).
- "Delete" calls `closeAccount`, which is a **hard delete**: all its
  transactions are cascade-deleted, and the other side of its transfers
  keeps its balance change ([[API v2 Backend]], [[Known Issues]]).
- New users get "Cash" (CASH) and "My Bank" (BANK) seeded by the server.
- Name and balance editing use `patchAccount` (2026-10-19): setting a
  balance changes it **directly**, without an adjustment transaction.
  The editor also offers currency selection (2026-11-11), passing the
  balance amount in the selected currency without conversion. Backend
  support is implemented in [API MR !1](https://gitlab.com/forestware/ledger-api-v3/-/merge_requests/1),
  where `patchAccount` saves both the supplied amount and currency.
  The MR is open; availability depends on merging and deploying it.
  The local mock also saves the supplied amount and currency ([[Settings Screens]]).
- Home shows accounts as a swipeable card carousel (6 gradient colors
  cycling by index) — [[Home Screen]].

## In API v3

Differs significantly — see [[API v3 Data Model]].
