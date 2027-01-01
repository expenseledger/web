---
type: concept
tags: [architecture, state]
sources: [src/common/shareState.ts]
updated: 2027-01-01
---

# State Management

Jotai atoms in `src/common/shareState.ts`. No Provider — the default store
is used. Server data isn't read from the Apollo cache for rendering; it is
copied into atoms.

| Atom | Kind | Purpose |
|---|---|---|
| `accountsState` | `atom<Account[]>` | Loaded by `Layout`, sorted by name; patched after mutations ([[Balance Sync]]) |
| `accountOrderState` | `atomWithStorage` `"accountOrder"` | Account ids in the order arranged on [[Home Screen]] |
| `accountColorsState` | `atomWithStorage` `"accountColors"` | Card color chosen in [[Settings Screens]], by account id; read it with `useCardTheme` |
| `orderedAccountsState` | derived | `orderAccounts`: arranged ids first, the rest by name. Lists read this; writes still go to `accountsState` |
| `totalBalancesByCurrencyState` | derived | Balances summed per currency, shown in [[Bottom Menu]] |
| `categoriesState` | `atom<Category[]>` | Loaded by `Layout` |
| `toastState` | `atom<NotificationProps[]>` | Toast queue ([[Notifications]]) |
| `isSignInState` | `atom<boolean>` | Set by `useSignIn` ([[Authentication]]) |
| `pageSettingState` | `atomWithStorage` `"pageSetting"` | `{ isDarkTheme }` |
| `isHideBalanceOnMenuState` | `atomWithStorage` | Mask balances in menu |

`atomWithStorage` → persisted in `localStorage`, per device. It also
follows changes made in other tabs, so the account order can change under
an open screen: hold accounts by id, never by index.

`accountOrder` isn't tied to a user. `mergeAccountOrder` keeps ids it
doesn't know when saving, so users sharing a device keep their orders.
Ids of deleted accounts stay in it too; `orderAccounts` ignores them.

`accountColors` works the same way: other users' ids are kept, and an
unknown color falls back to the automatic one.

**`atomWithStorage` read by several components** (2026-12-29): pass
`getOnInit: true`. By default the stored value loads when the first
component subscribes, and Jotai 3 doesn't re-check the value for the
others that mount with it, so only the first card got its saved color.
`accountOrderState` is safe because `Layout` loads it before the screens.

## Currency

Each [[Account]] has its own fixed currency (`THB`, `USD`, `EUR`,
`JPY`; API v3). Amounts show the account's symbol (`currencySymbols`
in `service/constants.ts`). Balances in different currencies are never
added up; totals are per currency. The global currency setting
(`currencyState`) was removed in the v3 cutover (2026-10-19).

## Number formatting

`formatNumber` uses `Intl.NumberFormat("th-TH")` with 2 decimals.
`formatMoney` adds the currency symbol, with a minus before it: `-฿1,234.00`.
`toNumber` strips only the **first** comma before `parseFloat`.
