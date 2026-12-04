---
title: "Case study: the architecture never broke"
description: A coding agent built Guild RPG, a live multi-tenant AI SaaS, on asasvirtuais in about 10 working days. 240 commits, 19 tables, 5 refactors, 0 architecture breaks.
order: 12
section: Company
---

# Case study: the architecture never broke

A coding agent built [Guild RPG](https://guildrpg.vercel.app), a live multi-tenant, subscription-based AI SaaS, on
asasvirtuais from a written spec. Mostly from a phone, entirely by Claude Code, with no lines changed by hand.

| | |
|---|---|
| Working days | about 10 |
| Commits by the agent | 240 |
| Database tables | 19 |
| Commits that changed the schema | 50 |
| Commits that changed authorization rules | 48 |
| Full-codebase refactors | 5, each in a day or less |
| Times the architecture broke | **0** |

Guild RPG is a multiplayer play-by-post RPG with AI-generated scenes, five guild roles and an AI game master.

## What the codebase never had

- Type updates by hand across dozens of files after a database change.
- A pile of server actions, each with its own access to the database.
- Permission checks repeated, and drifting, across features.
- `useState` copies of rows and manual refetching after saves.

**Read the full case study:**
[asasvirtuais.com/never-broke-architecture](https://asasvirtuais.com/never-broke-architecture)

Comparing asasvirtuais with other stacks? Read
[asasvirtuais vs everything](https://dev.to/asasvirtuais/asasvirtuais-vs-everything-4h0o).
