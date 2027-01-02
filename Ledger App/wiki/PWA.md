---
type: concept
tags: [architecture, pwa]
sources: [vite.config.ts, index.html, public/, src/components/App.tsx, src/components/menu/Menu.tsx, src/components/bases/Drawer.tsx, src/components/bases/Toast.tsx, src/components/Layout.tsx, src/common/constants.ts]
updated: 2027-01-02
---

# PWA

Installable app built with `vite-plugin-pwa` (`generateSW`) in
`vite.config.ts`. See [[Tech Stack]].

## Manifest

- **One manifest**: the plugin emits `manifest.webmanifest` and injects
  its `<link>` at build time. `public/manifest.json` was removed on
  2026-12-15; before that `index.html` linked it first, so browsers used
  it and ignored the plugin's manifest (different colours).
- `id` and `scope` are `/`, display `standalone`, colours `#ffffff`.
- Icons `maskable_icon_x{192,512}.png` have a safe-zone margin and a
  white background, so each is listed once as `any` and once as
  `maskable` ("any maskable" in one entry is discouraged).
- iOS uses `public/apple-touch-icon.png` (180×180, resized from the
  512 icon).

## Theme colour

`<meta name="theme-color">` starts as `#ffffff`. `App.tsx` updates it
when `pageSettingState.isDarkTheme` changes: `#ffffff` light, `#111113`
dark (Radix Themes' `--color-background`). See [[State Management]].

## Safe areas

`viewport-fit=cover` in `index.html` turns on `env(safe-area-inset-*)`.
Without it the insets are 0, so the [[Bottom Menu]]'s old
`padding-bottom: env(safe-area-inset-bottom)` did nothing until it was
added. The menu now sits at `max(12px, inset)` from the bottom, and the
drawer and the page's bottom padding follow it (`bottomMenu` in
`src/common/constants.ts`). The [[Notifications]] toasts add the insets of
whichever edges they sit on; the width allows for both sides.

## Service worker

- `registerType: "autoUpdate"`: a new version reloads the page at once.
- `devOptions.enabled: true`: a service worker runs in `yarn start` too
  (output in git-ignored `dev-dist/`).
- Only the app shell is precached. Data is GraphQL POST, so nothing is
  available offline.

## Planned

Tracked in [GitHub issue #136](https://github.com/expenseledger/web/issues/136):
prompt-style updates and periodic update checks, persisted Apollo cache
and an offline banner, iOS standalone sign-in (`signInWithPopup`),
manifest `shortcuts`/`screenshots`.
