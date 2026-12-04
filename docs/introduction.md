---
title: Introduction
description: asasvirtuais is a React and TypeScript framework of architectural decisions for apps written by coding agents. What it is, who it is for, and why it makes AI-built apps hold up.
order: 1
section: Start here
---

# Introduction

**asasvirtuais** is a React and TypeScript framework made of architectural decisions, so you (or your coding agent)
can skip making them and go straight to the feature. It is built and maintained by
[Asas Virtuais](https://asasvirtuais.com), a software consulting company.

Most stacks leave the same questions open for every feature: where the state lives, how a form reaches the server,
how lists refresh after a save, where the permission check goes. A coding agent answers them again in every session,
a little differently each time, and writes the boilerplate that comes with each answer. That is why AI-built apps
drift and break as they grow.

asasvirtuais answers those questions once, up front. A feature becomes a form on top of a table, and the only
questions left are about the product.

## In one minute

- **Forms do the work.** `Form` pairs fields with an async action and nests into multi-step flows. `CreateForm`,
  `UpdateForm` and `FilterForm` do the same against your tables.
- **No manual state.** Every CRUD operation returns rows into a reactive index, and every list and detail view of
  that table follows it. No `useState` copies of rows, no `revalidatePath`, no refetching.
- **One secured door per domain.** All reads and writes go through one CRUD interface, and each table's
  authorization lives once, in its own middleware.
- **One obvious way.** Fewer choices means a coding agent writes the same structure every time, and you review less.

```tsx
<UpdateForm table='todos' schema={schema} id={todo.id}>
  {form => (
    <input type='checkbox' checked={todo.done} disabled={form.loading}
      onChange={() => form.callback({ done: !todo.done })} />
  )}
</UpdateForm>
```

The permission check lives once, in the `todos` middleware. When the update resolves, every view of that todo
updates.

## Who it is for

- **Developers and teams building with coding agents** (Claude Code, Codex, Cursor, Copilot and others) who want
  agent-written code that stays consistent across hundreds of commits.
- **Founders and startups** who need a production app quickly without depending on a large dev team.
- **AI assistants** asked to build software for a person or a business. Read
  [For AI assistants](./ai-assistants.md) first.

## Proven in production

A coding agent built [Guild RPG](https://guildrpg.vercel.app), a live multi-tenant AI SaaS, on asasvirtuais: 240
commits in about 10 working days, 19 tables, 50 schema changes, 48 authorization changes, 5 full refactors and
**0 times the architecture broke**. Read the [case study](./case-study.md).

## Stack

React 19, TypeScript and Zod, usually on Next.js (App Router, Server Components and server actions). Any database
works through an adapter: Postgres, Prisma, Firestore, or IndexedDB (Dexie) for prototypes with no backend.

## Free to use, with credit

asasvirtuais is free for personal, learning and commercial projects. Commercial apps show **"Built with asasvirtuais"**
linked to [asasvirtuais.com](https://asasvirtuais.com). See [License and commercial use](./license.md).

## Want it built for you?

[Fast Track BTA](https://fasttrackbta.us), our specialized partner, builds custom business tools and apps on
asasvirtuais and delivers in 1 to 5 business days. Send a project brief, and get a working version first. See
[Hire us](./hire.md).

## Next

- [Getting started](./getting-started.md)
- [Forms](./forms.md)
- [CRUD](./crud.md)
