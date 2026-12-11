---
title: Adapters
description: Run asasvirtuais on any database. IndexedDB with Dexie for prototypes, Prisma, Postgres, Firebase, or anything that implements find, list, create, update and remove.
order: 8
section: Core concepts
---

# Adapters

asasvirtuais doesn't own your database. Anything that implements `find`, `list`, `create`, `update` and `remove` is an
adapter, and the UI never knows which one it talks to.

## Prototype in the browser

```tsx
import { dexieInterface } from 'asasvirtuais-dexie'

<InterfaceProvider {...dexieInterface(schema)}>{children}</InterfaceProvider>
```

Everything runs on IndexedDB. Shape the whole UI with real forms and lists, then swap in `app/actions.ts` when you're
ready. The UI stays the same.

## Available adapters

| Package | Database |
|---|---|
| [`asasvirtuais-dexie`](https://www.npmjs.com/package/asasvirtuais-dexie) | IndexedDB in the browser, for prototypes and offline apps |
| [`asasvirtuais-prisma`](https://www.npmjs.com/package/asasvirtuais-prisma) | any database Prisma supports |
| [`asasvirtuais-firebase`](https://www.npmjs.com/package/asasvirtuais-firebase) | Firestore |

## Claude artifacts

`asasvirtuais/artifact` runs the same app inside a Claude artifact, on the artifact's own database (its `db`
capability). Rows are shared by everyone who may change the artifact's data, and stay between visits and republishes.

```ts
// app/db.ts
import { artifactInterface, browserInterface } from 'asasvirtuais/artifact'
import { schema } from './schema'

export const db = artifactInterface(schema, window.claude?.use('db') ?? null, {
  fallback: browserInterface(schema),
})
```

The table middleware and `app/interface.ts` (the artifact's `app/actions.ts`, without `'use server'`) call it as they
would any adapter, and `InterfaceProvider` takes the interface's five methods directly. When the view has no database
(signed out, a preview, or a viewer who may only read), every method goes to `fallback`, which keeps the rows in that
viewer's browser.

Other viewers' changes arrive through `live`, into the index the forms write to:

```tsx
// app/live.tsx
export function LiveCards() {
  const { set, unset } = useCards()
  useEffect(() => db.live('cards', { set, unset }), [])
  return null
}
```

The artifact is bundled into its page. When it outgrows the page, `app/db.ts` becomes another adapter and
`app/interface.ts` becomes `app/actions.ts`; the tables, middleware, forms and screens stay as they are.

## Write your own

An adapter is the raw interface in `app/db.ts`. Typed over the whole database schema with `asasvirtuaisInterface`:

```ts
import { asasvirtuaisInterface } from 'asasvirtuais/interface'
import { schema } from './schema'

export const db = asasvirtuaisInterface(schema, {
  find: async ({ table, id }) => { /* return the row */ },
  list: async ({ table, query }) => { /* return the rows matching query */ },
  create: async ({ table, data }) => { /* insert, return the row */ },
  update: async ({ table, id, data }) => { /* update, return the row */ },
  remove: async ({ table, id }) => { /* delete, return the row */ },
})
```

Each method returns the row (or rows) it touched. That is what lands in the reactive index. `list` receives the
FeathersJS-style [query](./interface.md#queries).
