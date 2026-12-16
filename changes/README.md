# changes/

One folder per change, named after its branch (e.g. `changes/fix-toast-on-load/`).
Each step of the work saves a file here, and the next step reads it:

| File | Written at | Status |
|---|---|---|
| `intent.md` | Plan: the problem, in the requester's words | planned |
| `spec.md` | Design: requirements and flagged concerns | planned |
| `plan.md` | Build: the approved plan from plan mode | **in use** |

Commit the folder with the change, so the PR carries its own reasoning.
Small, one-file fixes don't need a folder.

## plan.md

```markdown
# Plan: <change title>

Status: approved | done | superseded

## Goal
One or two sentences: what changes for the user.

## Files that change
- `src/...` — what and why

## Order of work
1. Failing test for ... (bug fixes: test first)
2. ...

## Risks
- What could break, and the riskiest step.
- Options considered and not taken.

## Proof
- `yarn lint`, `yarn test`, `yarn build` pass
- `yarn ui-check <routes>` passes; screenshot shows ...
- Specific: `src/tests/X.test.tsx` "<test name>" passes
```

If the work departs from the plan, update `plan.md` in the same commit.
