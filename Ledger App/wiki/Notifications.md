---
type: concept
tags: [ui, feedback]
sources: [src/service/helper/notificationHelper.ts, src/components/bases/Toast.tsx, src/components/bases/Notification.tsx]
updated: 2026-12-26
---

# Notifications

User feedback is toast-only.

## Raising a toast

- `useNotification().addNotification(message, type)` queues
  `{ id: uuid, text, type }` in `toastState` ([[State Management]])
  through `enqueueNotification`:
  - a queued toast with the same text **and** type is dropped first, so
    tapping "Add" five times shows one toast and restarts its timer;
  - at most `MAX_TOASTS` (3) are kept; the oldest goes first.
- Types: primary, info, success, link, warning, danger, none.
- Success wording: "<Thing> <past verb>", e.g. "Expense added",
  "Account updated", "Transaction deleted" (2026-12-22).
- Convention: every mutation handler toasts success/failure. Service
  errors are `console.log`ged and returned as `errorCode` (API v3
  `extensions.code`); `describeError(code, fallback)` in
  `service/helper/errorHelper.ts` turns it into e.g. "Create account
  failed: the name is already taken" (2026-10-19).

## Showing them (2026-12-20 redesign)

Built on **`@radix-ui/react-toast`** (behaviour) and **Radix Themes**
`Card`/`Text`/`IconButton` (look). `@radix-ui/react-toast` is pinned to
the exact version `@radix-ui/themes` depends on, so the lockfile holds
one copy.

- `Toast` (mounted once in `App`, `position="top-right"`, outside the
  routes) renders `Toast.Provider` + `Toast.Viewport`, so toasts also
  show on loading screens and `/signIn`. Before 2026-12-15 it lived in
  `Layout` and toasts raised while loading were never seen. Viewport:
  fixed, z-index 1100 (above Drawer/Menu at 1000), width
  `min(360px, 100vw − 24px − side insets)`, 12px inside the safe area
  ([[PWA]]); landmark
  "Notifications (F8)".
- **Card**: minimal, with a soft opaque tint of the type's colour (grass,
  red, amber, sky, blue; gray for `none`). All from one Radix scale:
  step 4 background, step 12 text, step 11 icon and ✕. No border:
  `--card-border-width: 0px` also closes the 1px gap Themes' `Card` leaves
  around its fill.
  Contrast in light and dark: text at least 9:1, icons at least 3.9:1.
  The shadow is not a `--shadow-N` token: those draw a ring that looks
  like a border.
  Icons are a matching framed set: ✓ in a circle, ! in a circle for
  danger, ! in a triangle for warning, i in a circle; `none` has no icon.
  Each frame and mark draws itself, then danger shakes, warning pulses
  and info bounces. Danger is deliberately not a ✕, which would repeat
  the dismiss button. Tried and dropped at the user's request:
  see-through glass, a countdown ring around ✕ (it looked like a loading
  spinner), a strong step-9 fill, and a neutral card with no background
  colour.
- **Deck**: newest in front; older toasts tuck behind it (10px lower,
  5% smaller, content hidden, at most 3 visible). Mouse hover or focus
  (a tap on touch: Radix gives each toast `tabIndex=0`) fans them into a
  list. Toasts are portalled into the viewport, so the expand listeners
  are native DOM listeners on the viewport, not React props: React's
  synthetic events from portalled children never reach it.
- **Timing**: danger and warning 5 s, others 3 s (`getDuration`). Radix
  pauses every timer on hover, on focus inside the viewport and on window
  blur. No countdown is shown.
- **Dismiss**: timer, ✕, swipe toward the edge, or Escape. `Notification`
  calls `onDismiss` at once (the deck re-forms around it) and `onClose`
  after the 300 ms exit animation (`EXIT_DURATION_MS`), which removes it
  from `toastState`. Roots use `forceMount` so the exit animation plays
  on the card while Radix keeps the element.
- **Focus trap to avoid**: Radix moves focus to the viewport when a
  focused toast closes, and keeps timers paused while focus is there.
  `Toast` blurs the viewport when the queue empties, or the next toast
  would never hide.
- **Screen readers**: Radix announces each toast; danger/warning as
  `foreground` (assertive), the rest `background` (polite).
- `prefers-reduced-motion`: cards only fade; icons don't animate.

Testing: a `Toast.Root` renders only inside a Provider that has a
Viewport, so `Notification` tests wrap it (see
`src/tests/bases/Notification.test.tsx`).
