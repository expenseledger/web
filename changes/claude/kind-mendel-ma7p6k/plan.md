# Plan: Pastel balance cards built from Radix, in a peeking carousel

Status: done

## Context
The balance card on Home (`src/components/AccountCard.tsx`) prints white text on six
hard-coded gradients. White has a contrast of only 1.27-1.70:1 on the light end of five of
them, right where the text sits (WCAG AA needs 4.5:1). The color also comes from the
slide's position, so an account changes color when one before it is added or deleted.

What the user chose:
- Minimal, readable pastel cards: one flat color, no border, gradient or shadow. 12 colors,
  up from 6, and each keeps to its account.
- A decoration that is unique to each color, so the cards don't look plain.
- Neighbour cards that peek in from the page margins, with the dots below the card.
- Card edges and corners that line up with the form fields.
- Negative balances as `-฿1,234.00` (today `฿-1,234.00`), with no color change.
- **Radix wherever possible**: its color scales, layout components, tokens and icons,
  instead of our own hex values, styled CSS and drawings.

Out of scope (not chosen): bigger balance text, removing the fake `฿0.00` on unselected
slides, respecting "Hide balance".

## Look
In dark mode the cards turn into dark tints with light text. Radix's scales do this by
themselves, and they glare less than pastel on a black page.

## What comes from Radix
| Part | Radix |
|---|---|
| Card | `Flex` with `direction="column" align="end" p="5" position="relative" overflow="hidden"`; replaces the styled `Card` |
| Background | `var(--<color>-5)` |
| Name and balance | `Text color={color} highContrast` (step 12); sizes unchanged |
| Decoration | an icon from `@radix-ui/react-icons` (already installed), 120px, tilted -12°, cropped at the left edge, in `var(--<color>-7)`, `aria-hidden` |
| Corners | `max(var(--radius-3), var(--radius-full))`, the same as the fields |
| Peek | `Box mx="-6" px="6"`, the page's own gutter (`Container px="6"` in `Layout.tsx`) |
| Dots | `--accent-9` and `--gray-8` |

Radix has no carousel, so Swiper stays. It needs a few lines of our own CSS.

## Files that change
- `src/components/AccountCard.tsx`
  - Replace `colors` and the styled `Card` with the Radix parts above and an exported
    `cardThemes`, 12 entries of `{ color, Icon }`, typed with Radix's accent color type:

    | # | color | Icon | # | color | Icon |
    |---|---|---|---|---|---|
    | 1 | pink | HeartFilled | 7 | lime | Globe |
    | 2 | mint | Layers | 8 | plum | MagicWand |
    | 3 | violet | StarFilled | 9 | grass | Backpack |
    | 4 | amber | Sun | 10 | indigo | Moon |
    | 5 | sky | PaperPlane | 11 | orange | LightningBolt |
    | 6 | tomato | Rocket | 12 | bronze | Cookie |

  - Props: `id: number` → `accountId: string` (the real `Account.id`). Exported
    `cardThemeFor(accountId)`: a string hash (`h = h * 31 + charCode`, unsigned) mod 12.
  - Exported pure `formatCardBalance(value, symbol)`, using `formatNumber(Math.abs(value))`
    from `src/common/utils.ts`. Currency and number go together in the one
    `animated.span`, so the sign is right on every frame.
- `src/components/Home.tsx`
  - Pass `accountId={x.id}`; key slides and cards by `x.id`, not `idx`.
  - Wrap the Swiper in the `Box` above with `overflow-x: clip`. A small `styled(Swiper)`
    holds the rest, so the month swipers elsewhere are untouched: `overflow: visible`,
    `padding-bottom: var(--space-5)` for the dots, a 20px bar for the active dot, and
    `scaleY(.9)` with 70% opacity on slides that aren't active (0.3s, none under
    `prefers-reduced-motion`).
- `src/tests/AccountCard.test.tsx` — new tests (below), and the regenerated snapshot,
  because the markup changes by design.
- Wiki: `Home Screen.md`, `Account.md` (it says 6 gradients by index), and `log.md`.
- `changes/claude/kind-mendel-ma7p6k/plan.md` — this plan.

## Order of work
1. Tests first; confirm they fail:
   - "every card's text is readable": reads each color's hex values from the installed
     `@radix-ui/themes/tokens/colors/<color>.css`; step 12 on step 5, and on the step 7
     icon, is ≥ 4.5 in light and dark.
   - "every color has its own icon": 12 different colors and 12 different icons.
   - "an account keeps its color": the same id gives the same theme every time; numeric
     and UUID-like ids both work.
   - "negative balance puts the minus before the currency": `-1234` → `-฿1,234.00`,
     `1234` → `฿1,234.00`.
2. `AccountCard.tsx`, then `Home.tsx`.
3. Regenerate the snapshot, run the checks, take screenshots.
4. Wiki and plan file; commit on `claude/kind-mendel-ma7p6k` and push. No PR unless asked.

## Departures from the approved plan
- The peek wrapper uses Radix `overflow="hidden"` instead of `overflow-x: clip`: same
  result, no custom CSS, and it works in older browsers.
- All cards are as tall as the tallest one. Without this, a neighbour with a long, wrapped
  name left a gap between a shorter card and the dots.
- Found, not fixed: with two accounts a left swipe does nothing. The old code does the same
  (wiki, Known Issues 16).

## Risks
- Riskiest step: `overflow: visible` on the Swiper could cause sideways page scroll. Checked:
  none at 390px or 1280px.
- Two accounts can still get the same color. The name tells them apart.
- Every existing account changes color once, and the form moves down about 24px.
- With 2 accounts only one side shows a neighbour; with 1, none.
- Not taken: Radix `Card` (its variants bring a border or negative margins), hand-drawn
  art, our own hex palette, teal (looks the same as mint).

## Proof
- `yarn lint` → `0 errors`; `yarn test` → all passed, including the four new tests;
  `yarn build` → `files generated`.
- `CHROMIUM_PATH=/opt/pw-browsers/chromium yarn ui-check /` → `UI check passed.`, and
  `.ui-check/home.png` shows the new card.
- A Playwright pass on the mock server, in light and dark: swipe through all accounts; card
  edges and radius equal the Amount field's; no sideways scroll at 390px and 1280px; 1 and
  2 accounts look right; colors stay the same after a reload.
- Negative balance: spend more than an account holds on the mock and check the card reads
  `-฿…`. If the mock refuses, rely on the unit test and say so.
