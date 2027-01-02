---
type: screen
tags: [ui, navigation]
sources: [src/components/menu/Menu.tsx, src/components/bases/Drawer.tsx, src/common/constants.ts]
updated: 2027-01-02
---

# Bottom Menu

`src/components/menu/Menu.tsx`, rendered by `Layout` on every screen.
Floating frosted-glass bar, fixed at `max(12px, bottom safe-area inset)`
from the bottom of the screen: 34 px on an iPhone with a home bar, 12 px
with no inset. The drawer and the page's bottom padding follow it through
`bottomMenu` in `src/common/constants.ts`, which includes the bar's 64 px
height; change it there if the bar's height changes. See [[PWA]].

Three tabs animated by `motion`:

- **Home** → `/`.
- **Accounts** → toggles a `Drawer` listing every [[Account]] balance and
  one total per currency (`totalBalancesByCurrencyState`), with a **Hide balance** switch
  (`isHideBalanceOnMenuState`, persisted).
- **Settings** → toggles a `Drawer` with links to the
  [[Settings Screens]], **Sign out**, and the app version
  (`package.json` version, passed from `Layout`).

Tapping the active drawer tab closes it; the Home tab is highlighted only
at `/`. Recent work (PR #130, v1.110.0) refactored this menu's animation.
