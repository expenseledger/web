# Plan: shared dev team plugin (`oat-dev-team`)

Status: approved

## Goal

You want to work as lead engineer: you plan, delegate and check the final
result, and Claude agents do the work in between. You have many repos and use
cloud sessions, so the team lives in one plugin repo that each project turns on.

This plan builds version 1 and tries it in `expenseledger/web`. Each task covers
one repo. Tasks that change several repos together come later.

## Before building: the new repo

`oat-dev-team` will be **public** (your decision). I assume it is
`oat9002/oat-dev-team`. It isn't in the list of repos this session can reach.

1. You make it public in GitHub: repo Settings > General > Danger Zone > Change
   visibility.
2. I attach it with push access. If that is refused, you give the Claude GitHub App
   access: https://github.com/apps/claude/installations/select_target

Nothing else starts until this works.

## Part 1: `oat-dev-team` repo

```
.claude-plugin/marketplace.json              marketplace "oat-dev-team"
plugins/dev-team/.claude-plugin/plugin.json  plugin "dev-team"
plugins/dev-team/skills/team/SKILL.md        started with /dev-team:team <task>
plugins/dev-team/agents/developer.md
plugins/dev-team/agents/reviewer.md
plugins/dev-team/agents/verifier.md
plugins/dev-team/hooks/                      keeps reviewer and verifier from editing code
README.md                                    how to turn it on, use it, change it
```

No file names a project, language or command. Agents get those from each
repo's `CLAUDE.md`. If it lists no checks, they look in the build files and CI
config, and say so in the report.

### `/dev-team:team` skill (the coordinator)

Only you can start it (`disable-model-invocation: true`). Steps:

1. **Understand.** Read `CLAUDE.md` and the relevant code. Ask you only what the
   code can't answer.
2. **Plan.** Write goal, files, ordered tasks, risks, and proof for each task.
   Use the repo's own plan format and location if it has one (`web`:
   `changes/README.md`), otherwise `changes/<branch>/plan.md`.
3. **Gate 1: you approve the plan.** No code is written before this.
4. **Build loop, for each task in order** (see below). Commit when the task passes.
5. **Final check.** After the last task, reviewer and verifier check the full diff
   once. Problems go back into the loop.
6. **Gate 2: you check the result.** Report what changed, check output,
   screenshots, open findings, and any departure from the plan. Push only to the
   session's branch. Never merge, and open a PR only if you ask.
7. **Learn.** After your feedback, each agent is told how its work turned out and
   updates its memory (see "Agent memory"). You see the memory changes, then they
   are committed and pushed.

### The loop: developer, reviewer and verifier

```
developer builds -> reviewer + verifier check -> both pass? -> commit, next task
      ^                                              | no
      +------------- findings to fix <---------------+
```

- **Passing** means the reviewer has no open bugs and the verifier reports PASS.
  Small concerns don't block; they are listed for you at Gate 2.
- **If the first check passes, there is no loop.** It repeats only when needed.
- **The coordinator carries the messages**, because agents report to it and not to
  each other. It passes on findings in full, with file:line and failing output.
- **The same developer continues** each round, so it remembers its work. The
  reviewer confirms its old findings are fixed and checks the new changes. The
  verifier runs the checks again.
- **The developer can dispute a finding** with evidence. The coordinator decides,
  and disputed findings are shown to you.
- **It stops and asks you** after 5 rounds on one task, when the same problem
  survives 2 fixes, or when the plan itself is wrong. It never weakens or skips a
  test to pass.
- **If the repo has its own `verifier`**, the loop uses that one.

### Agent memory

Each agent has its own memory in the project repo, through Claude Code's built-in
`memory: project` setting. It reads the memory at the start of every task.
Files are under `.claude/agent-memory/<agent>/MEMORY.md` and are committed, because
a cloud machine is temporary and unsaved memory would be lost.

| Agent | Did well | Got wrong |
|---|---|---|
| `developer` | Approaches that passed the first check | Confirmed findings, and their cause |
| `reviewer` | Real bugs it found | False alarms, and bugs it missed that the verifier or you found |
| `verifier` | Checks that caught real problems | Things it passed that you rejected, and wrong failures |

- **Lessons come from results, not from the agent's own opinion:** confirmed
  findings, failed checks and your feedback at Gate 2.
- **Each lesson is short:** what happened, why, what to do next time, and the date.
- **Nothing is written when there is nothing new to learn.** Repeated lessons are
  merged and outdated ones removed, with a limit of about 50 lines per agent.
- **You see every memory change** in the Gate 2 follow-up and in the diff.
- **`CLAUDE.md` wins** if a memory disagrees with it. No secrets or personal data.
- **Lessons useful in every repo** are suggested to you as changes to the agent
  files in `oat-dev-team`. Agents don't change those themselves.

### Agents

| Agent | Tools | Rules |
|---|---|---|
| `developer` | All (inherits) | Does one task. Follows `CLAUDE.md` and matching repo skills. Writes tests; for a bug, the failing test comes first. Stays in scope, and stops and reports if the plan is wrong. Does not commit or push. |
| `reviewer` | Read, Glob, Grep, Bash, own memory | Finds bugs, missed cases, broken conventions and security problems. Gives file:line, a failure scenario and a severity. Skips style nits. |
| `verifier` | Read, Glob, Grep, Bash, own memory | Runs the repo's checks and tests each "Proof" item. Reports PASS, FAIL or PASS WITH CONCERNS, plus what it couldn't verify. |

`verifier` starts from `web`'s `.claude/agents/verifier.md`, with the app-specific
parts removed. Memory also gives an agent file-editing tools, so a hook limits
reviewer and verifier to their own memory folder (see Risks).

All agents use the session's model. We can pick cheaper ones after seeing results.

## Part 2: turn it on in `web`

On branch `claude/ecstatic-cray-c37q1q`:

- `.claude/settings.json`: add `extraKnownMarketplaces` (GitHub source
  `oat9002/oat-dev-team`) and `enabledPlugins` (`dev-team@oat-dev-team`). Keep the
  existing permissions and hooks.
- `Ledger App/wiki/Claude Code Setup.md`, `index.md`, `log.md`: describe the
  plugin and when to use it.
- `changes/claude/ecstatic-cray-c37q1q/plan.md`: this plan, in the repo's format.

- `.claude/agents/verifier.md`: add `memory: project`, and allow it to edit only
  its own memory. The rest stays the same.

`fix-bug` and `api-v3-service` stay as they are.

## Order of work

1. You make `oat-dev-team` public, and I attach it.
2. Write the plugin, validate it, and push it as the first commit on `main`.
3. Make the `web` changes, run the checks, commit and push the branch.
4. You start a new cloud session on that branch and run the trial task.
5. Fix what the trial shows, then turn it on in your other repos.

**Approving this plan includes pushing the first commit to `main` in
`oat-dev-team`.** `web` gets a branch push only, with no PR unless you ask.

## Risks and how we avoid them

| Risk | How we avoid it |
|---|---|
| Cloud sessions can't load the plugin | The repo is public. The trial in a new session confirms it before other repos use it. Fallback: copy the files into each project. |
| Secrets or private details become public | Memory holds technical lessons only, no secrets or personal data. You see each change before it is pushed. |
| An agent learns a wrong lesson | Only lessons backed by a failed check, a confirmed finding or your feedback. You can reject any of them. |
| Reviewer or verifier edits code | A plugin hook blocks their edit tools outside their own memory folder. Shell commands could still change files, so the coordinator compares `git status` before and after each run. |
| Memory conflicts between branches | Merge one team task per repo before starting the next. If a conflict happens, keep the lessons from both sides. |
| High cost | Use the team for multi-step work only. The loop ends when both checks pass, and stops at 5 rounds. |

## Not in version 1

- One task across several repos (also needs the API v3 repo, which isn't in the list)
- Developers working in parallel
- Specialist agents, such as frontend or backend
- Reuse of your `oat9002/ai-skills` repo, which I haven't looked at

## Proof

- `claude plugin validate` passes for the marketplace and the plugin.
- Loaded locally with `claude --plugin-dir plugins/dev-team`, the skill and all
  three agents are listed.
- In `web`: `yarn lint` ends with `0 errors`, `yarn test` has no failed suites,
  and `yarn build` ends with `files generated`. Nothing visible changes, so
  `yarn ui-check` isn't needed.
- In a new cloud session on the branch, `/dev-team:team` is available. A small real
  task from the wiki's `Known Issues.md` stops at both gates, and the reviewer and
  verifier both report. If the trial never loops, plant a bug in a throwaway branch
  and confirm that it is found, sent back, fixed and checked again.
- After the trial, the memory files hold only lessons backed by results, and are
  committed. In another new session, an agent can say what it learned.
- The hook blocks a reviewer or verifier edit to a source file, and allows an edit to
  its own memory, for both the plugin's `verifier` and `web`'s.
- Memory works for agents loaded from a plugin: confirm an agent writes to and reads
  from its folder, and note the exact folder name, which may include the plugin's
  name. If it doesn't work, the skill tells each agent to read and update the same
  files itself.

## Changes from the plan

- `settings.json` also sets `CLAUDE_CODE_DISABLE_AUTO_MEMORY=0`. Cloud sessions
  turn agent memory off by default, which the plan didn't expect.
- Plugin agents' memory folders include the plugin's name, such as
  `.claude/agent-memory/dev-team-developer/`.
- Cloud sessions don't install plugins from `settings.json`, so
  `extraKnownMarketplaces` and `enabledPlugins` are gone from it. The plugin is
  saved to the user's claude.ai account instead.
- Added later at the user's request: `/dev-team:plan`, which makes an HTML review
  page and saves the approved plan as a GitHub issue.
