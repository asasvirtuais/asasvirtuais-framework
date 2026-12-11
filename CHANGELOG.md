# Changelog

asasvirtuais follows semantic versioning. A major version changes how an app is wired and comes with the docs for the
new way; minors and patches don't ask an app to change.

## 6.2.0

- **Claude artifacts.** `asasvirtuais/artifact` runs the interface inside a Claude artifact. `artifactInterface(schema,
  claude.use('db'))` is the raw interface of `app/db.ts` over the artifact's own database: rows are shared by everyone
  who may change the artifact's data and kept between visits, and `db.live(table, { set, unset })` brings other
  viewers' changes into a table's index. A view without the database falls back to `browserInterface`, which keeps
  rows in the viewer's browser. `query` runs the interface's query operators on rows in memory.

## 6.1.0

- **The writable schema is enforced at runtime.** A table middleware made with `asasvirtuaisInterface(schema, …)` now
  parses `data` with the table's `writable` schema before `create` and `update` run: fields outside it are dropped,
  and data that doesn't match it is refused with `Invalid data`. On `update`, only the fields sent are checked and
  kept, so defaults never overwrite stored values. Server-set fields (owner, timestamps) are added inside the
  middleware, as before. The database interface (`asasvirtuaisInterface(databaseSchema, …)`) is unchanged.
- `parseWritable` is exported for server actions that write outside the interface.
- Automated tests: `pnpm test` runs the security model end to end (authorization in the middleware, the
  writable schema), mostly as negative tests. `pnpm typecheck` checks the types.

## 6.0.1

- Docs: the interface, feature-driven development, the comparison, Context7 config.

## 6.0.0 (2026-11-17)

- `asasvirtuaisInterface` types a table middleware with one table's schema, or an interface over every table with the
  database schema. One middleware per table in `packages/{model}/middleware.ts`.
- The five build stages (brief, specs, prototype, middleware, production) in the docs.

## 5.x (2026-09 to 2026-10)

- 5.0.0: the registry and forms rewritten; `'use client'` on every component.
- 5.1.x / 5.2.0: the single-record registry and `TableProvider` back in the registry; `Form` forwards `onResult`;
  `AGENTS.example.md`.

## 4.x (2026-04 to 2026-08)

- 4.0.0: the rewrite that settled forms, fields and actions as separate providers.
- 4.1.x: loading state in `useActionProvider`, `setField` fix.

Earlier versions: see the npm release history and the git log.
