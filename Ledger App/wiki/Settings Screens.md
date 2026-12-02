---
type: screen
tags: [ui, screen, settings]
sources: [src/components/setting/AccountSetting.tsx, src/components/setting/CategorySetting.tsx, src/components/setting/PageSetting.tsx, src/components/bases/EditAndDeleteSetting.tsx, src/components/bases/TextBoxWithButton.tsx]
updated: 2026-11-11
---

# Settings Screens

Reached from [[Bottom Menu]] → Settings.

## Account (`/account/setting`)

- List via `EditAndDeleteSetting` with edit ✎ ("Edit <name>") and
  delete ✕. Edit opens `EditAccountModal` (name + currency + balance): it calls
  `patchAccount` with only the changed fields, and the balance is set
  **directly**, with no adjustment transaction (2026-10-19).
- Currency edits (2026-11-11) send the current numeric balance with the
  selected currency through `patchAccount.balance`, even when the amount
  is unchanged. The balance symbol follows the selection; no exchange-rate
  conversion is performed. The editor is remounted after saved currency changes.
  [API MR !1](https://gitlab.com/forestware/ledger-api-v3/-/merge_requests/1)
  implements saving both the supplied amount and currency through `patchAccount`.
  The MR is open; availability depends on merging and deploying it.
  The local `src/mock/mockV3.ts` also saves the supplied amount and currency,
  validating the amount against the selected currency's minor unit.
  A failed save leaves `accountsState` unchanged.
- Create: `TextBoxWithButton` with a currency dropdown (THB/USD/EUR/
  JPY) → `createAccount` with a zero balance; list re-sorted by name.
  The global currency picker is gone (2026-10-19; [[State Management]]).

## Category (`/category/setting`)

Same list/create/delete pattern for [[Category]]. Create has a type
dropdown (default Any). Edit ✎ opens `EditCategoryModal` (name and
type) → `patchCategory` (2026-10-19; type 2026-10-23).

The category named "Other" has no delete ✕ and no edit ✎ (`undeletable`
and `uneditable` item flags on `EditAndDeleteSetting`, matched by
name), since v3 refuses both (`CATEGORY_PROTECTED`;
[[API v3 Migration]]). The buttons are labelled "Delete <name>" and
"Edit <name>".

## Page (`/page/setting`)

Dark-theme switch → `pageSettingState.isDarkTheme` (Radix `Theme`
appearance, [[Routing and Layout]]).

Delete-account failure handling is broken — see [[Known Issues]].
