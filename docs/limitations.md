---
title: Limitations
description: What asasvirtuais asks of you and what it doesn't do. You have to organize your code and do software architecture; it gives you the recipe, not the infrastructure.
order: 1.6
section: Start here
---

# Limitations

## You have to do software architecture

That is the whole limitation. asasvirtuais makes you organize your code: a package per table, forms for database
operations, one middleware per table, server actions for everything else, pages that hand their data down. Every
feature goes in its place.

If you want to go full go-horse (write whatever works, wherever it lands, and fix it later), you can't. A fetch in a
component, a `useState` copy of a table, a permission check inside a button handler: the framework has no place for
them, and [`AGENTS.md`](./rules.md) tells your coding agent not to write them.

For a team, or an agent, that wants the app to still hold at commit five hundred, that is the point.

## It's the basics, done once

asasvirtuais doesn't do anything advanced. It does the rice and beans of a web app, the part every project rewrites
from scratch and nobody standardized: how a form reaches the server, how a save updates the screen, where the
permission check goes, where each file lives. It's software architecture in a few steps (describe a table, expose the
interface, mount the providers, render the forms) and there isn't much of a secret to it. See
[Getting started](./getting-started.md).

## The recipe, not the infrastructure

It won't solve staged queues, Kubernetes, scaling, hosting or deployment. Use whatever you already use for those: they
sit next to asasvirtuais, not inside it. The same goes for your database, your authentication, your UI library and
your design.

asasvirtuais gives you the recipe for the cake. You bake it your way.

## Next

- [Why this framework?](./why.md)
- [Getting started](./getting-started.md)
- [The rules](./rules.md)
