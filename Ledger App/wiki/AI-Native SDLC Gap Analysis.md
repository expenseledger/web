---
type: synthesis
tags: [process, ai, ci, roadmap]
sources: [CLAUDE.md, .github/workflows/, .github/copilot-instructions.md, .mcp.json, package.json, raw article "The AI-native SDLC playbook" (claude.com, 2026-08-21)]
updated: 2027-01-02
---

# AI-Native SDLC Gap Analysis

What this repo lacks to run the loop from Anthropic's *AI-native SDLC
playbook*: **Plan → Design → Build → Test → Deploy → Maintain**. Each stage
commits an artifact the next stage reads:
`intent.md → spec.md → plan.md → diff + tests → review findings → incident → intent.md`.

The playbook is written for teams. This is a small repo, so enterprise-only
parts (managed settings through MDM, Claude Security, Claude Tag on-call,
OpenTelemetry dashboards) are marked optional.

## Already in place

- Knowledge base: root `CLAUDE.md` points to this wiki, which has a schema,
  `index.md`, `log.md` and ingest/query/lint workflows. It already does the
  playbook's "lessons file" job, and does more than the playbook asks.
- PR descriptions already follow a Problem/Summary shape (#131–#135).
- CI: `pull_request.yml` runs `yarn build` (which runs `tsc`) and `yarn test`
  on PRs to `main` — [[CI and Deployment]].
- Production deploys need a manual `release` dispatch, which acts as a
  human gate. Preview deploys run on a `/deploy` PR comment.
- A test backend exists: the in-memory v3 mock (`src/mock/mockV3.ts`) can
  serve `yarn start` with no real backend — [[Build and Test]]. This is the
  base for a verifier agent.

## Gaps by stage

### 1. Plan — intent capture
- **No intent home.** There is no `intent/` folder and no `intent.md`
  template (sections: Problem, Proposed outcome, Affected users and
  systems, Constraints, Open questions; header: Author, Status).
- **No `/intent` command or skill** that interviews the originator and
  writes the file.
- **Source of truth is not decided.** Work items exist only as PR text and
  `log.md` entries. `raw/` is meant for this kind of source but has never
  been created.

### 2. Design — spec
- **No `spec.md` step** and no `/spec` command that turns an accepted
  intent into a spec and flags concerns.
- **No policy skills** for spec checks. Candidates: UX/brand (Radix Themes,
  [[Base Components]], mobile-first), security (Firebase token handling,
  no secrets in `VITE_*`), API contract (v3 only, [[Service Layer]]
  no-throw rule).

### 3. Build — mostly done 2026-12-16 ([[Claude Code Setup]])
- ✅ `CLAUDE.md` now has Commands, Conventions, *Things Claude gets
  wrong* and *Verifying your work*. The Copilot file only points to it.
- ✅ `.claude/settings.json` hooks: block protected paths, format and
  lint each edited file, optional test lock.
- ✅ Plan convention: one GitHub issue per branch, label `plan`,
  template `.github/ISSUE_TEMPLATE/plan.md` (was `changes/<branch>/plan.md`
  until 2026-12-20).
- ✅ Skills: `write-code` (includes bug fixes), `api-v3-service`.
  ✅ Subagent: `verifier`.
- ⬜ No hook yet keeps the plan issue in step with the diff. For now that rule
  lives in `CLAUDE.md` and the verifier checks it.
- ⬜ Reconcile with the unpushed `chore/tooling` branch (its own skills
  and lint fix; [[PR Split]], [[Tech Stack]]).
- ⬜ Optional: `simplifier` subagent (the built-in `/simplify` covers
  this for now); a UI-conventions skill.

### 4. Test — partly done 2026-12-16
- ✅ `yarn lint` fixed (it had been crashing: missing packages, TS 7 vs
  typescript-eslint, ESLint 10 vs eslint-plugin-react) and added to
  `pull_request.yml`. It had 11 errors; all are fixed.
- ✅ UI feedback loop: `yarn ui-check`, running on the mock API with
  mock sign-in (`VITE_MOCK_AUTH`), saves screenshots and fails on errors
  ([[Build and Test]]).
- ✅ Fail-first rule: in `CLAUDE.md` and the `write-code` skill, enforced
  while `.claude/tests-locked` exists.
- ⬜ `yarn ui-check` is not in CI yet (it needs `npx playwright install
  chromium` in the workflow).
- ⬜ No coverage report or threshold. `PageSetting` has no tests, and
  the [[Bottom Menu]] only has one for its position.
- ⬜ No agent evals. Still needed: `evals/*.json` (20–50 real tasks;
  recent merged PRs such as #130–#135, replayed from their parent
  commits, are ready-made cases), `evals/check.sh`,
  `.github/workflows/agent-evals.yml` (on changes to `CLAUDE.md` and
  `.claude/**`, plus nightly), and an `ANTHROPIC_API_KEY` secret.

### 5. Deploy — review and gates
- **`main` is not protected** (GitHub API: "Branch not protected"). This
  must come first: an agent's changes need to go through PRs and checks
  before merge.
- **No `REVIEW.md`.** Needed: three review passes (bugs, security, match
  with spec/plan), Important vs Nit, at most 5 nits, skip
  `src/service/model/gql/`, `yarn.lock`, `.yarn/`. Repo-specific checks:
  `mockV3` matches the backend, wiki updated, service no-throw rule kept.
- **No AI review in CI.** Neither `claude-code-action` nor managed Code
  Review is set up, so `@claude` on a PR does nothing.
- **No PR template or `CODEOWNERS`.** The template would link the
  intent/spec/plan and paste verification output.
- **No failure triage.** Add an `if: failure()` step that runs `claude -p`
  on the build log and posts a 3-line summary.
- **Production gate exists only in CI** (manual `release` dispatch). Also
  needed: a GitHub `production` environment with a required reviewer, and
  a PreToolUse hook that blocks `vercel --prod` and `yarn release` in a
  session unless `RELEASE_APPROVAL` is set.
- **Rollback is not one rehearsed command.** Add a `rollback` workflow
  (`vercel rollback`) and document it in [[CI and Deployment]].

### 6. Maintain
- **No production telemetry.** There is no error tracking or metrics
  store, so there is no baseline to watch. CI failure rate and PR cycle
  time from the GitHub API are the cheapest first metric.
- **No detection or `bands.yaml`.** Needed: a scheduled workflow with a
  deterministic σ detector (1σ log, 2σ read-only Claude diagnosis, 3σ PR or
  runbook) that writes `intent.md`.
- **No recurring security scans.** No `dependabot.yml` and no CodeQL.
  Claude Security is enterprise-only and optional.
- **No incident → eval loop**, because the eval suite does not exist yet.

## Suggested order

1. **Guardrails:** ~~lint in CI, `CLAUDE.md`, hooks~~ (done
   2026-12-16). Still open: protect `main`, PR template.
2. **Loop artifacts:** ~~plan, `verifier`, UI check~~ (done).
   Still open: intent and spec (as sections of the plan issue, or issue
   templates)
   and `/intent` and `/spec` commands.
3. **Review:** `REVIEW.md`, `claude-code-action` (`@claude`, auto-review),
   failure triage, `CODEOWNERS`.
4. **Evals:** 20 cases from past PRs, `agent-evals.yml`, pass-rate gate.
5. **Deploy gates:** `production` environment reviewers, release hook,
   `rollback` workflow.
6. **Maintain:** Dependabot + CodeQL, CI-health bands workflow, then
   frontend error telemetry.

Steps 1–3 must come first. Steps 4–6 can run in parallel after that.
