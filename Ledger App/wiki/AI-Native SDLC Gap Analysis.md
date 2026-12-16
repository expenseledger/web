---
type: synthesis
tags: [process, ai, ci, roadmap]
sources: [CLAUDE.md, .github/workflows/, .github/copilot-instructions.md, .mcp.json, package.json, raw article "The AI-native SDLC playbook" (claude.com, 2026-08-21)]
updated: 2026-12-16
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

### 3. Build
- **`CLAUDE.md` holds no commands or conventions.** These live in
  `.github/copilot-instructions.md`, which is out of date: it still says
  Postgraphile and API v2. Add Commands, Conventions, *Things Claude gets
  wrong*, and a *Verifying your work* block (build/test/lint with expected
  output, plus "fix the code, not the test"). Keep it short and point to
  the wiki for depth. Then delete the Copilot file or make it point here.
- **No `.claude/` directory**: no `settings.json`, hooks, skills, agents or
  commands.
- **No `plan.md` convention.** Plan mode exists, but approved plans are not
  committed and no hook keeps them in step with the code.
- **No build-time hooks.** Needed:
  - PreToolUse: block edits to generated or locked paths
    (`src/service/model/gql/`, `yarn.lock`, `.yarn/releases/`) and to `.env*`.
  - PostToolUse: run `prettier --write` and `eslint --fix` on the edited file.
- **No skills.** Candidates: `api-v3-service` (service no-throw contract,
  keep `mockV3` in step with the backend, codegen after schema changes),
  `wiki-ingest` (the ingest workflow in `Ledger App/CLAUDE.md`),
  `ui-component` (Radix and base-component conventions).
- **No subagents.** Candidates for `.claude/agents/`: `verifier` (start
  with the mock URL, use Playwright on the changed flow and two
  neighbouring flows, report against `plan.md`, change nothing),
  `simplifier`, and `wiki-maintainer`.
- **`.mcp.json` only lists a local IDE server** (`idea`), so cloud sessions
  cannot reach it. Add a browser/screenshot MCP for the UI loop.

### 4. Test
- **Lint is not run in CI.** `yarn lint` exists but `pull_request.yml`
  skips it. Coverage is not reported either.
- **No browser, e2e or screenshot tests.** Only Jest/jsdom. The UI
  feedback loop (implement, screenshot, compare) has no tooling.
- **No fail-first rule for bug fixes** (commit a failing test, then fix it
  without editing the test). Nothing enforces it — no hook and no review rule.
- **No agent evals.** Missing: `evals/*.json` (20–50 real tasks; recent merged PRs
  such as #130–#135, replayed from their parent commits, are ready-made cases),
  `evals/check.sh`, `.github/workflows/agent-evals.yml` (runs on changes to
  `CLAUDE.md` and `.claude/**`, plus nightly), and an `ANTHROPIC_API_KEY`
  secret.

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

1. **Guardrails:** protect `main`, add lint to CI, expand `CLAUDE.md`
   (retire the Copilot file), `.claude/settings.json` with format and
   protected-path hooks, PR template.
2. **Loop artifacts:** `intent/` + templates, `/intent` and `/spec`
   commands, committed `plan.md`, `verifier` agent plus Playwright.
3. **Review:** `REVIEW.md`, `claude-code-action` (`@claude`, auto-review),
   failure triage, `CODEOWNERS`.
4. **Evals:** 20 cases from past PRs, `agent-evals.yml`, pass-rate gate.
5. **Deploy gates:** `production` environment reviewers, release hook,
   `rollback` workflow.
6. **Maintain:** Dependabot + CodeQL, CI-health bands workflow, then
   frontend error telemetry.

Steps 1–3 must come first. Steps 4–6 can run in parallel after that.
