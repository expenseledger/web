---
type: meta
tags: [log]
---

# Log

Append-only. Newest at the bottom.

## [2026-09-25] ingest | Initial codebase exploration

Source: whole repo at `7adc27a` (v1.110.0, branch `feature/api-v3`).
Created the wiki: all pages in [[index]]. Recorded 10 bugs and debt in
[[Known Issues]] and backend unknowns in [[Open Questions]].

## [2026-09-25] ingest | API v3 answers from backend agent

Source: backend agent `ledger-api-v3-24` (read-only answers, cites
`ledger-api-v3/` paths). Created [[API v3]], [[API v3 Data Model]],
[[API v3 Operations]], [[API v3 Migration]]. Labelled [[GraphQL API]] as
v2. Added v3 sections to [[Open Questions]] and v3 pointers on
[[Account]], [[Category]], [[Transaction]]. Updated schema with the
backend-agent source and v2/v3 labelling rule.

## [2026-09-25] ingest | API v2 backend source + v3 answers

Sources: `expense-ledger-api` at `82a6110` (cloned via glab), and the
human's answers on v3. Created [[API v2 Backend]]. Updated [[GraphQL API]],
[[Account]], [[Category]], [[Transaction]], [[Known Issues]] (new v2
backend section), [[API v3]] (hostname, Firebase project),
[[API v3 Migration]] (delete behaviour decision, data migration notes),
[[Open Questions]], [[index]].

## [2026-09-25] update | DB timezone, v3 descriptions request

Human: v2 DB session timezone should be `Asia/Bangkok` (UTC+7). Asked
backend agent `ledger-api-v3-bb` (new name, schema updated) to add
transaction descriptions to v3. Touched [[API v2 Backend]],
[[Open Questions]], [[API v3 Migration]], `../CLAUDE.md`.

## [2026-09-25] ingest | v3 transaction descriptions added

Source: backend agent `ledger-api-v3-bb` (uncommitted; files include
`db/migration/V4__add_transaction_description.sql`,
`graphql/TransactionController.kt`, `domain/transaction/*.kt`). Touched
[[API v3 Data Model]], [[API v3 Operations]], [[API v3 Migration]],
[[Open Questions]].

## [2026-09-25] update | v3 transaction editing requested

Asked backend agent `ledger-api-v3-bb` to add a transaction update
mutation (amount, category, description, convertedAmount). Touched
[[API v3 Migration]].

## [2026-09-25] ingest | v3 updateTransaction added

Source: backend agent `ledger-api-v3-bb` (uncommitted; no migration;
`graphql/TransactionController.kt`, `domain/transaction/*.kt`,
`graphql/ControllerAdviser.kt`, ADR 0007). Also new: amount > 0
enforced, typed transaction error codes, row locks. Touched [[API v3]],
[[API v3 Operations]], [[API v3 Migration]], [[Open Questions]].

## [2026-10-04] update | v3 month navigation without a month list

Human decided v3 needs no month list endpoint: an infinite scroll with
month headers on the transaction list, and a free month picker on the
report. Needs the backdating date to be sortable and filterable. Touched
[[API v3 Migration]], [[Transaction List Screen]], [[Report Screen]],
[[Open Questions]].

## [2026-10-04] ingest | month list removed from the app

Code change (uncommitted): `listTransactionsPage` (cursor-paged v2
query) replaces `getTransactionMonthYearList`; `TransactionList.tsx` is
an infinite scroll with month cards; `Report.tsx` uses the new
`MonthPicker`; `MonthYearSwiper` deleted. Known Issue 9 fixed. Touched
[[Transaction List Screen]], [[Report Screen]], [[Service Layer]],
[[Base Components]], [[Tech Stack]], [[Known Issues]],
[[API v3 Migration]].

## [2026-10-18] lint | Report Screen doesn't use category types

Checked `src/components/report/`: income/expense split uses the
transaction type, and grouping uses the category name. Losing v3
category types doesn't affect the report. Corrected the Report row in
[[API v3 Migration]].

## [2026-10-18] ingest | account and category types removed

Code change (uncommitted): `type` gone from `Account`/`Category` models,
queries, settings, and category pickers (Home, More, transaction edit).
v2 creates send `CASH`/`ANY`. Account/category edit modals, the
"Adjust balance" transaction, `updateAccount`/`updateCategory`, and
`categoryHelper.ts` deleted. Codegen regenerated with scalars pinned to
`any`. Decision: v3 balance edit sets the balance directly. Known Issue 5
fixed. Touched [[Account]], [[Category]], [[Settings Screens]],
[[Home Screen]], [[More Screen]], [[Transaction List Screen]],
[[Service Layer]], [[Known Issues]], [[GraphQL Codegen]], [[Overview]],
[[API v3 Migration]], [[index]].

## [2026-10-18] update | account delete: transfer rewrite, no soft close

Human decision: no soft close (archived rows keep unique names). v3
account delete rewrites transfers with the remaining account into an
Expense/Income on that account, so its balance is kept and matches its
history. Added deleted-account transfers as a third balance-drift cause
for migration. Touched [[API v3 Migration]], [[Open Questions]].

## [2026-10-18] update | category delete: reassign only, protect None

Human decision: deleting a v3 category reassigns its transactions
(default "None"); no Cascade or Leave for categories. "None" must not
be deletable. The human will raise both with the backend. Touched
[[API v3 Migration]].

## [2026-10-18] update | backend proposal for deleteAccount

Briefed backend agent `ledger-api-v3-24` on the desired account delete.
Recorded its draft: `deleteAccount(id, moveTransactionsTo)` returning a
payload; Leave dropped for accounts; in-place transfer rewrite. Noted
the `committedAt` → `occurredAt` rename (V5). Touched
[[API v3 Migration]], [[API v3 Data Model]], [[Open Questions]].

## [2026-10-18] update | switch from Yarn to npm

Replaced Yarn 4 with npm: `package-lock.json` (seeded from yarn's tree,
same versions), `.npmrc` with `legacy-peer-deps`, CI uses `npm ci` and
`npx vercel`. Touched [[Tech Stack]], [[Build and Test]],
[[CI and Deployment]], [[GraphQL Codegen]].

## [2026-10-18] update | resolve peer dependency conflicts

Dropped `legacy-peer-deps`. Human decisions: keep `react-firebaseui`
via `overrides`; replace eslint-plugin-react with `@eslint-react`;
downgrade graphql to 16. Also aliased `typescript` to the TS 6 API
package and swapped `react-spring` for `@react-spring/web`. Lint works
again. Touched [[Tech Stack]], [[Authentication]], [[Home Screen]].

## [2026-10-18] update | deleteAccount with history implemented

Backend agent: implemented (local, not pushed) with a cut scope.
Signature stays `deleteAccount(id): ID!`; always cascades D's own
transactions and rewrites transfers; no Reassign/Leave. Replaced the
draft proposal. Touched [[API v3 Migration]], [[API v3 Operations]],
[[API v3 Data Model]].

## [2026-10-18] update | deleteCategory implemented

Briefed the backend agent on category delete; it implemented it (local,
not pushed). Signature stays `deleteCategory(id): ID!`; transactions
always move to "None"; deleting "None" fails with
`CATEGORY_UNDELETABLE`. Touched [[API v3 Migration]],
[[API v3 Operations]], [[API v3 Data Model]], [[API v3]].

## [2026-10-18] update | hide None's delete button

Category settings hide the delete ✕ for "None" (matched by name), which
v3 refuses to delete. Touched [[Settings Screens]], [[API v3 Migration]].

## [2026-10-18] ingest | v3 status recheck with backend agent

Asked `ledger-api-v3-14` what v3 `main` covers. New: backdating via
`occurredAt`; `patch*` replaced `updateTransaction`; `deleteTransaction`
replaced `rollBack` (returns only the id); full error enum; 27 commits
unpushed. Still missing: account/category rename, direct balance set,
from ≠ to, import. Touched [[API v3 Migration]], [[API v3 Operations]],
[[API v3 Data Model]], [[API v3]], [[Open Questions]].

## [2026-10-19] ingest | v3 expectations check with backend agent

Sent `ledger-api-v3-d0` our expectations. Done: `patchAccount` (rename,
direct balance set), `patchCategory` (rename), `NAME_TAKEN`;
`CATEGORY_UNDELETABLE` renamed `CATEGORY_PROTECTED`. By design (human
confirmed): no opening balance validation (overdraft allowed), and
`convertedAmount` can't be cleared. 56 commits unpushed;
issuer must come from env. from ≠ to in progress by another agent.
Touched [[API v3 Migration]], [[API v3 Operations]],
[[API v3 Data Model]], [[API v3]], [[Open Questions]], [[Account]],
[[Category]].

## [2026-10-19] ingest | from ≠ to confirmed

Backend agent `ledger-api-v3-89`: T6 done on local `main` (`4194744`),
not pushed, schema unchanged. `transfer`/`patchTransfer` reject from =
to with `INVALID_TRANSACTION`; domain check only, so existing from = to
rows can't be patched at all. Touched [[API v3 Migration]],
[[API v3 Operations]], [[API v3]].

## [2026-10-19] update | from = to rows: remove if found

Backend human decided: no DB constraint for now; existing from = to
transfers, if any, will be removed by a migration. Touched
[[API v3 Migration]].

## [2026-10-19] update | migrate the app to API v3

Human picked a full cutover, per-account currency, a copied schema and
an in-memory mock. Added `src/mock/mockV3.ts` and moved every service,
document and screen to v3 on `feature/api-v3`. `VITE_SERVER_URL` is now
the full endpoint. Found: Prettier breaks the `graphql()` lookup until
codegen reruns. Touched [[API v3 Migration]], [[API v3]],
[[GraphQL API]], [[GraphQL Codegen]], [[Build and Test]],
[[State Management]], [[Settings Screens]], [[Apollo Client]],
[[Environment Variables]], [[Bottom Menu]], [[Overview]].

## [2026-10-19] update | account edit modal

Account settings edit name and balance through `patchAccount`; the
balance is set directly. Touched [[Settings Screens]], [[Account]],
[[API v3 Migration]].

## [2026-10-19] update | category rename

Category settings rename through `patchCategory`; "None" has no edit
button. Touched [[Settings Screens]], [[Category]], [[API v3 Migration]].

## [2026-10-19] update | error toasts, More date bug, cross-currency transfers

Failure toasts describe v3 error codes. Fixed More's invalid default
date (broke every add on v3). More asks for a converted amount when a
transfer crosses currencies. Codegen now runs Prettier on its output.
Touched [[Notifications]], [[More Screen]], [[Known Issues]],
[[API v3 Migration]].

## [2026-10-19] update | one-currency reports, dev mock server

Reports keep to one currency. `npm start` serves the v3 mock at
`/mock/graphql`. Touched [[Report Screen]], [[Build and Test]],
[[GraphQL Codegen]], [[API v3 Migration]].

## [2026-10-19] update | More bugs fixed, Prettier off for GraphQL

Fixed More's unawaited submit and To-account default (and Dropdown's
loop on empty options). Prettier no longer formats embedded GraphQL,
so `graphql()` lookups can't silently miss. Touched [[Known Issues]],
[[More Screen]], [[GraphQL Codegen]].

## [2026-10-19] update | handle HTTP 401 from API v3

New `unauthorizedLink`: refresh the token and retry once, then sign
out. Touched [[Apollo Client]], [[Authentication]].

## [2026-10-19] update | fix Apollo retry link order

Moved the link chain into `createLink` (`lib/apolloLink.ts`) and put
the retry link before the HTTP link; it skips 4xx. Touched
[[Apollo Client]], [[Known Issues]].

## [2026-10-21] update | local API blocks browser CORS preflight

UI test against `localhost:8080` stuck on Loading: preflight gets 401
with no CORS headers. Asked the backend to enable CORS. Touched
[[API v3]], [[Known Issues]].

## [2026-10-21] update | UI test against the local API

After the backend enabled CORS, ran Home, More (expense, income,
transfer), Transaction List (delete, edit), Report and Account
settings on `localhost:8080`; all worked. Known Issues 7 and 8 are
already fixed; found 12 (stale edit form after a delete). Touched
[[Known Issues]], [[API v3]].

## [2026-10-21] update | fix stale edit form after a delete

`TransactionCard` keys rows by transaction id, not index. Touched
[[Known Issues]].

## [2026-10-21] update | stable list keys everywhere

Fixed the settings list dropping a pending delete (issue 13) and keyed
the other lists (account slides, dropdown options, pie cells, day
cards) by stable values. Touched [[Known Issues]].

## [2026-10-21] update | dev proxy to the deployed API v3

`npm start` proxies `/api/v3` to `ledger.forestware.org` with `Origin`
stripped, so local dev needs no CORS change on the API. Touched
[[Environment Variables]].

## [2026-10-21] update | switch back from npm to Yarn

Restored Yarn 4.17.1 (`.yarnrc.yml`, `.yarn/releases`, `yarn.lock`
seeded from the pre-npm lockfile). The npm peer-dependency fixes stay;
`overrides` is gone. CI uses `yarn install` and `yarn dlx vercel`.
Touched [[Tech Stack]], [[Build and Test]], [[CI and Deployment]],
[[GraphQL Codegen]], [[Authentication]], [[Environment Variables]].

## [2026-10-21] query | no /graphql suffix on API v3

Recorded why the public endpoint stays `/api/v3`: the version belongs
to the GraphQL API. Compared GitHub, GitLab, Shopify and Yelp. Touched
[[API v3]], new [[API Path Conventions]], [[index]].

## [2026-10-22] update | API path moves to /api/graphql

Replaces the 2026-10-21 decision: no version in the path, like GitLab.
The dev proxy and `.sample.env` now use `/api/graphql`; the ingress
change is requested from dotta-8f and pending. Touched [[API v3]],
[[API Path Conventions]], [[Environment Variables]], [[Overview]],
[[API v3 Migration]].

## [2026-10-22] update | /api/graphql route ready

The deploy agent added the `/api/graphql` route; it's live once its
repo's main is pushed. Touched [[API v3]].

## [2026-10-22] update | drop /api/v3 without a transition

Nothing uses `/api/v3`, so its rule is removed along with adding
`/api/graphql` (requested from dotta-8f). Touched [[API v3]].

## [2026-10-22] update | /api/graphql live

Deployed (main@8c1ffae): `/api/graphql` answers 401 without a token,
`/api/v3` 404. Touched [[API v3]], [[Environment Variables]].

## [2026-10-23] update | bring back category type

Human decision: categories get ANY/EXPENSE/INCOME/TRANSFER again so
forms list only fitting categories; UI filter only, no server check.
Waits on v3 adding the field. Touched [[API v3 Migration]],
[[Category]].

## [2026-10-23] ingest | category type back in the app and v3

Backend agent `ledger-api-v3-d8` implemented the type (main@9f27aad,
local, not deployed). App: schema, mock, service, `categoriesFor`
filter on Home, More and the transaction edit modal, type on category
create/edit. Pickers hold the category by id. Touched [[Category]],
[[API v3 Data Model]], [[API v3 Operations]], [[API v3 Migration]],
[[Home Screen]], [[More Screen]], [[Transaction List Screen]],
[[Settings Screens]], [[Known Issues]], [[Service Layer]], [[index]].

## [2026-10-23] update | month swiper back for the API v3 PR

Human decision: restore `main`'s month swiper on the transaction list
and report so the API v3 PR has no UI change; UI work goes in a later
PR. Months come from the oldest and newest transaction, empty months
included; no backend change. Known Issue 9's fix kept. Branch
`feature/api-v3-month-swiper`. Touched [[Transaction List Screen]],
[[Report Screen]], [[Service Layer]], [[Base Components]],
[[API v3 Migration]], [[index]].

## [2026-10-24] ingest | default accounts and the "Other" category

Backend agent `ledger-api-v3-65` (main@c5f644c and @592f9f5, local,
not deployed): `initializeUser(currency = THB)` also seeds "Cash" and
"Bank" at 0; the default category "None" is now "Other" (migration
V7). App on `feature/api-v3`: schema, mock (seeds once, like the
server's `isInitialized`), dev mock, the "Other" checks and tests.
Touched [[API v3]], [[API v3 Data Model]], [[API v3 Operations]],
[[API v3 Migration]], [[Category]], [[Settings Screens]],
[[Build and Test]].

## [2026-10-24] test | App against local API v3

Drove the app in Chrome against `localhost:8080`. `.env`
`VITE_SERVER_URL=/graphql` 404'd (the dev proxy only maps
`/api/graphql`); pointed it at `http://localhost:8080/graphql`.
Home/More add, edit, delete, transfers, Report, account and category
settings work. Added issues 14–16 to [[Known Issues]]. Sent API findings
(`first` ≤ 0, unvalidated names, case-sensitive NAME_TAKEN, category
type not enforced, sub-unit amounts, nullability) to backend agent
`ledger-api-v3-8f`.

## [2026-10-24] ingest | Backend answers to the test findings

Source: backend agent `ledger-api-v3-8f`. Added "Findings from app
testing" to [[API v3]].

## [2026-10-24] change | Round money to the currency's minor unit

Services round amounts and balances before sending (`roundMoney`,
`currencyDecimals`). Updated [[Service Layer]] and [[API v3]].

## [2026-10-24] update | PR #131 split

Human decision: PR #131 (`feature/api-v3`) keeps only the API
migration and the wiki; tooling, `main`'s existing bugs and new UX
go to `chore/tooling`, `fix/stable-list-keys` and
`feature/one-currency-report`, stacked on it and left stale for now.
Added [[PR Split]]. Not yet in `index.md`; [[Known Issues]] 16 still
reads the split as a regression.

## [2026-10-24] lint | Known Issues 16 vs PR Split

Removed [[Known Issues]] 16: the missing stable keys and one-currency
reports are by design ([[PR Split]]). Marked 14–15 as `main` bugs for a
separate PR. Added [[PR Split]] to [[index]].

## [2026-10-24] update | Deployed API v3 is pre-v1.0.0

The deploy repo pins image `6c6192e4`, whose schema lacks `occurredAt`
and `description`, so the app's transaction list fails on the deployed
API. Updated [[API v3 Migration]].

## [2026-10-24] update | API v3 nullability, minor units, names

Source: backend agent `ledger-api-v3-8f` (local main, not deployed).
Single-row queries return null; `transfer` is `Transfer!`;
`SUB_MINOR_UNIT_AMOUNT`; case-insensitive `NAME_TAKEN`. App: schema,
codegen, mock, `getAccount`, error text. Updated [[API v3]],
[[API v3 Data Model]], [[Service Layer]].

## [2026-10-24] update | API v3 TOO_FEW_ROWS, BLANK_NAME, trimmed names

Source: backend agent `ledger-api-v3-8f` (local main, not deployed).
App: mock and error text. Updated [[API v3]], [[API v3 Data Model]].

## [2026-10-30] update | Account string id

The Account model was still listed with `id: number` and no
`currency`. Fixed [[Account]] and its `index.md` line.

## [2026-10-30] update | Category type labels in constants

PR #131 review: `categoryTypeLabels` moved from `categoryHelper.ts` to
`constants.ts`. Updated [[Service Layer]].

## [2026-11-08] update | Radix sign-in with FirebaseUI core

Replaced the legacy FirebaseUI widget with a Radix form and FirebaseUI v7
core. Updated [[Authentication]], [[Sign In Screen]], [[Tech Stack]], and
the index.

## [2026-11-08] update | Email sign-up without a name

Account creation asks for an email and password. Updated [[Authentication]].

## [2026-11-08] update | Sign-in navigation links

Added text links for sign-up and password reset. Updated [[Sign In Screen]].

## [2026-11-08] update | Auth form focus and reset confirmation

Moved focus to the email field after navigation and tied the reset
confirmation to the submitted email. Updated [[Sign In Screen]].

## [2026-11-08] update | Sign-in link placement

Grouped password recovery with the password field and put the sign-up link
below the sign-in options. Updated [[Sign In Screen]].

## [2026-11-08] update | Auth contrast and mobile layout

Increased button and field contrast and brought the main actions into view
on short mobile screens. Updated [[Sign In Screen]].

## [2026-11-08] update | Restore the original sign-in button color

Restored the app's default primary button color. Updated [[Sign In Screen]].

## [2026-12-15] fix | Show an error when the initial load fails

The loading screen hides failure toasts: `Layout` mounts `<Toast>` only
after `getUserData` succeeds. Fixed by mounting `<Toast>` once in
`App`, so error toasts show over any loading screen (the user preferred
this to a dedicated error screen or a retry button). Test in
`src/tests/Layout.test.tsx`. Updated [[Notifications]],
[[Routing and Layout]].
Updated [[Known Issues]] #11.

## [2026-12-15] update | PWA quick fixes

Removed `public/manifest.json` (it shadowed the plugin's manifest), split
icon purposes, added `id`/`scope` and a 180px `apple-touch-icon`, made
`theme-color` follow dark mode, and added `viewport-fit=cover` with
safe-area offsets for the drawer and toast. Remaining work filed as
GitHub issue #136. Created [[PWA]]; updated [[index]] and [[Tech Stack]].

## [2026-12-16] query | AI-native SDLC gap analysis

Compared the repo with Anthropic's AI-native SDLC playbook. Main gaps:
`main` is not protected, there is no `.claude/` config (hooks, skills,
agents, commands), no intent/spec/plan artifacts, no `REVIEW.md` or AI
PR review, no evals, lint is not in CI, and there is no telemetry. Also
found that `.github/copilot-instructions.md` still describes Postgraphile
and API v2. Added [[AI-Native SDLC Gap Analysis]] and updated `index.md`.

## [2026-12-16] update | AI-native Build and Test

Built the Build and Test stages from [[AI-Native SDLC Gap Analysis]].
- `yarn lint` had been crashing; CI didn't run it, so nobody noticed.
  Three causes, all fixed (details in [[Tech Stack]]): missing
  `@eslint/js` and `@eslint/eslintrc`, typescript-eslint refusing TS 7
  (fixed with the `typescript-6` alias and the `eslint-typescript6.cjs`
  shim), and ESLint 10 vs eslint-plugin-react (fixed with
  `fixupConfigRules`).
- Fixed the 11 errors that had built up while lint was broken (Prettier,
  unused imports). Lint now ignores the generated `gql/` folder and runs
  in `pull_request.yml`.
- Mock sign-in (`VITE_MOCK_AUTH`, `src/mock/mockAuth.ts`) and
  `yarn ui-check` (Playwright screenshots on the mock API).
- New root `CLAUDE.md` sections, `.claude/` hooks, `verifier` agent,
  `fix-bug` and `api-v3-service` skills, and `changes/README.md`. The
  Copilot file now only points to `CLAUDE.md`.
- Fixed contradictions:
  - `Ledger App/CLAUDE.md` said the app runs on v2; it runs on v3.
  - [[Tech Stack]] described the unpushed `chore/tooling` lint setup and
    graphql 16.
  - [[Build and Test]] said there were no screen tests.
Pages: [[Claude Code Setup]] (new), [[Build and Test]], [[Tech Stack]],
[[CI and Deployment]], [[Environment Variables]],
[[AI-Native SDLC Gap Analysis]], `index.md`, `../CLAUDE.md`.

## [2026-12-16] update | Block reading env files

The user asked that Claude never read `.env`; `.sample.env` stays
readable. Added `permissions.deny` Read rules and the
`block-env-read.mjs` PreToolUse hook (Read, Grep, Bash). Tested with 25
cases and live in-session: Read was refused by the deny rule and `cat`
by the hook, while `.sample.env` still reads. Side effect: Bash commands
whose text names an env file (heredocs, `commit -m`) are blocked too.
Updated [[Claude Code Setup]] and `../CLAUDE.md`.

## [2026-12-16] update | Env-file hook blocks reads, not mentions

The first version matched text, so it blocked commit messages and
heredocs that only mentioned `.env`. The user asked that it only stop
reads. `block-env-read.mjs` now parses the command and blocks an env
file only when it is read:
- as a file argument, an input redirect or a glob match;
- in interpreter code;
- by a recursive grep/rg over a folder that holds one.
The Grep tool is blocked only for env files that are not git-ignored.
Added 72 tests (`yarn test:hooks`, now in CI), and set Jest `roots` to
`src/`. Checked live: commit `-m` and `echo` mentions pass, `grep X .env`
and `grep -r` over the repo are blocked, and the Read tool is denied.
Updated [[Claude Code Setup]], [[Build and Test]], [[CI and Deployment]]
and `../CLAUDE.md`.

## [2026-12-20] update | Toast redesign on Radix Toast

The user asked for better-looking, easier-to-use toasts, kept top-right,
glass style with animated icons, stacked as a deck, built on Radix.
`Notification`/`Toast` now use `@radix-ui/react-toast` (pinned to the
version Themes uses) with a Themes `Card`. Added: type icons, a labelled
dismiss button with a countdown ring, 5 s for errors, pause on
hover/focus, swipe to dismiss, screen-reader announcements, a deck that
fans out, duplicate drop and a cap of 3 in `addNotification`. Fixed on
the way: z-index under Drawer/Menu, `.reverse()` mutating the atom, the
1 s gap after a toast left. Found while building: React synthetic events
from portalled toasts don't reach the viewport (use DOM listeners), and
Radix keeps timers paused while focus sits on an empty viewport. Updated
[[Notifications]], [[Tech Stack]].

## [2026-12-20] update | Plans move from files to GitHub issues

The user asked not to commit plan files, then chose GitHub issues for
them. A plan is now an issue labelled `plan` with a `Branch:` line, in
the format of `.github/ISSUE_TEMPLATE/plan.md`; `changes/` is removed.
CLAUDE.md says how to create one with `gh api` (cloud sessions refuse
`gh issue`) and that the public repo means no secrets in plans. The
`verifier` agent finds the plan by label and branch. The toast redesign
plan is #140. Updated [[Claude Code Setup]] and
[[AI-Native SDLC Gap Analysis]].

## [2026-12-20] update | Toasts switch from glass to solid

The user asked for a solid style and chose the type's colour as a fill
(Radix "solid") over an opaque neutral card. The card is now step 9 of
the type's scale, with text, badge, ✕ and ring in `--<color>-contrast`;
amber and sky get dark text automatically. Behaviour is unchanged.
Updated [[Notifications]]; plan issue #140 has a comment on the change.

## [2026-12-20] update | Toast message typos

Fixed four misspelled success toasts: "AddExpense sucess" (Home, More),
"AddIncome sucess" (More) and "Delete transaction succes"
(TransactionList) now say "success". No test checked these strings.
Updated [[Known Issues]]; the identifier typos listed there remain.

## [2026-12-20] update | Remove the countdown ring from toasts

The user asked to remove the "loading" from toasts: the ring that drained
around ✕ read as a loading spinner. Removed it with its keyframes and the
`onPause`/`onResume` state that only fed it. The ✕ is a plain
`IconButton` in the contrast colour. Auto-hide, pause on hover/tap, swipe
and the deck are unchanged (rechecked in the browser). Also fixed the
previous entry's header type (`fix` is not one of ingest/query/lint/update).
Updated [[Notifications]].

## [2026-12-20] update | "AddExpense success" toast now says "Expense added"

At the user's request, the success toast after adding an expense (Home
and More) now reads "Expense added". The other success toasts
("AddIncome success", "AddTransfer success", …) keep their wording for
now.

## [2026-12-22] update | Plain wording for every success toast

At the user's request, all success toasts now follow "<Thing> <past
verb>", like "Expense added": Income added, Transfer added, Account
created/updated/deleted, Category created/updated/deleted, Transaction
updated/deleted. Error toasts keep their wording. Updated
[[Notifications]].

## [2026-12-22] update | Merge #137 (PWA safe areas) into the toast redesign

#137 gave the old toast top and right safe-area insets. The redesigned
viewport only had top and bottom; it now uses the inset of every edge it
sits on, and its width allows for both sides. Updated [[Notifications]],
[[PWA]].

## [2026-12-22] update | Arrange accounts on Home

Holding a Home card opens an arrange view to drag accounts into order
(`feat/account-arrange-view`, plan in
`changes/feat/account-arrange-view/plan.md`). The order is kept per
device in `accountOrderState`; `orderedAccountsState` feeds Home, More,
the balances drawer and account settings. Home now tracks the selected
account by id. Checked in headless Chromium: drag with edge scroll,
Done, and the order after a reload. Updated [[Home Screen]],
[[State Management]], [[Account]] and `index.md`.

## [2026-12-22] update | write-code skill replaces fix-bug

Added `.claude/skills/write-code/`, adapted from ledger-api-v3's
`write-code` (sent by backend agent, 2026-12-22): place the change, TDD
slices, gitmoji shortcode commits as you go, never push. Dropped its DDD,
ktlint and domain-model-review parts. Merged `fix-bug` into it as "Bug
fixes" and deleted `fix-bug`; the `protect-paths.mjs` comment now points
there. Updated [[Claude Code Setup]], [[AI-Native SDLC Gap Analysis]] and
`index.md`.

## [2026-12-23] update | Toasts are neutral and minimal

The user didn't like the colour-filled cards and asked for "solid
minimal". The card is now an opaque neutral panel for every type, and
only the icon carries the type's colour. Removed the badge circle, the
top highlight, the coloured glow and the success ripple. Behaviour is
unchanged. Updated [[Notifications]].

## [2026-12-23] fix | Dropped card scrolled out of the arrange strip

Dropping a card in the first slot scrolled the strip 126 px, hiding it.
Cause: CSS scroll snapping follows the snapped card when the order
changes. Removed snapping from `AccountArrange`. jsdom can't scroll, so
the test in `Home.test.tsx` checks the strip's styles; the drags were
measured in headless Chromium. Updated [[Home Screen]].

## [2026-12-23] update | open-pr skill

Added `.claude/skills/open-pr/` with `scripts/pr-shots.mjs`, a scenario
runner for PR screenshots. Tried it on the account arrange view (PR #142).
Kept apart from code-writing skills because opening a PR pushes. Updated
[[Claude Code Setup]] and `index.md`.

## [2026-12-23] fix | ui-check left its dev server running

`yarn ui-check` started Vite through `yarn` and killed only `yarn`, so
Vite kept port 3100 and the next run failed with "Port 3100 is already in
use". It now starts Vite directly and stops it when the script ends.
Checked with back-to-back runs and a run that fails to open Chromium.
Updated [[Build and Test]].

## [2026-12-24] fix | Review findings on the account arrange view

Five findings from the PR #142 review, each fixed with a failing test
first. Home: Tab reaches only the selected card, and its label includes
the balance. More holds its accounts by id, as an order change in another
tab made it post to a different account than shown. The arrange view
announces names and positions. Saving an order keeps other users' ids.
The Tab bug was reproduced in headless Chromium. Updated [[Home Screen]],
[[More Screen]] and [[State Management]].

## [2026-12-25] update | Toasts get a soft background colour

The user wanted a background colour after seeing the neutral cards. Each
type now has a soft step-4 tint with step-12 text and a step-11 icon and
✕, between the strong step-9 fill they disliked and the neutral card.
Layout and behaviour are unchanged. Updated [[Notifications]].

## [2026-12-25] update | Merge #142 (arrange accounts) into the toast redesign

Kept #142's `baseAccounts` handling in Home and More together with the
plain toast wording. The new `write-code` skill still told Claude to
commit `changes/<branch>/plan.md`; it now follows the plan-issue rule.
#142's own plan file stays in `changes/`. Updated
[[AI-Native SDLC Gap Analysis]].

## [2026-12-26] update | Toasts lose their border

At the user's request, removed the hairline around each toast, and the
1px gap Radix Themes' `Card` keeps for its own border. The soft shadow
now separates stacked cards. Updated [[Notifications]].

## [2026-12-26] update | Toast icons no longer repeat the ✕

Error toasts showed ✕ twice: as the type icon and as the dismiss button.
Danger is now ! in a circle and warning ! in a triangle; success and info
got circles to match. Updated [[Notifications]].

## [2026-12-25] update | Dev team plugin

The user wants to lead a team of agents across many repos. Created the
public plugin repo `oat9002/oat-dev-team` (`/dev-team:team`, developer,
reviewer, verifier) and turned it on in `settings.json`. Gave this repo's
`verifier` a memory. Found that cloud sessions turn agent memory off, so
`settings.json` sets `CLAUDE_CODE_DISABLE_AUTO_MEMORY=0`. Tested in a
throwaway repo: the hook blocked a reviewer edit, and a new reviewer
recalled a saved lesson. Not yet tested: loading the plugin in a new cloud
session, and a full team task. Updated [[Claude Code Setup]], `index.md`.

## [2026-12-26] update | Dev team loads from the account, plan skill

A test cloud session showed that plugins named in `settings.json` are not
installed there, so those settings are removed. The plugin is saved to the
user's claude.ai account instead, and its agents then loaded. Added
`/dev-team:plan` to the plugin. Updated [[Claude Code Setup]]. A trial plan
found that [[Known Issues]] items 6 and 10 look fixed already; not yet
checked or closed.

## [2026-12-28] update | Dev team command renamed

`/dev-team:team` is now `/dev-team:implement`. It also opens the pull request
when the lead agrees, and handles its comments. The plugin supports GitLab
too. Updated [[Claude Code Setup]].

## [2026-12-28] update | Plans go straight to an issue

`/dev-team:plan` now creates the issue without asking, and the lead reviews it
there instead of on an HTML page. "Approve" in the chat starts the build.
Updated [[Claude Code Setup]].

## [2026-12-28] update | Dev team asks less

After the plan is approved, `/dev-team:implement` decides low-risk steps itself,
commits the agents' memory and opens the pull request without asking. The lead
still approves the plan and merges. Updated [[Claude Code Setup]].

## [2026-12-28] fix | Swap From and To in a transfer

With two accounts, neither From nor To could be changed, because each
dropdown hid the other's account. Both now list every account, and picking
the one on the other side swaps them. `Dropdown` now follows its
`defaultValue`. Plan: issue #144. Updated [[More Screen]],
[[Base Components]], [[Known Issues]].

## [2026-12-29] update | Models for the dev team

The user chose Sonnet for the `developer`, and Opus for planning, the `reviewer`
and the `verifier`. This repo's `verifier` replaces the plugin's, so it also sets
`model: opus`. Internet lookups go to a new `researcher` agent on Haiku.
Updated [[Claude Code Setup]].

## [2026-12-31] update | Pictures go into the issue itself

The user doesn't want pictures stored on a branch. The dev team plugin now uses
GitHub's own attachment upload (the one behind `gh --attach`, gh 2.99 or later).
It is refused in cloud sessions, so there the user drags the pictures in.
Updated [[Claude Code Setup]].

## [2026-12-22] update | Pastel balance cards and peeking carousel

The user asked to improve the balance card and chose the look from
mock-ups: flat pastel, no border, an icon per color, Radix wherever
possible, neighbour cards peeking in. White text on the old gradients had a
contrast of 1.3-1.7:1. `AccountCard` now uses Radix color steps, `Flex` and
icons, and picks its color by account id instead of slide index. Radix has
no carousel, so Swiper stays. Found while checking: with two accounts the
carousel doesn't move on a left swipe, also on the old code ([[Known Issues]]
17, not fixed here). Plan: `changes/claude/kind-mendel-ma7p6k/plan.md`.
Updated [[Home Screen]], [[Account]], [[Known Issues]].

## [2026-12-22] fix | Account carousel no longer loops

The previous entry described [[Known Issues]] 17 wrongly: slow drags work
with two accounts, and quick flicks are what fail, with three accounts too.
Swiper's `loop` moves slides during a swipe and runs out of them. Turned it
off; touch tests with 2, 3 and 4 accounts never land on a wrong card. Test:
`Home.test.tsx`, "keeps the account cards in a fixed order, without
looping". When simulating swipes, pass 50% of the card width or finish
within 300 ms, or Swiper rightly springs back.
The user asked to keep the plan in a GitHub issue: #141 replaces
`changes/claude/kind-mendel-ma7p6k/plan.md`.
Updated [[Home Screen]], [[Known Issues]].

## [2026-12-26] update | Card redesign rebased onto the arrange view

Rebased the card redesign onto #142. The arrange strip now uses the
carousel's Radix colors through `cardThemeFor(account.id)`, which replaces
`cardColors` and the color-by-name-order rule: that one shifted colors when
an account was added. Card labels read negative balances as `-฿1,234.00`,
like the card. Updated [[Home Screen]] and [[Account]].

## [2026-12-27] update | Money icons on the balance cards

The user picked Lucide's money icons over a Radix-only set and the old
decorative ones (heart, rocket, moon). Added `lucide-react`; only the 12
icons used are bundled. A calculator and a plain receipt replace the
credit card and the `$` receipt from the mock-up, because an icon comes
with the color, not the account's type. Updated [[Home Screen]],
[[Tech Stack]].

## [2026-12-29] update | Choose an account's color in settings

The edit account dialog has a color picker, and the settings list shows
each account's color (plan: issue #141). The user chose the dialog over
tapping the dot, and saving on the device over waiting for an API field.
A browser check found that after a reload only the first card had its
saved color: Jotai 3 loads `atomWithStorage` on the first subscription
and doesn't tell the others. Fixed with `getOnInit`; test in
`src/tests/common/shareState.test.ts`. Reopening the dialog after a
Cancel now shows the saved values; after a refused save it still shows
what was typed (`Modal`'s new `onCancel`; corrected 2026-12-31). Updated
[[Settings Screens]], [[Base Components]], [[State Management]],
[[Home Screen]], [[Account]] and `index.md`.

## [2026-12-31] update | Carousel stays without looping

PR #143 traced the lost flicks to `loop` together with `centeredSlides`,
not `loop` alone. A trial of the new cards with `loop` and no
`centeredSlides` passed 48 flicks with 2, 3 and 4 accounts, but the user
chose to keep looping off. Updated [[Home Screen]], [[Known Issues]].

## [2027-01-01] update | `formatMoney` moved to the shared utils

Review of PR #148: the card's balance formatter moved from `AccountCard` to
`src/common/utils.ts` as `formatMoney`. Same behavior. Updated
[[State Management]].

## [2027-01-01] update | `formatCardBalance` is back in `AccountCard`

The move to the shared utils as `formatMoney` was undone at the lead's
request in the review of PR #148. Reverted [[State Management]].

## [2027-01-02] fix | Bottom menu sat too high on phones

The menu's 24 px gap and the bottom safe-area inset added up to 58 px on
an iPhone (plan: issue #149). The gap is now the larger of 12 px and the
inset: 34 px on an iPhone with a home bar, 12 px with no inset. The
drawer and the page's bottom padding follow it through `bottomMenu` in
`src/common/constants.ts`. Test in `src/tests/menu/Menu.test.tsx`.
Updated [[Bottom Menu]], [[PWA]], [[Build and Test]],
[[AI-Native SDLC Gap Analysis]].
