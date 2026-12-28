---
name: Plan
about: The approved plan for a change (one issue per branch)
title: "Plan: "
labels: plan
---

Branch: `<branch-name>`

Status: approved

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

<!--
This repository is public: never put secrets, env values or internal
hostnames in a plan.
If the work departs from the plan, edit this body and add a comment that
says what changed and why. Set Status to done when the work is finished;
the PR closes the issue on merge ("Closes #N").
-->
