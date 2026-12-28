---
type: ops
tags: [ai, tooling, claude-code]
sources: [CLAUDE.md, .claude/settings.json, .claude/hooks/, .claude/agents/, .claude/skills/, changes/README.md, .github/copilot-instructions.md]
updated: 2026-12-28
---

# Claude Code Setup

These are the Build and Test parts of the AI-native SDLC
([[AI-Native SDLC Gap Analysis]]). Everything listed is checked into the
repo, so every Claude Code session on it, local or cloud, gets the same
setup.

## Instructions

- `CLAUDE.md` (root) contains: commands; "Verifying your work" (lint,
  test, build, `yarn ui-check`, each with its expected last line); the
  `plan.md` rule; conventions; and **Things Claude gets wrong**. Add a
  correction there when Claude repeats a mistake. The wiki holds the
  depth.
- `.github/copilot-instructions.md` only points to `CLAUDE.md`. Its old
  copy described Postgraphile/API v2.
- `changes/README.md`: one folder per branch. `plan.md` is in use now;
  `intent.md` and `spec.md` are planned.

## Hooks (`.claude/settings.json`)

| Hook | Script | Does |
|---|---|---|
| PreToolUse on Edit/MultiEdit/Write/NotebookEdit | `.claude/hooks/protect-paths.mjs` | Blocks (exit 2, with the reason) edits to `src/service/model/gql/`, `yarn.lock`, `.yarn/releases/` and `.env*` other than `.sample.env`. While `.claude/tests-locked` exists (or `CLAUDE_LOCK_TESTS=1`), it also blocks `src/tests/` and `*.test.*` |
| PreToolUse on Read/Grep/Bash | `.claude/hooks/block-env-read.mjs` | Blocks reading `.env` and `.env.*` through Read, Grep, or a shell command that actually reads one (details below). `.sample.env`, `.envrc`, `process.env` and `import.meta.env` stay allowed. Added at the user's request, 2026-12-16 |
| PostToolUse on Edit/MultiEdit/Write | `.claude/hooks/format-and-lint.mjs` | Runs Prettier on the file, then `eslint --fix` for `src/` files. Remaining errors go back to Claude (about 1s per file) |

- The hooks are written in Node, not shell + jq, so they work on any
  machine that can run the app.
- They only guard Claude's file tools. Edits through Bash (e.g. `yarn
  add` changing `yarn.lock`) still go through; that is intended.
- They are advisory guardrails, not enforcement. CI (lint, build, test)
  is the check that counts, and only once `main` is protected.
- `settings.json` also has `permissions.deny` for
  `Read(./.env)`, `Read(./.env.*)`, `Read(**/.env)` and `Read(**/.env.*)`.
  These cover the Read, Grep and Glob tools; the hook adds the Bash
  layer.
- The Bash check parses the command, with a small shell lexer for
  quotes, `$(…)`, backticks, heredocs, pipes and redirects. It blocks
  only real reads (2026-12-16, after the first version, which matched
  text, blocked commit messages):
  - An env file as an argument of a command that may read it: `cat`,
    `cp`, `grep`, `source`/`.`, `diff`, `node --env-file=…`, or globs
    such as `.*` that match one.
  - `< .env` redirects and `<(cat .env)`.
  - Code that interpreters run: `python -c`, `node -e`, `bash -c`, and
    heredocs piped into them.
  - A recursive `grep -r`, or `rg --hidden`/`-uu`, over a folder that
    holds an env file. The check looks at the folder on disk, so there
    is no false positive when no env file exists.
- Allowed: commit messages, `echo`/`printf`, heredocs written to files,
  `ls`/`test`/`touch`/`rm`, `--exclude=.env*`, and `.sample.env`.
- The Grep tool is blocked only when a searched env file is *not*
  git-ignored, because ripgrep already skips ignored ones.
- Gaps:
  - Indirect reads: `find -exec cat`, `xargs cat`, a script that loads
    the file itself. `yarn start` loading it through Vite is fine, because
    Claude never sees the values.
  - Python or Node code that merely mentions `.env` is treated as a read.
  - For a hard guarantee, also deny the path in sandbox or managed
    settings.
- About 40 ms per call. Tests: `yarn test:hooks` (72 cases with a
  fixture repo; also in CI). Jest's `roots` is `src/`, so `yarn test`
  doesn't run them.
- `settings.json` also pre-allows read-only and check commands (`yarn
  lint/test/jest/compile/build/ui-check`, `git status/diff/log`).
  Personal overrides go in `.claude/settings.local.json`, which is
  git-ignored.

## Subagents (`.claude/agents/`)

- `verifier`: a fresh-context final check after implementation. It runs
  lint, test and build, then `yarn ui-check` on the affected routes plus
  two neighbouring screens, and reads the screenshots. It checks the
  diff against `CLAUDE.md` conventions and `changes/<branch>/plan.md`,
  then gives PASS/FAIL with findings. It never edits code. It keeps its own
  memory (see below).

## Dev team plugin (`oat9002/oat-dev-team`)

`/dev-team:implement <task>` runs a task with a team of agents. The human is the
lead: they approve the plan (Gate 1) and merge the result (Gate 2). In between, the
team decides low-risk steps itself and reports them. It asks only before it changes
what was approved, does something hard to undo, or touches security. Use it for
work with several steps. A normal session is cheaper for a small fix.

`/dev-team:plan <idea>` creates a GitHub issue with the plan, without asking first:
a summary, pictures of the mock UI or diagrams, the files, then full detail for the
agents. The lead reviews it there, asks for changes in the chat, and says
"approve" to start the build. Pictures are saved on the `dev-team-assets` branch;
don't merge or delete it. `/dev-team:implement #<issue>` builds it, opens the pull
request and looks after its comments. For an existing one, run
`/dev-team:implement <PR link>`.

- **Loop:** `developer` builds a task, then `reviewer` and `verifier` check it.
  Findings go back to the developer until both pass. It stops and asks after 5
  rounds, or when a problem survives 2 fixes. It uses this repo's `verifier`,
  not the plugin's.
- **Where it lives:** the agents and the skill are in the public repo
  `oat9002/oat-dev-team`, shared by many projects. Each person loads it from
  their claude.ai account (**Save plugin**), or with `/plugin install` on their
  own computer. Cloud sessions ignore plugins named in a repo's `settings.json`
  (tested 2026-12-25). App rules stay here in `CLAUDE.md` and the project
  skills.
- **Memory:** each agent saves short lessons in `.claude/agent-memory/<agent>/`
  (`dev-team-developer`, `dev-team-reviewer`, `verifier`). They come only from
  confirmed results and the lead's feedback, and are part of the pull request. This repo is public, so they are too.
- **`CLAUDE_CODE_DISABLE_AUTO_MEMORY` is `0` in `settings.json`** because cloud
  sessions turn agent memory off by default (seen 2026-12-25). It also turns on
  Claude's own auto memory for the main session.
- The plugin's hook blocks edits by `reviewer` and `verifier` outside their own
  memory folder. It doesn't cover changes made through Bash.

## Skills (`.claude/skills/`)

- `fix-bug`: a test-first loop. Reproduce, write a failing test, confirm
  it fails for the right reason, `touch .claude/tests-locked`, fix,
  unlock, verify, then record the fix in the wiki log.
- `api-v3-service`: how to add or change a service call. Covers schema
  provenance, `graphql()` documents, codegen, Requests/Responses, the
  no-throw rule, `roundMoney`, paging, keeping `mockV3` in step, the
  three kinds of test, and the wiki pages to update. See
  [[Service Layer]].
- The unpushed `chore/tooling` branch has `write-code` and
  `request-api-change` skills ([[PR Split]]). Merge or reconcile them
  with these when that branch is rebased.

## MCP

- `.mcp.json` only has `idea` (the JetBrains IDE server on localhost),
  so cloud sessions can't reach it. UI checks use the `yarn ui-check`
  script instead of a browser MCP.
