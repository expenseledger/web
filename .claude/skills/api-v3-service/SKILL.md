---
name: api-v3-service
description: How to add or change a GraphQL call to API v3 in this app — a new query or mutation, a new field, or a change to an existing service function in src/service/. Use it when touching src/service/*.ts, schema.graphql, src/mock/mockV3.ts or the Requests/Responses models.
---

# Add or change an API v3 service call

Read the wiki first: `Service Layer`, `API v3`, `API v3 Operations` and
`GraphQL Codegen` in `Ledger App/wiki/`.

## Rules

- **Components never call Apollo.** All GraphQL goes through a function in
  `src/service/<entity>Service.ts`.
- **Services don't throw** (`getUserData` and the `fetchAll*` helpers are
  the documented exceptions). On `response.error` or a caught exception,
  `log(...)` it and return the neutral value: `[]`, `{ x: null, errorCode }`
  or `{ isSuccess: false, errorCode }`. Get `errorCode` with
  `getErrorCode` from `helper/errorHelper.ts`, so the toast can describe it.
- **Money:** every amount or balance you send goes through `roundMoney`
  (`helper/moneyHelper.ts`). v3 rejects sub-minor amounts.
- **Paging:** connections take `first` ≤ `MAX_PAGE_SIZE` (50). Use
  `fetchAllPages` from `helper/pagingHelper.ts`. Don't hand-roll cursors.
- **Mapping:** convert server shapes in `src/service/helper/*`
  (`mapTransactionFromServer` turns dates into `Date` with dayjs).

## Steps

1. **Schema.** `schema.graphql` is copied from the backend (see its header
   comment). Only change it to match a backend change you can cite. Add a
   header line with the backend commit. If you're unsure, ask the user or
   the backend agent named in `Ledger App/CLAUDE.md`.
2. **Document.** Write the operation with `graphql(\`...\`)` in the
   service file and reuse the fragments (`PlainCategory`, etc.).
3. **Types.** Run `yarn gen-gql-model`. Never edit
   `src/service/model/gql/` by hand: a hook blocks it.
4. **Request/Response.** Add or extend the interfaces in
   `src/service/model/Requests/index.ts` and `Responses/index.ts`.
5. **Mock.** Make `src/mock/mockV3.ts` behave like the backend: validation
   order, error codes, balances and paging. Service tests and
   `yarn ui-check` both run against it.
6. **Tests.** In `src/tests/service/<entity>Service.test.ts`, cover the
   happy path, a backend error code (through the mock's real validation),
   and an unexpected error (`jest.spyOn(mockClient, "query" | "mutate")
   .mockRejectedValueOnce(...)`). For the last two, assert the neutral
   return value.
7. **Callers.** Check the neutral value, show a toast through the
   notification helper, and keep balances in step (wiki: `Balance Sync`).
8. **Verify and record.** Run lint, test, build and `yarn ui-check`. Then
   update `API v3 Operations` and `Service Layer` in the wiki, and add a
   `log.md` entry.
